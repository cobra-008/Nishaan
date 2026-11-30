// ViewerScreen
// Static document inspection screen for uploaded/sample documents.
// Handles all workflow steps: loading, ready, confirming, running, results.

import React, { useState, useCallback, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Modal,
  KeyboardAvoidingView,
  Platform,
  Keyboard,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useRouter } from 'expo-router';
import * as Speech from 'expo-speech';
import { CaretRight, X } from 'phosphor-react-native';

import { Colors, Typography, Spacing, BorderRadius, Sizing } from '../theme/tokens';
import { useAppStore } from '../store/appStore';
import { parseCommand } from '../engine/parser';
import { validate } from '../engine/validator';
import { DocumentSpotlightViewer } from '../components/DocumentSpotlightViewer';
import { ConfirmationBar } from '../components/ConfirmationBar';
import { VoiceInstructionComposer } from '../components/VoiceInstructionComposer';
import { InspectionCard } from '../components/InspectionCard';
import { SummarySheet } from '../components/SummarySheet';
import { FindingVerdict } from '../engine/validator';
import { getDynamicSuggestions } from '../engine/suggestions';
import { generateAnswer } from '../engine/answerGenerator';
import { SarvamTtsProvider } from '../providers/SarvamTtsProvider';
import { useParallelPipeline } from '../hooks/useParallelPipeline';

const LOADING_STAGE_LABELS: Record<string, { en: string; hi: string; ta: string }> = {
  ocr: { en: 'Reading your document...', hi: 'Document padh raha hoon...', ta: 'Document-ai padikirein...' },
  rows: { en: 'Reading table rows...', hi: 'Rows padh raha hoon...', ta: 'Rows padikirein...' },
  validation: { en: 'Verifying values...', hi: 'Values verify ho rahi hain...', ta: 'Values sari paarkkirein...' },
  highlights: { en: 'Preparing highlights...', hi: 'Highlights taiyar ho rahi hain...', ta: 'Highlights thaiyaaraagiradu...' },
};

export default function ViewerScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const {
    lang,
    step,
    setStep,
    documentUri,
    documentWidth,
    documentHeight,
    documentTitle,
    documentSubtitle,
    labRows,
    billingRows,
    allRows,
    ocrTokens,
    loadingStage,
    currentCommand,
    setCommand,
    validationResult,
    setValidationResult,
    answerText,
    setAnswerText,
    overlayEnabled,
    setOverlayEnabled,
    activeFindingTagIndex,
    setActiveFinding,
    detectedDocumentType,
    universalDocType,
    universalDoc,
    currentPage,
    totalPages,
    setCurrentPage,
    availableEntities,
    error,
    setError,
    isOffline,
    resetResults,
    resetDocument,
    voiceProvider,
    backendUrl,
    preferredVoiceLang,
    preferredTtsLang,
    ttsEnabled,
  } = useAppStore();

  const {
    isListening,
    isProcessing,
    startSarvamRecording,
    stopSarvamRecordingAndExecute,
    runDirectQuery,
  } = useParallelPipeline();

  const [showSummary, setShowSummary] = useState(false);
  const [activeFinding, setActiveFindingLocal] = useState<FindingVerdict | null>(null);
  const [instructionText, setInstructionText] = useState('');
  const [keyboardVisible, setKeyboardVisible] = useState(false);

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    const showSub = Keyboard.addListener(showEvent, () => {
      setKeyboardVisible(true);
    });
    const hideSub = Keyboard.addListener(hideEvent, () => {
      setKeyboardVisible(false);
    });
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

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

  const str = (en: string, hi: string, ta: string) =>
    lang === 'hi-IN' ? hi : lang === 'ta-IN' ? ta : en;

  const handleCommand = useCallback(
    (rawText: string) => {
      setInstructionText(rawText);
      // For real uploaded documents (with evidence blocks), route through runDirectQuery
      // which uses universalValidator and handles all intent types including filter_by_field.
      // For sample documents, fall back to legacy validate() for backward compatibility.
      const hasUniversalDoc = Boolean(
        universalDoc?.evidenceBlocks && universalDoc.evidenceBlocks.length > 0
      );
      if (hasUniversalDoc) {
        runDirectQuery(rawText.trim());
        return;
      }
      const parsed = parseCommand(rawText, ocrTokens);
      setCommand(parsed);
      const result = validate(parsed, labRows, billingRows, allRows, lang, detectedDocumentType);
      setValidationResult(result);
      const answer = generateAnswer(result, lang, rawText);
      setAnswerText(answer.displayText);
      setStep('results');
    },
    [universalDoc, runDirectQuery, ocrTokens, labRows, billingRows, allRows, lang, detectedDocumentType, setCommand, setValidationResult, setAnswerText, setStep]
  );

  const handleVoicePress = useCallback(async () => {
    if (voiceProvider === 'sarvam') {
      if (isListening) {
        if (__DEV__) console.log('[Nishan/Viewer] Stopping Sarvam recording and executing');
        await stopSarvamRecordingAndExecute(undefined, (transcript) => {
          handleCommand(transcript);
        });
      } else {
        if (__DEV__) console.log('[Nishan/Viewer] Starting Sarvam recording');
        await startSarvamRecording();
      }
    }
  }, [voiceProvider, isListening, stopSarvamRecordingAndExecute, startSarvamRecording, handleCommand]);

  // Auto-run initial sample command if arriving with a fresh sample
  useEffect(() => {
    if (step === 'ready' && !validationResult) {
      let defaultQuery = 'Values outside reference range';
      if (detectedDocumentType === 'hospital_bill') {
        defaultQuery = 'Charges above 1500';
      } else if (detectedDocumentType === 'official_notice') {
        defaultQuery = 'Registration deadline';
      }
      setInstructionText(defaultQuery);
      handleCommand(defaultQuery);
    }
  }, [step, validationResult, detectedDocumentType, handleCommand]);

  const handleRunCommand = useCallback(() => {
    if (!currentCommand) return;
    setStep('running');

    setTimeout(() => {
      const result = validate(currentCommand, labRows, billingRows, allRows, lang);
      setValidationResult(result);
    }, 200);
  }, [currentCommand, labRows, billingRows, allRows, lang, setStep, setValidationResult]);

  const handleEditCommand = useCallback(() => {
    setStep('ready');
  }, [setStep]);

  const handleCancelCommand = useCallback(() => {
    resetResults();
  }, [resetResults]);

  const handleTapFinding = useCallback(
    (finding: FindingVerdict) => {
      setActiveFinding(finding.tagIndex ?? null);
      setActiveFindingLocal(finding);
    },
    [setActiveFinding]
  );

  const handleDismissCard = useCallback(() => {
    setActiveFinding(null);
    setActiveFindingLocal(null);
  }, [setActiveFinding]);

  const handleListenFinding = useCallback(() => {
    if (!activeFinding) return;
    const speechLang = preferredTtsLang || lang || 'en-IN';
    const text = `${activeFinding.label ?? ''}: ${activeFinding.value ?? ''}. ${activeFinding.reason ?? ''}`;
    SarvamTtsProvider.speak(text, speechLang, backendUrl);
  }, [activeFinding, preferredTtsLang, lang, backendUrl]);

  const handleScanNew = useCallback(() => {
    resetDocument();
    router.replace('/');
  }, [resetDocument, router]);

  const findings = validationResult?.findings ?? [];

  // Loading State
  if (step === 'loading') {
    const stageKey = loadingStage ?? 'ocr';
    const stageLabel = LOADING_STAGE_LABELS[stageKey] ?? LOADING_STAGE_LABELS.ocr;
    const label = lang === 'hi-IN' ? stageLabel.hi : lang === 'ta-IN' ? stageLabel.ta : stageLabel.en;

    return (
      <View style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
        <StatusBar style="dark" />
        <View style={styles.loadingScreen}>
          <View style={styles.skeletonContainer}>
            {[0.9, 0.7, 0.85, 0.6, 0.78, 0.65, 0.8, 0.5].map((w, i) => (
              <View key={i} style={[styles.skeletonBar, { width: `${w * 100}%` }]} />
            ))}
          </View>
          <ActivityIndicator size="small" color={Colors.primaryInk} />
          <Text style={styles.loadingLabel}>{label}</Text>
          <TouchableOpacity style={styles.cancelBtn} onPress={handleScanNew} accessibilityRole="button">
            <Text style={styles.cancelBtnText}>{str('Cancel', 'Ruko', 'Nillunga')}</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  // Error State
  if (step === 'error' && error) {
    return (
      <View style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
        <StatusBar style="dark" />
        <View style={styles.errorScreen}>
          <View style={styles.errorCard}>
            <Text style={styles.errorTitle}>
              {lang === 'hi-IN'
                ? 'Document clearly nahi padha ja saka.'
                : lang === 'ta-IN'
                ? 'Document theliva padikavillai.'
                : 'Could not read the document clearly.'}
            </Text>
            <Text style={styles.errorHint}>
              {lang === 'hi-IN'
                ? 'Photo blur, andheri, ya tilti ho sakti hai. Acchi roshni mein dobara lein.'
                : lang === 'ta-IN'
                ? 'Photo blur-aaga, irulaaga, alladu sariyaaga ilaama irukkalaam. Nalla vellichaththil meendum edungal.'
                : 'The photo may be blurry, too dark, or rotated. Try in better light.'}
            </Text>
          </View>
          <TouchableOpacity style={styles.retakeBtn} onPress={handleScanNew} accessibilityRole="button">
            <Text style={styles.retakeBtnText}>{str('Retake Photo', 'Dobara Photo Lein', 'Meendum Photo Edukka')}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.tryAgainBtn} onPress={() => setError(null)} accessibilityRole="button">
            <Text style={styles.tryAgainBtnText}>{str('Try Again', 'Phir Koshish', 'Meendum Muyarchi')}</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <StatusBar style="dark" />

      {/* Offline strip */}
      {isOffline && (
        <View style={styles.offlineStrip}>
          <Text style={styles.offlineText}>
            {str(
              'No internet. Tap Retry when connected.',
              'Internet nahi. Jab internet aaye tap karein.',
              'Internet illai. Vandhadhan Retry tap seiyungal.'
            )}
          </Text>
          <TouchableOpacity style={styles.retryBtn} onPress={() => {}}>
            <Text style={styles.retryBtnText}>{str('Retry', 'Dobara Try', 'Meendum Try')}</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Top Nav */}
      <View style={styles.topNav}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => {
            resetDocument();
            router.replace('/');
          }}
          accessibilityRole="button"
          accessibilityLabel="Back to camera"
        >
          <Text style={styles.backBtnText}>{str('Back', 'Wapas', 'Piragu')}</Text>
        </TouchableOpacity>
        <View style={styles.docInfo}>
          <Text style={styles.docTitle} numberOfLines={1}>
            {documentTitle}
          </Text>
          <Text style={styles.docSubtitle} numberOfLines={1}>
            {documentSubtitle}
          </Text>
        </View>
        {step === 'results' && (
          <TouchableOpacity
            style={styles.summaryBtn}
            onPress={() => setShowSummary(true)}
            accessibilityRole="button"
            accessibilityLabel="Open findings summary"
          >
            <Text style={styles.summaryBtnText}>
              {findings.filter((f) => f.type === 'draw').length}
              {str(' findings', ' findings', ' kandupidiththavai')}
            </Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Answer Banner */}
      {step === 'results' && !!answerText && (
        <View style={styles.answerBanner}>
          <Text style={styles.answerBannerText}>{answerText}</Text>
        </View>
      )}

      {/* Document Viewer */}
      <DocumentSpotlightViewer
        imageUri={documentUri}
        imageWidth={documentWidth}
        imageHeight={documentHeight}
        findings={step === 'results' ? findings : []}
        overlayEnabled={overlayEnabled}
        onToggleOverlay={() => setOverlayEnabled(!overlayEnabled)}
        onTapFinding={handleTapFinding}
        onScanNew={handleScanNew}
        activeFindingIndex={activeFindingTagIndex}
        docType={detectedDocumentType}
        currentPage={currentPage}
        totalPages={totalPages}
        onPageChange={setCurrentPage}
      />

      {/* Inspection Card */}
      {activeFinding && activeFinding.type === 'draw' && (
        <InspectionCard
          finding={activeFinding}
          lang={lang}
          onDismiss={handleDismissCard}
          onListen={handleListenFinding}
        />
      )}

      {/* Confirmation Bar */}
      {step === 'confirming' && currentCommand && (
        <View style={styles.confirmWrapper}>
          <ConfirmationBar
            command={currentCommand}
            lang={lang}
            onEdit={handleEditCommand}
            onRun={handleRunCommand}
            onCancel={handleCancelCommand}
          />
        </View>
      )}

      {/* Running indicator */}
      {step === 'running' && (
        <View style={styles.runningBar}>
          <ActivityIndicator size="small" color={Colors.primaryInk} />
          <Text style={styles.runningText}>
            {str('Verifying values...', 'Values verify ho rahi hain...', 'Values sari paarkkirein...')}
          </Text>
        </View>
      )}

      {/* Instruction Composer (Shared VoiceInstructionComposer) */}
      {(step === 'ready' || step === 'results') && (
        <VoiceInstructionComposer
          value={instructionText}
          onChangeText={setInstructionText}
          onSubmit={handleCommand}
          onVoicePress={handleVoicePress}
          voiceProvider={voiceProvider}
          waveformLabel={voiceProvider === 'sarvam' ? 'Speak to Nishan' : 'Dictate with Flow'}
          isProcessing={isProcessing}
          isListening={isListening}
          suggestions={keyboardVisible ? [] : dynamicSuggestions}
          hideSuggestions={keyboardVisible}
          bottomPadding={keyboardVisible ? Math.max(insets.bottom, 8) : insets.bottom + 4}
        />
      )}

      {/* Summary Sheet Modal */}
      {showSummary && validationResult && (
        <Modal
          visible={showSummary}
          transparent
          animationType="slide"
          onRequestClose={() => setShowSummary(false)}
        >
          <TouchableOpacity
            style={styles.modalBackdrop}
            activeOpacity={1}
            onPress={() => setShowSummary(false)}
          >
            <SummarySheet
              result={validationResult}
              lang={lang}
              onListen={() => {
                const count = validationResult.drawCount;
                const speechLang = preferredTtsLang || lang || 'en-IN';
                let speechText = `Found ${count} items to review.`;
                if (speechLang === 'hi-IN') speechText = `${count} items check karne ke liye mile.`;
                else if (speechLang === 'ta-IN') speechText = `${count} vishayangalai sari paarkka vendum.`;
                SarvamTtsProvider.speak(speechText, speechLang, backendUrl);
              }}
              onReset={() => {
                resetResults();
                setShowSummary(false);
              }}
              onShare={() => {}}
              onDismiss={() => setShowSummary(false)}
              onFindingPress={(finding) => {
                setActiveFindingLocal(finding);
                setActiveFinding(finding.tagIndex ?? null);
                setShowSummary(false);
              }}
              documentTitle={documentTitle}
            />
          </TouchableOpacity>
        </Modal>
      )}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.appBackground,
  },
  topNav: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: Colors.structuralBorder,
    backgroundColor: Colors.appBackground,
    zIndex: 10,
  },
  backBtn: {
    minHeight: Sizing.touchTarget,
    justifyContent: 'center',
    paddingRight: Spacing.md,
  },
  backBtnText: {
    fontSize: Typography.sizeMD,
    fontFamily: Typography.fontPrimary,
    color: Colors.secondaryText,
    fontWeight: '500',
  },
  docInfo: {
    flex: 1,
  },
  docTitle: {
    fontSize: Typography.sizeMD,
    fontWeight: Typography.weightBold,
    color: Colors.primaryInk,
    fontFamily: Typography.fontPrimary,
  },
  docSubtitle: {
    fontSize: Typography.sizeXS,
    color: Colors.secondaryText,
    fontFamily: Typography.fontPrimary,
  },
  answerBanner: {
    backgroundColor: Colors.lavenderLight,
    borderWidth: 1,
    borderColor: Colors.lavender,
    borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    marginHorizontal: Spacing.md,
    marginVertical: Spacing.xs,
  },
  answerBannerText: {
    fontSize: Typography.sizeSM,
    fontWeight: Typography.weightMedium,
    color: Colors.primaryInk,
    lineHeight: 20,
    fontFamily: Typography.fontPrimary,
  },
  summaryBtn: {
    minHeight: Sizing.touchTarget,
    paddingHorizontal: Spacing.md,
    backgroundColor: Colors.confirmationBar,
    borderRadius: BorderRadius.sm,
    borderWidth: 1,
    borderColor: Colors.structuralBorder,
    justifyContent: 'center',
    alignItems: 'center',
  },
  summaryBtnText: {
    fontSize: Typography.sizeSM,
    fontWeight: Typography.weightMedium,
    color: Colors.primaryInk,
    fontFamily: Typography.fontPrimary,
  },
  loadingScreen: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.xxl,
    backgroundColor: Colors.appBackground,
  },
  skeletonContainer: {
    width: '100%',
    gap: Spacing.md,
    marginBottom: Spacing.xxl,
    alignItems: 'center',
  },
  skeletonBar: {
    height: 18,
    backgroundColor: Colors.documentTray,
    borderRadius: BorderRadius.sm,
  },
  loadingLabel: {
    fontSize: Typography.sizeMD,
    color: Colors.secondaryText,
    fontFamily: Typography.fontPrimary,
    marginTop: Spacing.md,
    marginBottom: Spacing.xxl,
  },
  cancelBtn: {
    minHeight: Sizing.touchTarget,
    paddingHorizontal: Spacing.xl,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.structuralBorder,
    borderRadius: BorderRadius.sm,
  },
  cancelBtnText: {
    fontSize: Typography.sizeMD,
    color: Colors.secondaryText,
    fontFamily: Typography.fontPrimary,
  },
  errorScreen: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.xxl,
    backgroundColor: Colors.appBackground,
  },
  errorCard: {
    backgroundColor: Colors.cardSurface,
    borderWidth: 1,
    borderColor: Colors.refusalRed,
    borderRadius: BorderRadius.sm,
    padding: Spacing.xl,
    width: '100%',
    marginBottom: Spacing.xxl,
  },
  errorTitle: {
    fontSize: Typography.sizeLG,
    fontWeight: Typography.weightBold,
    color: Colors.refusalRed,
    fontFamily: Typography.fontPrimary,
    marginBottom: Spacing.sm,
  },
  errorHint: {
    fontSize: Typography.sizeMD,
    color: Colors.secondaryText,
    fontFamily: Typography.fontPrimary,
    lineHeight: 22,
  },
  retakeBtn: {
    height: Sizing.touchTarget,
    width: '100%',
    backgroundColor: Colors.primaryInk,
    borderRadius: BorderRadius.sm,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  retakeBtnText: {
    fontSize: Typography.sizeMD,
    fontWeight: Typography.weightSemibold,
    color: Colors.cardSurface,
    fontFamily: Typography.fontPrimary,
  },
  tryAgainBtn: {
    height: Sizing.touchTarget,
    width: '100%',
    borderWidth: 1,
    borderColor: Colors.structuralBorder,
    borderRadius: BorderRadius.sm,
    justifyContent: 'center',
    alignItems: 'center',
  },
  tryAgainBtnText: {
    fontSize: Typography.sizeMD,
    color: Colors.secondaryText,
    fontFamily: Typography.fontPrimary,
  },
  offlineStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.confirmationBar,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.structuralBorder,
  },
  offlineText: {
    flex: 1,
    fontSize: Typography.sizeXS,
    color: Colors.secondaryText,
    fontFamily: Typography.fontPrimary,
  },
  retryBtn: {
    minHeight: 36,
    paddingHorizontal: Spacing.md,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.structuralBorder,
    borderRadius: BorderRadius.sm,
    backgroundColor: Colors.cardSurface,
  },
  retryBtnText: {
    fontSize: Typography.sizeXS,
    fontWeight: Typography.weightMedium,
    color: Colors.primaryInk,
    fontFamily: Typography.fontPrimary,
  },
  confirmWrapper: {
    position: 'absolute',
    bottom: 80,
    left: 0,
    right: 0,
    zIndex: 100,
  },
  runningBar: {
    position: 'absolute',
    bottom: 90,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.confirmationBar,
    borderWidth: 1,
    borderColor: Colors.structuralBorder,
    borderRadius: BorderRadius.sm,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    zIndex: 100,
  },
  runningText: {
    fontSize: Typography.sizeMD,
    color: Colors.primaryInk,
    fontFamily: Typography.fontPrimary,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 26, 54, 0.42)',
    justifyContent: 'flex-end',
  },
});
