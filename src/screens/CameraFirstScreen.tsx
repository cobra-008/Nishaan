// Nishan 3.0 — CameraFirstScreen
// Premium scan screen with keyboard-safe layout and genuine Wispr Flow integration.
//
// Layout hierarchy (innermost-flex = shrinks first):
//   SafeAreaView root
//   ├─ CompactHeader (fixed)
//   ├─ [Offline / API key banners — only when needed]
//   ├─ Flexible document viewport  ← FLEX-1, shrinks when keyboard opens
//   ├─ [Collapsed results bar — tap to expand]
//   ├─ [Contextual status banners]
//   └─ VoiceInstructionComposer (fixed height above keyboard)
//
// Keyboard handling:
//   - Android: KeyboardAvoidingView behavior="height" on the WHOLE screen (single wrap)
//   - Tracks keyboardHeight from Keyboard events for extra compensation when needed
//   - FloatingTabBar hides during keyboard input
//   - No duplicate keyboard offsets

import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  LayoutChangeEvent,
  Alert,
  Image as RNImage,
  ScrollView,
  Platform,
  KeyboardAvoidingView,
  Keyboard,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import * as Sharing from 'expo-sharing';
import * as Speech from 'expo-speech';
import { captureRef } from 'react-native-view-shot';
import { useRouter, useNavigation } from 'expo-router';
import {
  Camera,
  Image as GalleryIcon,
  FileText,
  Eye,
  Snowflake,
  ShareNetwork,
  ArrowCounterClockwise,
  CaretUp,
  FolderOpen,
} from 'phosphor-react-native';
import { HAS_GEMINI_KEY, HAS_VISION_KEY } from '../config/env';

import { Colors, Typography, Spacing, BorderRadius, Sizing } from '../theme/tokens';
import { useAppStore } from '../store/appStore';
import { VoiceInstructionComposer } from '../components/VoiceInstructionComposer';
import { SampleDocumentPage } from '../components/SampleDocumentPage';
import { PageNavigator } from '../components/PageNavigator';
import { DocumentPickerProvider } from '../providers/DocumentPickerProvider';
import { OcrProvider } from '../providers/OcrProvider';
import { useParallelPipeline } from '../hooks/useParallelPipeline';
import { useNetworkStatus } from '../hooks/useNetworkStatus';
import { DocumentTracker } from '../vision/documentTracker';
import { LiveAROverlay } from '../components/LiveAROverlay';
import { StageStatusPill } from '../components/StageStatusPill';
import { InspectionCard } from '../components/InspectionCard';
import { SummarySheet } from '../components/SummarySheet';
import { SamplePickerModal } from '../components/SamplePickerModal';
import { FindingVerdict } from '../engine/validator';
import { SampleDocument } from '../data/sampleDocuments';
import { getDynamicSuggestions, getNoMatchSuggestions } from '../engine/suggestions';
import { getLocale } from '../locales';
import { SarvamTtsProvider } from '../providers/SarvamTtsProvider';

export const CameraFirstScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const navigation = useNavigation();

  // ── Keyboard tracking ─────────────────────────────────────────
  const [keyboardVisible, setKeyboardVisible] = useState(false);
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    const showSub = Keyboard.addListener(showEvent, (e) => {
      if (__DEV__) console.log(`[Nishan/Camera] Keyboard visible — height ${e.endCoordinates.height}px`);
      setKeyboardVisible(true);
      setKeyboardHeight(e.endCoordinates.height);
    });
    const hideSub = Keyboard.addListener(hideEvent, () => {
      if (__DEV__) console.log('[Nishan/Camera] Keyboard hidden');
      setKeyboardVisible(false);
      setKeyboardHeight(0);
    });
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  // ── Camera & Layout ───────────────────────────────────────────
  const [permission, requestPermission] = useCameraPermissions();
  const cameraRef = useRef<CameraView | null>(null);
  const captureViewRef = useRef<any>(null);
  const [viewDimensions, setViewDimensions] = useState({ width: 0, height: 0 });

  // ── UI State ──────────────────────────────────────────────────
  const [showSamplePicker, setShowSamplePicker] = useState(false);
  const [showSummarySheet, setShowSummarySheet] = useState(false);
  const [selectedFinding, setSelectedFinding] = useState<FindingVerdict | null>(null);
  const [isSlowNetwork, setIsSlowNetwork] = useState(false);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);

  // ── App Store ─────────────────────────────────────────────────
  const {
    lang,
    setLang,
    documentUri,
    documentTitle,
    detectedDocumentType,
    availableEntities,
    labRows,
    billingRows,
    capturedFrame,
    isFrameFrozen,
    setIsFrameFrozen,
    homographyMatrix,
    setHomographyMatrix,
    stabilityStatus,
    setStabilityStatus,
    validationResult,
    answerText,
    overlayEnabled,
    setOverlayEnabled,
    activeFindingTagIndex,
    setActiveFinding,
    pipelineState,
    error,
    clearHighlights,
    resetDocument,
    loadSampleDocument,
    loadCapturedDocument,
    loadUniversalDocument,
    setOCRData,
    universalDoc,
    universalDocType,
    currentPage,
    totalPages,
    setCurrentPage,
    setPipelineState,
    setError,
    voiceProvider,
    backendUrl,
    preferredVoiceLang,
    preferredTtsLang,
    ttsEnabled,
  } = useAppStore();

  const { isOffline } = useNetworkStatus();
  const currentLocale = getLocale(lang);

  // ── Instruction text ──────────────────────────────────────────
  const [instructionText, setInstructionText] = useState('');

  const dynamicSuggestions = useMemo(
    () =>
      getDynamicSuggestions(
        universalDocType || detectedDocumentType,
        availableEntities,
        labRows,
        billingRows,
        universalDoc
      ),
    [universalDocType, detectedDocumentType, availableEntities, labRows, billingRows, universalDoc]
  );
  const noMatchSuggestions = useMemo(
    () =>
      getNoMatchSuggestions(universalDocType || detectedDocumentType, availableEntities, universalDoc),
    [universalDocType, detectedDocumentType, availableEntities, universalDoc]
  );

  // ── Pipeline ──────────────────────────────────────────────────
  const {
    isListening,
    isProcessing,
    recordingSeconds,
    meteringLevel,
    stageMessage,
    isDictationOpen,
    setIsDictationOpen,
    startSingleTapPipeline,
    stopListeningAndProcess,
    cancelPipeline,
    runDirectQuery,
    startSarvamRecording,
    stopSarvamRecordingAndExecute,
  } = useParallelPipeline();

  // ── Document Tracker ──────────────────────────────────────────
  const trackerRef = useRef<DocumentTracker>(new DocumentTracker());
  useEffect(() => {
    const tracker = trackerRef.current;
    tracker.startTracking((metrics) => {
      setStabilityStatus(metrics.stability);
    });
    return () => tracker.stopTracking();
  }, [setStabilityStatus]);

  // ── Slow network timer ────────────────────────────────────────
  useEffect(() => {
    let timer: any = null;
    if (isProcessing) {
      timer = setTimeout(() => setIsSlowNetwork(true), 4000);
    } else {
      setIsSlowNetwork(false);
    }
    return () => { if (timer) clearTimeout(timer); };
  }, [isProcessing]);

  const onLayout = useCallback((e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    if (width > 0 && height > 0) setViewDimensions({ width, height });
  }, []);

  // ── Handlers ──────────────────────────────────────────────────
  const handleVoicePress = useCallback(async () => {
    if (voiceProvider === 'sarvam') {
      if (isListening) {
        if (__DEV__) console.log('[Nishan/Camera] User tapped to stop Sarvam recording');
        await stopSarvamRecordingAndExecute(cameraRef, (transcript) => {
          setInstructionText(transcript);
        });
      } else {
        if (__DEV__) console.log('[Nishan/Camera] User tapped to start Sarvam recording');
        await startSarvamRecording();
      }
    }
  }, [voiceProvider, isListening, stopSarvamRecordingAndExecute, startSarvamRecording]);

  const handleSubmitInstruction = useCallback(async (text: string) => {
    if (!text.trim() || isProcessing) return;
    if (__DEV__) console.log(`[Nishan/Camera] Execution started — ${text.length} chars`);
    await runDirectQuery(text.trim(), cameraRef);
    if (__DEV__) console.log('[Nishan/Camera] Execution completed');
    // Preserve text — do NOT clear instructionText here
  }, [isProcessing, runDirectQuery]);

  const handleUploadFile = async () => {
    try {
      const doc = await DocumentPickerProvider.pickDocument();
      if (!doc) return;

      // Cleanly reset previous document state before processing new document
      resetDocument();
      clearHighlights();
      setInstructionText('');

      setIsUploadingPhoto(true);
      setPipelineState('reading_ocr');

      const result = await OcrProvider.extractUniversal(doc.uri, doc.mimeType, doc.name);

      if (result.ocrResult.errorCode) {
        setIsUploadingPhoto(false);
        setError({
          code: result.ocrResult.errorCode as any,
          message: result.ocrResult.error || 'Failed to read document.',
        });
        setPipelineState('error');
        return;
      }

      loadUniversalDocument(result.universalDoc, result.ocrResult);

      const suggestions = getDynamicSuggestions(
        result.universalDoc.docType,
        result.universalDoc.entities,
        result.ocrResult.labRows,
        result.ocrResult.billingRows,
        result.universalDoc
      );
      const initialQuery = suggestions[0] || 'Highlight important information';
      setInstructionText(initialQuery);
      setIsUploadingPhoto(false);

      setTimeout(async () => {
        await runDirectQuery(initialQuery);
      }, 400);
    } catch (err: any) {
      console.warn('[Nishan/Camera] File upload error:', err);
      setIsUploadingPhoto(false);
      setPipelineState('idle');
    }
  };

  const handleUploadPhoto = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: false,
        quality: 1,
      });
      if (!result.canceled && result.assets?.length > 0) {
        const asset = result.assets[0];
        if (asset.fileSize && asset.fileSize > 25 * 1024 * 1024) {
          Alert.alert('File Too Large', 'Please select an image smaller than 25MB.');
          return;
        }

        // Cleanly reset previous document state before processing new document
        resetDocument();
        clearHighlights();
        setInstructionText('');

        setIsUploadingPhoto(true);
        setPipelineState('reading_ocr');

        const ocrRes = await OcrProvider.extractUniversal(asset.uri, 'image/jpeg', 'Gallery Photo');
        loadUniversalDocument(ocrRes.universalDoc, ocrRes.ocrResult);

        const suggestions = getDynamicSuggestions(
          ocrRes.universalDoc.docType,
          ocrRes.universalDoc.entities,
          ocrRes.ocrResult.labRows,
          ocrRes.ocrResult.billingRows,
          ocrRes.universalDoc
        );
        const initialQuery = suggestions[0] || 'Highlight important information';
        setInstructionText(initialQuery);
        setIsUploadingPhoto(false);

        setTimeout(async () => {
          await runDirectQuery(initialQuery);
        }, 400);
      }
    } catch (err) {
      console.warn('Error picking image:', err);
      setIsUploadingPhoto(false);
    }
  };

  const handleSelectSample = (sample: SampleDocument) => {
    resetDocument();
    clearHighlights();
    loadSampleDocument(sample);
    let defaultQuery = 'Values outside reference range';
    if (sample.type === 'hospital_bill') defaultQuery = 'Charges above 1500';
    else if (sample.type === 'official_notice') defaultQuery = 'Registration deadline';
    setInstructionText(defaultQuery);
    setTimeout(async () => {
      await runDirectQuery(defaultQuery, cameraRef);
    }, 200);
  };

  const handleShareAnnotated = async () => {
    try {
      if (!captureViewRef.current) return;
      const uri = await captureRef(captureViewRef.current, { format: 'png', quality: 0.95 });
      const isAvailable = await Sharing.isAvailableAsync();
      if (isAvailable) {
        await Sharing.shareAsync(uri, { mimeType: 'image/png', dialogTitle: 'Share Annotated Document' });
      } else {
        Alert.alert('Sharing Unavailable', 'Document sharing is not available on this device.');
      }
    } catch (err) {
      console.warn('Share error:', err);
    }
  };

  const handleSpeakSummary = () => {
    if (!validationResult) return;
    const drawCount = validationResult.drawCount;
    const speechLang = preferredTtsLang || lang || 'en-IN';
    let speechText = `Found ${drawCount} items to review.`;
    if (speechLang === 'hi-IN') speechText = `${drawCount} items check karne ke liye mile.`;
    else if (speechLang === 'ta-IN') speechText = `${drawCount} vishayangalai sari paarkka vendum.`;
    SarvamTtsProvider.speak(speechText, speechLang, backendUrl);
  };

  const handleDiscardHighlights = () => {
    clearHighlights();
    resetDocument();
    setSelectedFinding(null);
  };

  const cycleLang = () => {
    if (lang === 'en-IN') setLang('hi-IN');
    else if (lang === 'hi-IN') setLang('ta-IN');
    else setLang('en-IN');
  };
  const langLabel = lang === 'en-IN' ? 'EN' : lang === 'hi-IN' ? 'HI' : 'TA';

  // ── Derived state ─────────────────────────────────────────────
  const isSampleActive = Boolean(documentUri?.startsWith('sample://'));
  const showCapturedPhoto = (isFrameFrozen || selectedFinding !== null) && Boolean(capturedFrame) && !isSampleActive;
  const findings = validationResult?.findings || [];
  const drawFindings = findings.filter((f) => f.type === 'draw');
  const hasActiveHighlights = validationResult !== null && drawFindings.length > 0;

  // ── Render ────────────────────────────────────────────────────
  return (
    // Single KeyboardAvoidingView wrapping the entire screen.
    // On Android with adjustResize, this ensures the whole layout
    // compresses when keyboard opens rather than overlapping.
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      {/* ── 1. COMPACT HEADER ─────────────────────────────────── */}
      <View style={[styles.headerBar, { paddingTop: insets.top }]}>
        <View style={styles.headerContent}>
          {/* Logo wordmark */}
          <View style={styles.headerLeft}>
            <Text style={styles.logoText}>nishan.</Text>
          </View>

          {/* Header actions: Samples + Lang pill + File + Upload */}
          <View style={styles.headerActions}>
            <TouchableOpacity
              style={styles.headerSamplesButton}
              onPress={() => setShowSamplePicker(true)}
              accessibilityRole="button"
              accessibilityLabel="Browse Sample Documents"
            >
              <FolderOpen size={18} color={Colors.primaryInk} weight="bold" />
              <Text style={styles.headerSamplesText}>Samples</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.langPillButton}
              onPress={cycleLang}
              accessibilityRole="button"
              accessibilityLabel={`Current language ${langLabel}. Tap to change`}
            >
              <Text style={styles.langPillText}>{langLabel} ▾</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.headerIconButton}
              onPress={handleUploadFile}
              accessibilityRole="button"
              accessibilityLabel="Upload file (PDF, TXT, DOCX, image)"
            >
              <FileText size={20} color={Colors.primaryInk} weight="regular" />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.headerIconButton}
              onPress={handleUploadPhoto}
              accessibilityRole="button"
              accessibilityLabel="Upload document from gallery"
            >
              <GalleryIcon size={20} color={Colors.primaryInk} weight="regular" />
            </TouchableOpacity>
          </View>
        </View>

        {/* Status banners (non-intrusive) */}
        {isOffline && (
          <View style={styles.offlineStrip}>
            <Text style={styles.offlineText}>Offline · Using verified local samples</Text>
          </View>
        )}
        {!HAS_GEMINI_KEY && !HAS_VISION_KEY && !isSampleActive && (
          <TouchableOpacity
            style={styles.apiKeyBanner}
            onPress={() => setShowSamplePicker(true)}
            accessibilityRole="button"
            accessibilityLabel="Add API key in .env or tap to test with Samples"
            activeOpacity={0.8}
          >
            <Text style={styles.apiKeyBannerText}>
              Add EXPO_PUBLIC_GEMINI_API_KEY in .env for live OCR · <Text style={{ textDecorationLine: 'underline', fontWeight: '700' }}>Tap to test with Samples →</Text>
            </Text>
          </TouchableOpacity>
        )}
      </View>

      {/* ── 2. DOCUMENT VIEWPORT (flex: 1 — shrinks first) ───── */}
      <View
        style={[
          styles.viewfinderContainer,
          keyboardVisible && styles.viewfinderCollapsed,
        ]}
        onLayout={onLayout}
        ref={captureViewRef}
      >
        {isSampleActive ? (
          <View style={StyleSheet.absoluteFill}>
            <SampleDocumentPage
              docType={detectedDocumentType}
              sampleId={documentUri}
              width={viewDimensions.width}
              height={viewDimensions.height}
            />
          </View>
        ) : showCapturedPhoto ? (
          <RNImage
            source={{ uri: capturedFrame! }}
            style={StyleSheet.absoluteFill}
            resizeMode="cover"
          />
        ) : permission?.granted ? (
          <CameraView
            ref={cameraRef}
            style={StyleSheet.absoluteFill}
            facing="back"
            mode="picture"
          />
        ) : (
          <View style={styles.permissionFallback}>
            <Camera size={48} color={Colors.primaryInk} weight="light" />
            <Text style={styles.permissionText}>Point at paper documents to highlight values.</Text>
            <View style={{ flexDirection: 'row', gap: 12, marginTop: 12 }}>
              <TouchableOpacity
                style={styles.permissionButton}
                onPress={requestPermission}
                accessibilityRole="button"
                accessibilityLabel="Grant Camera Permission"
              >
                <Text style={styles.permissionButtonText}>Allow Camera</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.permissionButton, { backgroundColor: Colors.amberTint, borderWidth: 1, borderColor: Colors.amber }]}
                onPress={() => setShowSamplePicker(true)}
                accessibilityRole="button"
                accessibilityLabel="Open Sample Documents"
              >
                <Text style={[styles.permissionButtonText, { color: Colors.primaryInk }]}>Try Samples</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* Upload skeleton */}
        {isUploadingPhoto && (
          <View style={styles.uploadSkeletonContainer}>
            <ActivityIndicator size="large" color={Colors.amber} />
            <Text style={styles.uploadSkeletonText}>Analysing document layout…</Text>
          </View>
        )}

        {/* Multipage Page Navigator */}
        {totalPages > 1 && (
          <View style={styles.pageNavigatorWrapper} pointerEvents="box-none">
            <PageNavigator
              currentPage={currentPage}
              totalPages={totalPages}
              onPageChange={setCurrentPage}
            />
          </View>
        )}

        {/* AR Overlay — pointerEvents="box-none" so touches pass through to composoer */}
        <LiveAROverlay
          findings={findings}
          homographyMatrix={isSampleActive ? null : homographyMatrix}
          overlayEnabled={overlayEnabled}
          stabilityStatus={isSampleActive ? 'stable' : stabilityStatus}
          activeFindingIndex={activeFindingTagIndex}
          onSelectFinding={(finding, idx) => {
            setActiveFinding(idx);
            setSelectedFinding(finding);
          }}
          viewWidth={viewDimensions.width}
          viewHeight={viewDimensions.height}
        />

        {/* Stage status pill */}
        <StageStatusPill
          pipelineState={pipelineState}
          stageMessage={stageMessage}
          command={useAppStore.getState().currentCommand}
          drawCount={drawFindings.length}
          onEdit={() => {}}
          onCancel={cancelPipeline}
          isSlowNetwork={isSlowNetwork}
        />

        {/* Camera toolbar (Freeze / Overlay / Discard / Share) — only when no keyboard */}
        {!keyboardVisible && (
          <View style={styles.cameraToolbar} pointerEvents="box-none">
            <View style={styles.toolbarLeft} pointerEvents="box-none">
              <TouchableOpacity
                style={[styles.toolbarBtn, isFrameFrozen && styles.toolbarBtnActive]}
                onPress={() => {
                  if (isFrameFrozen) {
                    setIsFrameFrozen(false);
                    resetDocument();
                    clearHighlights();
                    setInstructionText('');
                  } else {
                    setIsFrameFrozen(true);
                  }
                }}
                accessibilityRole="button"
                accessibilityLabel={isFrameFrozen ? 'Resume live camera' : 'Freeze camera'}
              >
                <Snowflake size={20} color={isFrameFrozen ? Colors.amber : Colors.white} weight={isFrameFrozen ? 'bold' : 'regular'} />
              </TouchableOpacity>
              {hasActiveHighlights && (
                <TouchableOpacity
                  style={[styles.toolbarBtn, !overlayEnabled && styles.toolbarBtnMuted]}
                  onPress={() => setOverlayEnabled(!overlayEnabled)}
                  accessibilityRole="button"
                  accessibilityLabel={overlayEnabled ? 'Hide overlay' : 'Show overlay'}
                >
                  <Eye size={20} color={overlayEnabled ? Colors.white : Colors.mutedText} weight={overlayEnabled ? 'bold' : 'regular'} />
                </TouchableOpacity>
              )}
            </View>
            <View style={styles.toolbarRight} pointerEvents="box-none">
              {hasActiveHighlights && (
                <>
                  <TouchableOpacity
                    style={styles.toolbarBtn}
                    onPress={handleDiscardHighlights}
                    accessibilityRole="button"
                    accessibilityLabel="Clear highlights"
                  >
                    <ArrowCounterClockwise size={20} color={Colors.white} weight="regular" />
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.toolbarBtn}
                    onPress={() => { setSelectedFinding(null); setShowSummarySheet(true); }}
                    accessibilityRole="button"
                    accessibilityLabel="Share annotated document"
                  >
                    <ShareNetwork size={20} color={Colors.white} weight="regular" />
                  </TouchableOpacity>
                </>
              )}
            </View>
          </View>
        )}
      </View>

      {/* ── 2.5 COMPACT STATUS BANNERS ────────────────────────── */}
      {pipelineState === 'results' && !!answerText && (
        <View style={styles.bannerAnswer}>
          <Text style={styles.bannerAnswerText}>{answerText}</Text>
        </View>
      )}

      {pipelineState === 'refuse' && (
        <View style={styles.bannerRefusal}>
          <Text style={styles.bannerRefusalText}>
            {validationResult?.findings.find((f) => f.type === 'refuse')?.refusalMessage ||
              'Nishan only highlights printed document values and cannot recommend medicines or treatment. Please consult your doctor.'}
          </Text>
        </View>
      )}

      {pipelineState === 'results' && drawFindings.length === 0 && !answerText && (
        <View style={styles.bannerNoMatch}>
          <Text style={styles.bannerNoMatchText}>No matching lines found. Try:</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.bannerChipsRow} keyboardShouldPersistTaps="handled">
            {noMatchSuggestions.map((item, i) => (
              <TouchableOpacity
                key={`nm-${i}`}
                style={styles.bannerChip}
                onPress={() => {
                  setInstructionText(item);
                  runDirectQuery(item, cameraRef);
                }}
              >
                <Text style={styles.bannerChipText}>{item}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      )}

      {pipelineState === 'error' && error && error.code !== 'noise' && (
        <View style={styles.bannerError}>
          <Text style={styles.bannerErrorText} numberOfLines={2}>{error.message}</Text>
          <TouchableOpacity
            onPress={() => {
              useAppStore.getState().setError(null);
              useAppStore.getState().setPipelineState('idle');
            }}
          >
            <Text style={styles.bannerDismissText}>Dismiss</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* ── 2.6 COLLAPSED FINDINGS BAR ───────────────────────── */}
      {hasActiveHighlights && !selectedFinding && !showSummarySheet && !keyboardVisible && (
        <TouchableOpacity
          style={styles.collapsedSummaryBar}
          onPress={() => { setSelectedFinding(null); setShowSummarySheet(true); }}
          accessibilityRole="button"
          accessibilityLabel="Open findings summary"
        >
          <View style={styles.collapsedLeft}>
            <View style={styles.collapsedBadge}>
              <Text style={styles.collapsedBadgeText}>{drawFindings.length}</Text>
            </View>
            <Text style={styles.collapsedText}>
              {drawFindings.length} {drawFindings.length === 1 ? 'item' : 'items'} found · Tap to view
            </Text>
          </View>
          <CaretUp size={18} color={Colors.primaryInk} weight="bold" />
        </TouchableOpacity>
      )}

      {/* ── 3. VOICE INSTRUCTION COMPOSER (always visible above keyboard) */}
      <VoiceInstructionComposer
        value={instructionText}
        onChangeText={setInstructionText}
        onSubmit={handleSubmitInstruction}
        onVoicePress={handleVoicePress}
        voiceProvider={voiceProvider}
        waveformLabel={voiceProvider === 'sarvam' ? 'Speak to Nishan' : 'Dictate with Flow'}
        isProcessing={isProcessing}
        isListening={isListening}
        suggestions={keyboardVisible ? [] : dynamicSuggestions}
        hideSuggestions={keyboardVisible}
        bottomPadding={keyboardVisible ? Math.max(insets.bottom, 8) : 4}
      />

      {/* ── 4. MODALS & CARDS ─────────────────────────────────── */}
      {selectedFinding && (
        <View style={[styles.inspectionCardModal, { bottom: 100 + insets.bottom }]}>
          <InspectionCard
            finding={selectedFinding}
            lang={lang}
            onDismiss={() => setSelectedFinding(null)}
            onListen={() => {
              if (selectedFinding.value && selectedFinding.label) {
                const speechLang = preferredTtsLang || lang || 'en-IN';
                SarvamTtsProvider.speak(
                  `${selectedFinding.label}: ${selectedFinding.value}. ${selectedFinding.reason || ''}`,
                  speechLang,
                  backendUrl
                );
              }
            }}
          />
        </View>
      )}

      {showSummarySheet && validationResult && (
        <View style={styles.summarySheetModal}>
          <SummarySheet
            result={validationResult}
            lang={lang}
            onListen={handleSpeakSummary}
            onReset={clearHighlights}
            onShare={handleShareAnnotated}
            onDismiss={() => setShowSummarySheet(false)}
            onFindingPress={(finding) => {
              setSelectedFinding(finding);
              setShowSummarySheet(false);
            }}
            documentTitle={documentTitle}
          />
        </View>
      )}

      <SamplePickerModal
        visible={showSamplePicker}
        onClose={() => setShowSamplePicker(false)}
        onSelectSample={handleSelectSample}
      />
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.appBackground,
  },

  // ── Header ────────────────────────────────────────────────────
  headerBar: {
    backgroundColor: Colors.appBackground,
    borderBottomWidth: 1,
    borderBottomColor: Colors.softBorder,
    zIndex: 110,
  },
  headerContent: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
  },
  headerLeft: {
    flexShrink: 1,
  },
  logoText: {
    fontFamily: Typography.fontHeading,
    fontSize: Typography.sizeXL,
    fontWeight: Typography.weightExtraBold,
    color: Colors.primaryInk,
    letterSpacing: -0.8,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    flexShrink: 0,
  },
  headerSamplesButton: {
    height: 40,
    paddingHorizontal: Spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: BorderRadius.round,
    borderWidth: 1,
    borderColor: Colors.amber,
    backgroundColor: Colors.amberTint,
  },
  headerSamplesText: {
    fontSize: Typography.sizeSM,
    fontWeight: Typography.weightBold,
    color: Colors.primaryInk,
  },
  langPillButton: {
    minWidth: 52,
    height: 40,
    paddingHorizontal: Spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: BorderRadius.round,
    borderWidth: 1,
    borderColor: Colors.structuralBorder,
    backgroundColor: Colors.confirmationBar,
  },
  langPillText: {
    fontSize: Typography.sizeSM,
    fontWeight: Typography.weightBold,
    color: Colors.primaryInk,
  },
  headerIconButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: BorderRadius.round,
    borderWidth: 1,
    borderColor: Colors.structuralBorder,
    backgroundColor: Colors.cardSurface,
  },
  offlineStrip: {
    backgroundColor: Colors.confirmationBar,
    paddingVertical: 4,
    alignItems: 'center',
  },
  offlineText: {
    fontSize: Typography.sizeXS,
    color: Colors.secondaryText,
    fontWeight: Typography.weightMedium,
  },
  apiKeyBanner: {
    backgroundColor: Colors.amberLight,
    paddingVertical: 6,
    paddingHorizontal: Spacing.md,
    alignItems: 'center',
  },
  apiKeyBannerText: {
    fontSize: Typography.sizeXS,
    fontWeight: Typography.weightSemibold,
    color: Colors.primaryInk,
    textAlign: 'center',
  },

  // ── Viewfinder ────────────────────────────────────────────────
  viewfinderContainer: {
    flex: 1,
    minHeight: 0,
    backgroundColor: '#000000',
    overflow: 'hidden',
  },
  viewfinderCollapsed: {
    // When keyboard is open, collapse to compact preview height
    maxHeight: 150,
    minHeight: 0,
  },
  permissionFallback: {
    flex: 1,
    backgroundColor: Colors.appBackground,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.xl,
  },
  permissionText: {
    fontSize: Typography.sizeMD,
    color: Colors.primaryInk,
    textAlign: 'center',
    marginVertical: Spacing.lg,
  },
  permissionButton: {
    minHeight: Sizing.touchTarget,
    paddingHorizontal: Spacing.xl,
    backgroundColor: Colors.primaryInk,
    borderRadius: BorderRadius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  permissionButtonText: {
    fontSize: Typography.sizeMD,
    fontWeight: Typography.weightSemibold,
    color: Colors.white,
  },
  uploadSkeletonContainer: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(15, 26, 54, 0.7)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 105,
  },
  uploadSkeletonText: {
    fontSize: Typography.sizeMD,
    color: Colors.white,
    marginTop: Spacing.md,
    fontWeight: Typography.weightMedium,
  },

  // ── Camera toolbar (floating inside viewport) ─────────────────
  cameraToolbar: {
    position: 'absolute',
    bottom: 8,
    left: 8,
    right: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
    pointerEvents: 'box-none',
  } as any,
  toolbarLeft: {
    flexDirection: 'row',
    gap: 6,
  } as any,
  toolbarRight: {
    flexDirection: 'row',
    gap: 6,
  } as any,
  toolbarBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0,0,0,0.5)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  toolbarBtnActive: {
    borderColor: Colors.amber,
    backgroundColor: 'rgba(217,155,0,0.2)',
  },
  toolbarBtnMuted: {
    opacity: 0.4,
  },

  // ── Status banners ────────────────────────────────────────────
  bannerAnswer: {
    backgroundColor: Colors.lavenderLight,
    borderWidth: 1,
    borderColor: Colors.lavender,
    borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    marginHorizontal: Spacing.md,
    marginTop: Spacing.sm,
  },
  bannerAnswerText: {
    fontSize: Typography.sizeSM,
    fontWeight: Typography.weightMedium,
    color: Colors.primaryInk,
    lineHeight: 20,
  },
  bannerRefusal: {
    backgroundColor: Colors.refusalRedLight,
    borderWidth: 1,
    borderColor: Colors.refusalRed,
    borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    marginHorizontal: Spacing.md,
    marginTop: Spacing.sm,
  },
  bannerRefusalText: {
    fontSize: Typography.sizeSM,
    fontWeight: Typography.weightSemibold,
    color: Colors.refusalRed,
    textAlign: 'center',
  },
  bannerNoMatch: {
    backgroundColor: Colors.cardSurface,
    borderWidth: 1,
    borderColor: Colors.softBorder,
    borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    marginHorizontal: Spacing.md,
    marginTop: Spacing.sm,
    gap: Spacing.xs,
  },
  bannerNoMatchText: {
    fontSize: Typography.sizeSM,
    fontWeight: Typography.weightSemibold,
    color: Colors.secondaryText,
  },
  bannerChipsRow: {
    flexDirection: 'row',
    gap: Spacing.xs,
  },
  bannerChip: {
    backgroundColor: Colors.lavenderLight,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.round,
    borderWidth: 1,
    borderColor: Colors.lavender,
  },
  bannerChipText: {
    fontSize: Typography.sizeXS,
    fontWeight: Typography.weightMedium,
    color: Colors.primaryInk,
  },
  bannerError: {
    backgroundColor: '#FEF3C7',
    borderWidth: 1,
    borderColor: Colors.amber,
    borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    marginHorizontal: Spacing.md,
    marginTop: Spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  bannerErrorText: {
    flex: 1,
    fontSize: Typography.sizeXS,
    fontWeight: Typography.weightMedium,
    color: Colors.primaryInk,
  },
  bannerDismissText: {
    fontSize: Typography.sizeXS,
    fontWeight: Typography.weightBold,
    color: Colors.amber,
  },

  // ── Collapsed findings bar ────────────────────────────────────
  collapsedSummaryBar: {
    height: 48,
    backgroundColor: Colors.cardSurface,
    borderTopWidth: 1,
    borderColor: Colors.softBorder,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    zIndex: 100,
  },
  collapsedLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  collapsedBadge: {
    backgroundColor: Colors.amber,
    borderRadius: BorderRadius.sm,
    paddingHorizontal: 8,
    paddingVertical: 2,
    minWidth: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  collapsedBadgeText: {
    fontSize: Typography.sizeSM,
    fontWeight: Typography.weightBold,
    color: Colors.primaryInk,
  },
  collapsedText: {
    fontSize: Typography.sizeSM,
    fontWeight: Typography.weightSemibold,
    color: Colors.primaryInk,
  },

  // ── Modals ────────────────────────────────────────────────────
  inspectionCardModal: {
    position: 'absolute',
    left: 0,
    right: 0,
    zIndex: 150,
  },
  summarySheetModal: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    zIndex: 160,
  },
  pageNavigatorWrapper: {
    position: 'absolute',
    top: Spacing.md,
    alignSelf: 'center',
    zIndex: 50,
  },
});
