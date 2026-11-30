// Nishan Single-Tap Parallel Pipeline Hook
// Concurrently executes Process A (Silent Capture + OCR) and Process B (Wispr/Gemini Voice Recording + STT)

import { useState, useRef, useCallback, useEffect } from 'react';
import * as Speech from 'expo-speech';
import { CameraView } from 'expo-camera';
import { useAppStore } from '../store/appStore';
import { OcrProvider } from '../providers/OcrProvider';
import { SttProvider, SttResult } from '../providers/SttProvider';
import { SarvamVoiceProvider } from '../providers/SarvamVoiceProvider';
import { SarvamTtsProvider } from '../providers/SarvamTtsProvider';
import { parseCommand, parseCommandWithFallback } from '../engine/parser';
import { validate, ValidationResult } from '../engine/validator';
import { validateUniversal } from '../engine/universalValidator';
import { generateAnswer } from '../engine/answerGenerator';
import { DEFAULT_A4_FRAME } from '../vision/documentTracker';
import { getLocale } from '../locales';
import { resolveBackendUrl } from '../config/env';
import { reasonDocumentQueryWithGemini } from '../engine/geminiDocumentReasoner';

export interface ParallelPipelineHook {
  isListening: boolean;
  isProcessing: boolean;
  recordingSeconds: number;
  meteringLevel: number;
  stageMessage: string;
  isDictationOpen: boolean;
  setIsDictationOpen: (open: boolean) => void;
  startSingleTapPipeline: (
    cameraRef: React.RefObject<CameraView | null>
  ) => Promise<{ success: boolean; permissionDenied?: boolean }>;
  stopListeningAndProcess: () => Promise<void>;
  cancelPipeline: () => void;
  runDirectQuery: (
    textQuery: string,
    cameraRef?: React.RefObject<CameraView | null>
  ) => Promise<ValidationResult | null>;
  startSarvamRecording: () => Promise<boolean>;
  stopSarvamRecordingAndExecute: (
    cameraRef?: React.RefObject<CameraView | null>,
    onTranscript?: (text: string) => void
  ) => Promise<string>;
}

export function useParallelPipeline(): ParallelPipelineHook {
  const [isListening, setIsListening] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [meteringLevel, setMeteringLevel] = useState(0);
  const [stageMessage, setStageMessage] = useState('');
  const [isDictationOpen, setIsDictationOpen] = useState(false);

  const silenceTimerRef = useRef<any>(null);
  const maxTimeoutRef = useRef<any>(null);
  const secondsTimerRef = useRef<any>(null);
  const cancelledRef = useRef(false);

  const activeCapturePromiseRef = useRef<Promise<{ uri: string; base64?: string } | null> | null>(null);

  const {
    lang,
    labRows,
    billingRows,
    allRows,
    ocrTokens,
    setOCRData,
    setUniversalDoc,
    setUniversalDocType,
    setCurrentPage,
    setTotalPages,
    setCapturedFrame,
    setQuadCorners,
    setCommand,
    setValidationResult,
    setPipelineState,
    setError,
    setDetectedSpeechLang,
    setDocumentHash,
    setAnswerText,
  } = useAppStore();

  const currentLocale = getLocale(lang);

  // Clear live recording timer on unmount
  useEffect(() => {
    return () => {
      if (secondsTimerRef.current) clearInterval(secondsTimerRef.current);
      if (maxTimeoutRef.current) clearTimeout(maxTimeoutRef.current);
    };
  }, []);

  const cancelPipeline = useCallback(() => {
    cancelledRef.current = true;
    if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
    if (maxTimeoutRef.current) clearTimeout(maxTimeoutRef.current);
    if (secondsTimerRef.current) clearInterval(secondsTimerRef.current);
    SttProvider.cancelRecording();
    SarvamVoiceProvider.cancelRecording();
    SarvamTtsProvider.stop();
    setIsListening(false);
    setIsProcessing(false);
    setRecordingSeconds(0);
    setStageMessage('');
    setPipelineState('idle');
  }, [setPipelineState]);

  const runDirectQuery = useCallback(
    async (
      textQuery: string,
      cameraRef?: React.RefObject<CameraView | null>
    ): Promise<ValidationResult | null> => {
      if (!textQuery.trim()) return null;

      const currentQueryId = useAppStore.getState().incrementInstructionRequestId();
      setIsProcessing(true);

      try {
        const store = useAppStore.getState();
        let activeLabRows = store.labRows;
        let activeBillingRows = store.billingRows;
        let activeAllRows = store.allRows;
        let activeTokens = store.ocrTokens;

        // If on live camera (not a sample doc) and no document frame has been captured yet,
        // capture the live frame and extract with Gemini OCR.
        // For repeated instructions on the SAME captured document (capturedFrame exists with evidence),
        // reuse the cached OCR data instantly without recapturing.
        const isSample = Boolean(store.documentUri?.startsWith('sample://'));
        const hasExistingDocument = Boolean(store.capturedFrame && store.universalDoc?.evidenceBlocks?.length);
        if (!isSample && cameraRef?.current && !hasExistingDocument) {
          setPipelineState('reading_ocr');
          setStageMessage('Reading document...');
          console.log('[Pipeline] Capturing camera frame for document intelligence...');
          const photo = await cameraRef.current.takePictureAsync({
            quality: 0.8,
            base64: true,
          });

          if (photo && photo.uri) {
            setCapturedFrame(photo.uri);
            setQuadCorners(DEFAULT_A4_FRAME);
            const { universalDoc, ocrResult } = await OcrProvider.extractUniversal(
              photo.uri,
              'image/jpeg',
              'Captured Document',
              photo.base64
            );

            if (ocrResult.noKey) {
              console.log('[Pipeline] No OCR key configured. Prompting user to add EXPO_PUBLIC_GEMINI_API_KEY or use Samples.');
              setError({
                code: 'ocr_fail',
                message: 'Add EXPO_PUBLIC_GEMINI_API_KEY in .env for live camera OCR, or tap Samples to test.',
              });
              setStageMessage('');
              setPipelineState('idle');
              return null;
            }

            if (ocrResult.errorCode) {
              console.warn('[Pipeline] OCR returned error code:', ocrResult.errorCode, ocrResult.error);
              let msg = 'Could not read document. Please try again.';
              if (ocrResult.errorCode === 'model_not_found') {
                msg = 'Gemini model not found (404). Check EXPO_PUBLIC_GEMINI_MODEL in .env.';
              } else if (ocrResult.errorCode === 'auth_error') {
                msg = 'Gemini authentication failed (401/403). Check EXPO_PUBLIC_GEMINI_API_KEY.';
              } else if (ocrResult.errorCode === 'quota_exceeded') {
                msg = 'Gemini API quota exceeded (429). Please wait a moment and try again.';
              } else if (ocrResult.errorCode === 'network_error') {
                msg = 'Network connection error. Check internet connection and try again.';
              }
              setError({
                code: ocrResult.errorCode as any,
                message: msg,
              });
              setStageMessage('');
              setPipelineState('error');
              return null;
            }

            activeLabRows = ocrResult.labRows;
            activeBillingRows = ocrResult.billingRows;
            activeAllRows = ocrResult.allRows;
            activeTokens = ocrResult.tokens;

            setUniversalDoc(universalDoc);
            setUniversalDocType(universalDoc.docType);
            setCurrentPage(1);
            setTotalPages(universalDoc.totalPages);
            // Persist document hash for OCR caching
            if (photo.uri) setDocumentHash(photo.uri);

            setOCRData(
              ocrResult.labRows,
              ocrResult.billingRows,
              ocrResult.allRows,
              ocrResult.tokens,
              ocrResult.sections,
              ocrResult.isMock,
              ocrResult.documentType,
              ocrResult.availableEntities
            );
          }
        }

        const hasUniversalBlocks = Boolean(store.universalDoc && store.universalDoc.evidenceBlocks.length > 0);
        if (!isSample && activeAllRows.length === 0 && !hasUniversalBlocks) {
          setError({
            code: 'ocr_fail',
            message: 'No readable text or table rows found in document photo. Ensure good lighting and document is in focus.',
          });
          setStageMessage('');
          setPipelineState('error');
          return null;
        }

        setPipelineState('checking_rows');
        setStageMessage(currentLocale.ui.checking);

        const appState = useAppStore.getState();
        const tokensToMatch =
          activeTokens.length > 0
            ? activeTokens
            : activeAllRows.length > 0
            ? activeAllRows.flatMap((r) => r.tokens.map((t) => t.text))
            : appState.universalDoc?.evidenceBlocks?.flatMap((b) => b.text.split(/\s+/)) || [];

        const availableEntities =
          appState.availableEntities.length > 0
            ? appState.availableEntities
            : appState.universalDoc?.entities || [];
        const documentType = appState.detectedDocumentType || appState.universalDoc?.docType || 'general';
        const activeFindings = appState.validationResult?.findings || [];

        // 1. Primary: Grounded Gemini Document Reasoning (bypasses fragile rule-based parsers)
        const geminiReasoned = await reasonDocumentQueryWithGemini(
          textQuery,
          appState.universalDoc,
          activeAllRows,
          lang
        );

        // Guard against stale async responses if user switched doc or typed new query
        if (currentQueryId !== useAppStore.getState().instructionRequestId) {
          console.log('[Pipeline] Query result superseded by newer request');
          return null;
        }

        let result: ValidationResult;
        if (geminiReasoned) {
          result = geminiReasoned.result;
          setCommand(result.command);
          setValidationResult(result);
          setAnswerText(geminiReasoned.answerText);
          if (geminiReasoned.detectedLang) {
            setDetectedSpeechLang(geminiReasoned.detectedLang as any);
          }
        } else {
          // 2. Deterministic fallback for offline / mock testing
          const parsed = await parseCommandWithFallback(textQuery, tokensToMatch, availableEntities, documentType);
          setCommand(parsed);

          if (appState.universalDoc && appState.universalDoc.evidenceBlocks.length > 0) {
            result = validateUniversal(parsed, appState.universalDoc, lang, activeFindings);
          } else {
            result = validate(
              parsed,
              activeLabRows,
              activeBillingRows,
              activeAllRows,
              lang,
              documentType as any,
              activeFindings
            );
          }
          setValidationResult(result);
          const answer = generateAnswer(result, lang, textQuery);
          setAnswerText(answer.displayText);
        }

        if (result.askCount > 0 && result.drawCount === 0) {
          setPipelineState('ask');
        } else if (result.refuseCount > 0 && result.drawCount === 0) {
          setPipelineState('refuse');
        } else {
          setPipelineState('results');
        }

        // 3. Spoken feedback via Sarvam TTS (unified across Voice, Run button, and Suggestion chips)
        const currentStore = useAppStore.getState();
        if (currentStore.ttsEnabled && currentStore.answerText) {
          const ttsLang = currentStore.detectedSpeechLang || currentStore.preferredTtsLang || currentStore.lang || 'en-IN';
          const backend = resolveBackendUrl(currentStore.backendUrl);
          SarvamTtsProvider.speak(currentStore.answerText, ttsLang as any, backend);
        }

        return result;
      } catch (err) {
        console.warn('Error running direct query:', err);
        setError({
          code: 'unknown',
          message: 'Failed to process instruction.',
        });
        setPipelineState('error');
        return null;
      } finally {
        setIsProcessing(false);
        setStageMessage('');
      }
    },
    [
      ocrTokens,
      allRows,
      lang,
      labRows,
      billingRows,
      currentLocale.ui.checking,
      setCommand,
      setValidationResult,
      setPipelineState,
      setError,
      setCapturedFrame,
      setQuadCorners,
      setOCRData,
    ]
  );

  const processPipelineResults = useCallback(
    async (
      capturePromise: Promise<{ uri: string; base64?: string } | null>,
      audioPromise: Promise<SttResult>
    ) => {
      setIsProcessing(true);
      setPipelineState('reading_ocr');
      setStageMessage(currentLocale.ui.processing);

      try {
        // Concurrently await Process A photo capture and Process B audio transcription result
        const [photoCapture, sttResult] = await Promise.all([capturePromise, audioPromise]);

        if (cancelledRef.current) return;

        const photoUri = photoCapture?.uri || null;
        const photoBase64 = photoCapture?.base64;

        // Perform OCR on captured frame if needed
        let activeLabRows = labRows;
        let activeBillingRows = billingRows;
        let activeAllRows = allRows;
        let activeTokens = ocrTokens;

        if (photoUri && (activeAllRows.length === 0 || !activeTokens.length)) {
          setStageMessage('Reading document...');
          const ocrResult = await OcrProvider.extract(photoUri, DEFAULT_A4_FRAME, photoBase64);
          if (cancelledRef.current) return;

          if (ocrResult.noKey) {
            console.log('[Pipeline] No OCR key configured. Prompting user to add EXPO_PUBLIC_GEMINI_API_KEY or use Samples.');
            setError({
              code: 'ocr_fail',
              message: 'Add EXPO_PUBLIC_GEMINI_API_KEY in .env for live camera OCR, or tap Samples to test.',
            });
            setStageMessage('');
            setPipelineState('idle');
            return;
          }

          if (ocrResult.errorCode) {
            console.warn('[Pipeline] OCR returned error code:', ocrResult.errorCode, ocrResult.error);
            let msg = 'Could not read document. Please try again.';
            if (ocrResult.errorCode === 'model_not_found') {
              msg = 'Gemini model not found (404). Check EXPO_PUBLIC_GEMINI_MODEL in .env.';
            } else if (ocrResult.errorCode === 'auth_error') {
              msg = 'Gemini authentication failed (401/403). Check EXPO_PUBLIC_GEMINI_API_KEY.';
            } else if (ocrResult.errorCode === 'quota_exceeded') {
              msg = 'Gemini API quota exceeded (429). Please wait a moment and try again.';
            } else if (ocrResult.errorCode === 'network_error') {
              msg = 'Network connection error. Check internet connection and try again.';
            }
            setError({
              code: ocrResult.errorCode as any,
              message: msg,
            });
            setStageMessage('');
            setPipelineState('error');
            return;
          }

          activeLabRows = ocrResult.labRows;
          activeBillingRows = ocrResult.billingRows;
          activeAllRows = ocrResult.allRows;
          activeTokens = ocrResult.tokens;

          setOCRData(
            ocrResult.labRows,
            ocrResult.billingRows,
            ocrResult.allRows,
            ocrResult.tokens,
            ocrResult.sections,
            ocrResult.isMock,
            ocrResult.documentType,
            ocrResult.availableEntities
          );
        }

        if (cancelledRef.current) return;

        const isSample = Boolean(useAppStore.getState().documentUri?.startsWith('sample://'));
        if (!isSample && activeAllRows.length === 0) {
          setError({
            code: 'ocr_fail',
            message: 'No readable text or table rows found in document photo. Ensure good lighting and document is in focus.',
          });
          setStageMessage('');
          setPipelineState('error');
          return;
        }

        // Check STT API errors
        if (sttResult.errorCode) {
          console.warn('[Pipeline] STT returned error code:', sttResult.errorCode, sttResult.error);
          let msg = 'Could not transcribe audio.';
          if (sttResult.errorCode === 'model_not_found') {
            msg = 'Gemini model not found (404). Check EXPO_PUBLIC_GEMINI_MODEL in .env.';
          } else if (sttResult.errorCode === 'auth_error') {
            msg = 'Gemini authentication failed (401/403). Check EXPO_PUBLIC_GEMINI_API_KEY.';
          } else if (sttResult.errorCode === 'quota_exceeded') {
            msg = 'Gemini API quota exceeded (429). Please wait a moment and try again.';
          }
          setError({
            code: sttResult.errorCode as any,
            message: msg,
          });
          setStageMessage('');
          setPipelineState('error');
          return;
        }

        // Case 1: No STT API key configured in .env
        // Do NOT say "could not hear audio". Open the focused dictation/keyboard bar so user can dictate via Wispr Flow keyboard or tap a chip.
        if (sttResult.noKey) {
          console.log('[Pipeline] No STT key present. Activating keyboard / Wispr Flow dictation bar.');
          setPipelineState('idle');
          setIsDictationOpen(true);
          return;
        }

        // Case 2: Audio was too brief (<800ms)
        if (sttResult.tooShort) {
          console.log('[Pipeline] Audio duration was under 800ms.');
          setError({
            code: 'noise',
            message: 'Recording was under 1 second. Tap mic, speak your question, then tap to stop.',
          });
          setPipelineState('idle');
          setIsDictationOpen(true);
          return;
        }

        const transcript = sttResult.transcript;

        // Case 3: Empty transcript despite valid duration and configured key
        if (!transcript || transcript.trim().length === 0) {
          const noiseMsg = 'Could not understand audio. Tap to try again or tap a suggestion.';
          setError({
            code: 'noise',
            message: noiseMsg,
          });
          setPipelineState('idle');
          setIsDictationOpen(true);
          try {
            Speech.speak(noiseMsg, {
              language: lang === 'ta-IN' ? 'ta' : lang === 'hi-IN' ? 'hi' : 'en',
            });
          } catch {
            // Speech fallback
          }
          return;
        }

        // Case 4: Successfully transcribed speech
        setPipelineState('checking_rows');
        setStageMessage(currentLocale.ui.checking);

        const appState = useAppStore.getState();
        const availableEntities =
          appState.availableEntities.length > 0
            ? appState.availableEntities
            : appState.universalDoc?.entities || [];
        const documentType = appState.detectedDocumentType || appState.universalDoc?.docType || 'general';
        const activeFindings = appState.validationResult?.findings || [];
        const voiceTokensToMatch =
          activeTokens.length > 0
            ? activeTokens
            : appState.universalDoc?.evidenceBlocks?.flatMap((b) => b.text.split(/\s+/)) || [];

        const parsed = await parseCommandWithFallback(transcript, voiceTokensToMatch, availableEntities, documentType);
        setCommand(parsed);

        let validation: ValidationResult;
        if (appState.universalDoc && appState.universalDoc.evidenceBlocks.length > 0) {
          validation = validateUniversal(parsed, appState.universalDoc, lang, activeFindings);
        } else {
          validation = validate(
            parsed,
            activeLabRows,
            activeBillingRows,
            activeAllRows,
            lang,
            documentType as any,
            activeFindings
          );
        }
        setValidationResult(validation);
        const answer = generateAnswer(validation, lang, transcript);
        setAnswerText(answer.displayText);

        if (validation.askCount > 0 && validation.drawCount === 0) {
          setPipelineState('ask');
        } else if (validation.refuseCount > 0 && validation.drawCount === 0) {
          setPipelineState('refuse');
        } else {
          setPipelineState('results');
        }
      } catch (err) {
        console.error('[Pipeline] Parallel pipeline error:', err);
        setError({
          code: 'ocr_fail',
          message: 'Could not process document and voice instruction.',
        });
        setPipelineState('error');
      } finally {
        setIsProcessing(false);
        setStageMessage('');
      }
    },
    [
      currentLocale.ui.processing,
      currentLocale.ui.checking,
      labRows,
      billingRows,
      allRows,
      ocrTokens,
      setOCRData,
      lang,
      setCommand,
      setValidationResult,
      setPipelineState,
      setError,
    ]
  );

  const stopListeningAndProcess = useCallback(async () => {
    if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
    if (maxTimeoutRef.current) clearTimeout(maxTimeoutRef.current);
    if (secondsTimerRef.current) clearInterval(secondsTimerRef.current);

    setIsListening(false);
    setRecordingSeconds(0);

    // Audio promise resolves with SttResult
    const audioPromise = SttProvider.stopAndTranscribe();

    // Default capture promise (using the background capture started on mic press or existing frame)
    const existingUri = useAppStore.getState().capturedFrame;
    const capturePromise =
      activeCapturePromiseRef.current ||
      Promise.resolve(existingUri ? { uri: existingUri } : null);

    await processPipelineResults(capturePromise, audioPromise);
  }, [processPipelineResults]);

  const startSingleTapPipeline = useCallback(
    async (cameraRef: React.RefObject<CameraView | null>) => {
      cancelledRef.current = false;
      setError(null);
      setRecordingSeconds(0);

      // Process B: Start audio recording with expo-audio
      const startResult = await SttProvider.startRecording((metering) => {
        setMeteringLevel(metering);
      });

      if (!startResult.success) {
        setIsListening(false);
        setPipelineState('idle');

        if (startResult.permissionDenied) {
          setError({
            code: 'permission_mic',
            message: 'Microphone permission required for voice instructions.',
          });
          return { success: false, permissionDenied: true };
        }

        const isAvail = SttProvider.isAvailable();
        setError({
          code: isAvail ? 'permission_mic' : 'noise',
          message: isAvail
            ? 'Microphone permission required for voice instructions.'
            : 'Audio recording is unavailable in Expo Go. Tap a suggestion chip or type your command.',
        });
        setIsDictationOpen(true);
        return { success: false };
      }

      setIsListening(true);
      setPipelineState('listening');
      setStageMessage(currentLocale.ui.listening);

      // Start live recording second timer
      secondsTimerRef.current = setInterval(() => {
        setRecordingSeconds((prev) => prev + 1);
      }, 1000);

      // Process A: Silent background capture
      const capturePromise = (async (): Promise<{ uri: string; base64?: string } | null> => {
        try {
          if (cameraRef && cameraRef.current) {
            console.log('[Pipeline] Taking silent background photo for OCR (quality 0.8, base64: true)...');
            const photo = await cameraRef.current.takePictureAsync({
              quality: 0.8,
              base64: true,
            });
            if (photo && photo.uri) {
              console.log('[Pipeline] Background photo captured:', photo.uri, photo.base64 ? '(in-memory base64 available)' : '');
              setCapturedFrame(photo.uri);
              setQuadCorners(DEFAULT_A4_FRAME);
              return { uri: photo.uri, base64: photo.base64 };
            }
          }
        } catch (err) {
          console.warn('[Pipeline] Silent camera capture notice:', err);
        }
        const existingUri = useAppStore.getState().capturedFrame;
        return existingUri ? { uri: existingUri } : null;
      })();

      activeCapturePromiseRef.current = capturePromise;

      // Auto-stop after 12 seconds max duration if user forgot to tap stop
      maxTimeoutRef.current = setTimeout(() => {
        console.log('[Pipeline] Max recording duration reached (12s). Stopping automatically.');
        stopListeningAndProcess();
      }, 12000);

      return { success: true };
    },
    [
      currentLocale.ui.listening,
      setPipelineState,
      setError,
      setCapturedFrame,
      setQuadCorners,
      stopListeningAndProcess,
    ]
  );

  const stopSarvamRecordingAndExecute = useCallback(
    async (
      cameraRef?: React.RefObject<CameraView | null>,
      onTranscript?: (text: string) => void
    ): Promise<string> => {
      if (secondsTimerRef.current) {
        clearInterval(secondsTimerRef.current);
        secondsTimerRef.current = null;
      }
      if (maxTimeoutRef.current) {
        clearTimeout(maxTimeoutRef.current);
        maxTimeoutRef.current = null;
      }
      setIsListening(false);
      setIsProcessing(true);
      setStageMessage('Transcribing with Sarvam saaras:v3…');

      try {
        const store = useAppStore.getState();
        const backendUrl = resolveBackendUrl(store.backendUrl);
        const voiceLang = store.preferredVoiceLang || store.lang || 'en-IN';

        const sttResult = await SarvamVoiceProvider.stopAndTranscribe(backendUrl, voiceLang);

        if (!sttResult.success || !sttResult.transcript.trim()) {
          setIsProcessing(false);
          setStageMessage('');
          if (sttResult.error) {
            setError({
              code: 'unknown',
              message: sttResult.error,
            });
          }
          return '';
        }

        const transcript = sttResult.transcript.trim();
        if (__DEV__) console.log(`[Pipeline] Sarvam STT transcription received: "${transcript}"`);

        // Persist detected speech language for TTS routing (Bug 4 fix)
        if (sttResult.languageCode) {
          const detectedLang = sttResult.languageCode as any;
          setDetectedSpeechLang(detectedLang);
          if (__DEV__) console.log(`[Pipeline] Detected speech language: ${detectedLang}`);
        }

        onTranscript?.(transcript);

        // Execute instruction (which automatically generates findings and speaks grounded answer via Sarvam TTS)
        await runDirectQuery(transcript, cameraRef);

        return transcript;
      } catch (err: any) {
        console.error('[Pipeline] Error stopping Sarvam recording:', err);
        setError({
          code: 'unknown',
          message: 'Failed to transcribe voice instruction.',
        });
        return '';
      } finally {
        setIsProcessing(false);
        setStageMessage('');
      }
    },
    [runDirectQuery, setError]
  );

  const startSarvamRecording = useCallback(async () => {
    try {
      await SarvamTtsProvider.stop();
      setError(null);
      const res = await SarvamVoiceProvider.startRecording();
      if (!res.success) {
        if (res.permissionDenied) {
          setError({
            code: 'permission_mic',
            message: 'Microphone permission is required to speak your instruction.',
          });
        }
        setIsListening(false);
        setStageMessage('');
        return false;
      }
      setIsListening(true);
      setStageMessage('Listening… Speak your instruction');
      setRecordingSeconds(0);
      if (secondsTimerRef.current) clearInterval(secondsTimerRef.current);
      secondsTimerRef.current = setInterval(() => {
        setRecordingSeconds((prev) => prev + 1);
      }, 1000);

      // Auto-stop after 12s if user forgot to tap stop
      if (maxTimeoutRef.current) clearTimeout(maxTimeoutRef.current);
      maxTimeoutRef.current = setTimeout(() => {
        if (SarvamVoiceProvider.isRecording()) {
          console.log('[Pipeline] Sarvam recording max duration reached (12s). Stopping automatically.');
          stopSarvamRecordingAndExecute();
        }
      }, 12000);

      return true;
    } catch (err: any) {
      console.error('[Pipeline] Error starting Sarvam recording:', err);
      setIsListening(false);
      setStageMessage('');
      return false;
    }
  }, [setError, stopSarvamRecordingAndExecute]);

  return {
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
  };
}
