// Nishan Global App State (Zustand)
// Manages document, OCR, findings, language, camera-first AR state, and UI state

import { create } from 'zustand';
import { ParsedCommand } from '../engine/parser';
import { ValidationResult, LabRow, BillingRow, OCRRow } from '../engine/validator';
import { SampleDocument } from '../data/sampleDocuments';
import { QuadCorners, Matrix3x3, FrameStability } from '../vision/types';
import { UniversalDocument, UniversalDocType, DocumentEvidenceBlock } from '../types/document';
import { sampleToUniversalDocument } from '../engine/universalAdapter';
import { resolveBackendUrl } from '../config/env';

export type AppLang = 'en-IN' | 'hi-IN' | 'ta-IN';

export interface ActivityItem {
  id: string;
  title: string;
  subtitle: string;
  source: 'camera' | 'gallery' | 'sample';
  timestamp: number;
  docType: DetectedDocType | null;
}

export type DocumentSource =
  | 'camera'
  | 'gallery'
  | 'sample_blood'
  | 'sample_bill'
  | 'sample_notice'
  | null;

export type WorkflowStep =
  | 'empty'          // No document loaded
  | 'scanning'       // Camera open
  | 'loading'        // OCR in progress
  | 'ready'          // Document ready, waiting for command
  | 'confirming'     // Command parsed, awaiting Run confirmation
  | 'running'        // Deterministic validation running
  | 'results'        // Findings shown
  | 'error';

export type PipelineState =
  | 'idle'
  | 'listening'
  | 'reading_ocr'
  | 'checking_rows'
  | 'results'
  | 'ask'
  | 'refuse'
  | 'error';

export type LoadingStage = 'ocr' | 'rows' | 'validation' | 'highlights';

export type DetectedDocType = 'blood_report' | 'hospital_bill' | 'official_notice' | 'general';
export type VoiceProvider = 'sarvam' | 'wispr_flow' | 'manual';

export interface AppError {
  code:
    | 'blurry_photo'
    | 'ocr_fail'
    | 'noise'
    | 'offline'
    | 'file_type'
    | 'file_size'
    | 'permission_camera'
    | 'permission_mic'
    | 'permission_gallery'
    | 'model_not_found'
    | 'auth_error'
    | 'quota_exceeded'
    | 'incompatible_document_type'
    | 'ambiguous_entity'
    | 'not_found'
    | 'unknown';
  message: string;
}

interface AppState {
  // Language
  lang: AppLang;
  setLang: (lang: AppLang) => void;

  // Workflow & Pipeline
  step: WorkflowStep;
  setStep: (step: WorkflowStep) => void;
  pipelineState: PipelineState;
  setPipelineState: (pipelineState: PipelineState) => void;

  // Camera & AR Tracking
  capturedFrame: string | null;
  setCapturedFrame: (uri: string | null) => void;
  quadCorners: QuadCorners | null;
  setQuadCorners: (corners: QuadCorners | null) => void;
  homographyMatrix: Matrix3x3 | null;
  setHomographyMatrix: (matrix: Matrix3x3 | null) => void;
  isLiveCameraActive: boolean;
  setIsLiveCameraActive: (active: boolean) => void;
  isFrameFrozen: boolean;
  setIsFrameFrozen: (frozen: boolean) => void;
  stabilityStatus: FrameStability;
  setStabilityStatus: (status: FrameStability) => void;

  // Document
  documentSource: DocumentSource;
  documentUri: string | null;
  // Document lifecycle & state isolation
  documentId: string | null;
  documentFingerprint: string | null;
  documentRevision: number;
  instructionRequestId: number;
  incrementInstructionRequestId: () => number;
  setDocumentFingerprint: (fingerprint: string | null) => void;

  documentWidth: number;
  documentHeight: number;
  documentTitle: string;
  documentSubtitle: string;
  detectedDocumentType: DetectedDocType | null;
  universalDocType: UniversalDocType | null;
  universalDoc: UniversalDocument | null;
  currentPage: number;
  totalPages: number;
  availableEntities: string[];

  // OCR Data
  labRows: LabRow[];
  billingRows: BillingRow[];
  allRows: OCRRow[];
  ocrTokens: string[];
  sectionHeadings: string[];
  isMockOcr: boolean;

  // Loading
  loadingStage: LoadingStage | null;
  isOffline: boolean;

  // Error
  error: AppError | null;

  // Command & Results
  currentCommand: ParsedCommand | null;
  validationResult: ValidationResult | null;
  answerText: string | null;
  setAnswerText: (answerText: string | null) => void;
  overlayEnabled: boolean;
  activeFindingTagIndex: number | null;

  // Actions
  loadSampleDocument: (doc: SampleDocument) => void;
  loadCapturedDocument: (uri: string) => void;
  loadUniversalDocument: (doc: UniversalDocument, ocrResult: any) => void;
  setOCRData: (
    labRows: LabRow[],
    billingRows: BillingRow[],
    allRows: OCRRow[],
    tokens: string[],
    headings: string[],
    isMock?: boolean,
    documentType?: DetectedDocType,
    availableEntities?: string[]
  ) => void;
  setUniversalDoc: (doc: UniversalDocument | null) => void;
  setUniversalDocType: (docType: UniversalDocType | null) => void;
  setCurrentPage: (page: number) => void;
  setTotalPages: (total: number) => void;
  setCommand: (cmd: ParsedCommand) => void;
  setValidationResult: (result: ValidationResult) => void;
  setOverlayEnabled: (enabled: boolean) => void;
  setActiveFinding: (tagIndex: number | null) => void;
  setLoadingStage: (stage: LoadingStage | null) => void;
  setError: (error: AppError | null) => void;
  setIsOffline: (offline: boolean) => void;
  clearHighlights: () => void;
  resetDocument: () => void;
  resetResults: () => void;

  // Nishan 2.0 — Onboarding & preferences
  onboardingComplete: boolean;
  setOnboardingComplete: (v: boolean) => void;
  preferredVoiceLang: AppLang;
  setPreferredVoiceLang: (l: AppLang) => void;
  preferredTtsLang: AppLang;
  setPreferredTtsLang: (l: AppLang) => void;
  hapticEnabled: boolean;
  setHapticEnabled: (v: boolean) => void;
  textSizeMultiplier: number;
  setTextSizeMultiplier: (v: number) => void;
  voiceProvider: VoiceProvider;
  setVoiceProvider: (p: VoiceProvider) => void;
  backendUrl: string;
  setBackendUrl: (url: string) => void;
  ttsEnabled: boolean;
  setTtsEnabled: (enabled: boolean) => void;
  // Detected speech language from last STT result (Sarvam returns language_code)
  detectedSpeechLang: AppLang | null;
  setDetectedSpeechLang: (lang: AppLang | null) => void;
  // OCR cache: hash of the last-processed document URI to avoid redundant OCR
  documentHash: string | null;
  setDocumentHash: (hash: string | null) => void;

  // Nishan 2.0 — Activity log
  activityItems: ActivityItem[];
  addActivityItem: (item: ActivityItem) => void;
  removeActivityItem: (id: string) => void;
  clearActivity: () => void;
}

export const useAppStore = create<AppState>((set, get) => ({
  lang: 'en-IN',
  setLang: (lang) => set({ lang }),

  step: 'ready',
  setStep: (step) => set({ step }),
  pipelineState: 'idle',
  setPipelineState: (pipelineState) => set({ pipelineState }),

  // Camera & AR Tracking
  capturedFrame: null,
  setCapturedFrame: (uri) => set({ capturedFrame: uri }),
  quadCorners: null,
  setQuadCorners: (corners) => set({ quadCorners: corners }),
  homographyMatrix: null,
  setHomographyMatrix: (matrix) => set({ homographyMatrix: matrix }),
  isLiveCameraActive: true,
  setIsLiveCameraActive: (active) => set({ isLiveCameraActive: active }),
  isFrameFrozen: false,
  setIsFrameFrozen: (frozen) => set({ isFrameFrozen: frozen }),
  stabilityStatus: 'stable',
  setStabilityStatus: (stabilityStatus) => set({ stabilityStatus }),

  // Document lifecycle & state isolation
  documentId: null,
  documentFingerprint: null,
  documentRevision: 0,
  instructionRequestId: 0,
  incrementInstructionRequestId: () => {
    const nextId = get().instructionRequestId + 1;
    set({ instructionRequestId: nextId });
    return nextId;
  },
  setDocumentFingerprint: (fingerprint) => set({ documentFingerprint: fingerprint }),

  // Document
  documentSource: null,
  documentUri: null,
  documentWidth: 793,
  documentHeight: 1122,
  documentTitle: '',
  documentSubtitle: '',
  detectedDocumentType: null,
  universalDocType: null,
  universalDoc: null,
  currentPage: 1,
  totalPages: 1,
  availableEntities: [],
  setUniversalDoc: (universalDoc) =>
    set({
      universalDoc,
      totalPages: universalDoc?.totalPages || 1,
      currentPage: 1,
      universalDocType: universalDoc?.docType || null,
      documentTitle: universalDoc?.title || get().documentTitle,
      documentSubtitle: universalDoc?.subtitle || get().documentSubtitle,
      availableEntities: universalDoc?.entities && universalDoc.entities.length > 0 ? universalDoc.entities : get().availableEntities,
      validationResult: null,
      answerText: null,
      currentCommand: null,
      error: null,
    }),
  setUniversalDocType: (universalDocType) => set({ universalDocType }),
  setCurrentPage: (currentPage) => set({ currentPage }),
  setTotalPages: (totalPages) => set({ totalPages }),

  // OCR Data
  labRows: [],
  billingRows: [],
  allRows: [],
  ocrTokens: [],
  sectionHeadings: [],
  isMockOcr: false,

  loadingStage: null,
  isOffline: false,

  error: null,

  currentCommand: null,
  validationResult: null,
  answerText: null,
  setAnswerText: (answerText) => set({ answerText }),
  overlayEnabled: true,
  activeFindingTagIndex: null,

  loadSampleDocument: (doc) => {
    let source: DocumentSource = 'sample_blood';
    if (doc.type === 'hospital_bill') source = 'sample_bill';
    if (doc.type === 'official_notice') source = 'sample_notice';

    const entities =
      doc.type === 'blood_report'
        ? doc.labRows.map((r) => r.testName).filter(Boolean)
        : doc.type === 'hospital_bill'
        ? doc.billingRows.map((r) => r.description).filter(Boolean)
        : doc.allRows.map((r) => r.tokens.slice(0, 3).map((t) => t.text).join(' ')).filter(Boolean);

    const universalDoc = sampleToUniversalDocument(doc);

    const docId = `sample_${doc.type}_${Date.now()}`;
    set({
      documentId: docId,
      documentFingerprint: doc.imageUri,
      documentRevision: 1,
      documentHash: doc.imageUri,
      documentSource: source,
      documentUri: doc.imageUri,
      capturedFrame: doc.imageUri,
      documentWidth: doc.imageWidth,
      documentHeight: doc.imageHeight,
      documentTitle: doc.title,
      documentSubtitle: doc.subtitle,
      detectedDocumentType: doc.type,
      universalDocType: universalDoc.docType,
      universalDoc,
      currentPage: 1,
      totalPages: 1,
      availableEntities: entities,
      labRows: doc.labRows,
      billingRows: doc.billingRows,
      allRows: doc.allRows,
      ocrTokens: doc.allRows.flatMap((r) => r.tokens.map((t) => t.text)),
      sectionHeadings: doc.sectionHeadings,
      isMockOcr: true,
      step: 'ready',
      pipelineState: 'idle',
      error: null,
      currentCommand: null,
      validationResult: null,
      answerText: null,
      overlayEnabled: true,
      activeFindingTagIndex: null,
      instructionRequestId: get().instructionRequestId + 1,
    });

    // Privacy-conscious: only auto-retain fictional sample documents in activity history
    const sampleActivity: ActivityItem = {
      id: `act_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      title: doc.title,
      subtitle: doc.subtitle,
      source: 'sample',
      timestamp: Date.now(),
      docType: doc.type,
    };
    const currentItems = get().activityItems;
    set({
      activityItems: [sampleActivity, ...currentItems.slice(0, 49)],
    });
  },

  loadCapturedDocument: (uri) => {
    set({
      documentSource: 'camera',
      documentUri: uri,
      capturedFrame: uri,
      step: 'loading',
      pipelineState: 'reading_ocr',
      loadingStage: 'ocr',
      error: null,
      currentCommand: null,
      validationResult: null,
    });
  },

  loadUniversalDocument: (doc, ocrResult) => {
    const historyItem: ActivityItem = {
      id: doc.id,
      title: doc.title,
      subtitle: doc.subtitle || (doc.totalPages > 1 ? `${doc.totalPages} pages` : 'Uploaded document'),
      source: 'gallery',
      timestamp: Date.now(),
      docType: ocrResult?.documentType || 'general',
    };

    const docId = doc.id || `doc_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    set((state) => ({
      documentId: docId,
      documentFingerprint: doc.sourceUri,
      documentRevision: (state.documentRevision || 0) + 1,
      documentHash: doc.sourceUri,
      documentSource: 'gallery',
      documentUri: doc.sourceUri,
      capturedFrame: doc.pages[0]?.imageUri || doc.sourceUri,
      documentWidth: doc.pages[0]?.width || 793,
      documentHeight: doc.pages[0]?.height || 1122,
      documentTitle: doc.title,
      documentSubtitle: doc.subtitle || '',
      universalDoc: { ...doc, id: docId },
      universalDocType: doc.docType,
      currentPage: 1,
      totalPages: doc.totalPages,
      detectedDocumentType: ocrResult?.documentType || 'general',
      labRows: ocrResult?.labRows || [],
      billingRows: ocrResult?.billingRows || [],
      allRows: ocrResult?.allRows || [],
      ocrTokens: ocrResult?.tokens || [],
      sectionHeadings: ocrResult?.sections || [],
      isMockOcr: ocrResult?.isMock || false,
      availableEntities: doc.entities || [],
      activityItems: [historyItem, ...state.activityItems.slice(0, 49)],
      step: 'ready',
      pipelineState: 'idle',
      loadingStage: null,
      error: null,
      currentCommand: null,
      validationResult: null,
      answerText: null,
      activeFindingTagIndex: null,
    }));
  },

  setOCRData: (
    labRows,
    billingRows,
    allRows,
    tokens,
    headings,
    isMock = false,
    documentType?: DetectedDocType,
    availableEntities?: string[]
  ) => {
    const docType =
      documentType ||
      (labRows.length > 0 && labRows.some((r) => r.printedRange || r.unit)
        ? 'blood_report'
        : billingRows.length > 0 && billingRows.some((r) => r.amount && r.amount > 0)
        ? 'hospital_bill'
        : 'general');

    const entities =
      availableEntities && availableEntities.length > 0
        ? availableEntities
        : docType === 'blood_report'
        ? labRows.map((r) => r.testName).filter(Boolean)
        : docType === 'hospital_bill'
        ? billingRows.map((r) => r.description).filter(Boolean)
        : allRows.map((r) => r.tokens.slice(0, 3).map((t) => t.text).join(' ')).filter(Boolean);

    set({
      labRows,
      billingRows,
      allRows,
      ocrTokens: tokens,
      sectionHeadings: headings,
      isMockOcr: isMock,
      detectedDocumentType: docType,
      availableEntities: entities,
      step: 'ready',
      loadingStage: null,
    });
  },

  setCommand: (cmd) => set({ currentCommand: cmd, step: 'confirming' }),
  setValidationResult: (result) =>
    set({ validationResult: result, step: 'results', pipelineState: 'results' }),
  setOverlayEnabled: (enabled) => set({ overlayEnabled: enabled }),
  setActiveFinding: (tagIndex) => set({ activeFindingTagIndex: tagIndex }),
  setLoadingStage: (stage) => set({ loadingStage: stage }),
  setError: (error) => set({ error, step: error ? 'error' : get().step }),
  setIsOffline: (offline) => set({ isOffline: offline }),

  clearHighlights: () =>
    set({
      validationResult: null,
      answerText: null,
      currentCommand: null,
      pipelineState: 'idle',
      step: 'ready',
      overlayEnabled: true,
      activeFindingTagIndex: null,
      error: null,
      isFrameFrozen: false,
    }),

  resetDocument: () =>
    set({
      documentId: null,
      documentFingerprint: null,
      documentRevision: 0,
      documentHash: null,
      documentSource: null,
      documentUri: null,
      capturedFrame: null,
      quadCorners: null,
      homographyMatrix: null,
      documentTitle: '',
      documentSubtitle: '',
      detectedDocumentType: null,
      universalDocType: null,
      universalDoc: null,
      currentPage: 1,
      totalPages: 1,
      availableEntities: [],
      labRows: [],
      billingRows: [],
      allRows: [],
      ocrTokens: [],
      sectionHeadings: [],
      isMockOcr: false,
      step: 'ready',
      pipelineState: 'idle',
      error: null,
      currentCommand: null,
      validationResult: null,
      answerText: null,
      overlayEnabled: true,
      activeFindingTagIndex: null,
      loadingStage: null,
      isFrameFrozen: false,
      instructionRequestId: get().instructionRequestId + 1,
    }),

  resetResults: () =>
    set({
      validationResult: null,
      answerText: null,
      currentCommand: null,
      step: 'ready',
      pipelineState: 'idle',
      overlayEnabled: true,
      activeFindingTagIndex: null,
      isFrameFrozen: false,
    }),

  // Nishan 2.0 — Onboarding & preferences
  onboardingComplete: false,
  setOnboardingComplete: (v) => set({ onboardingComplete: v }),
  preferredVoiceLang: 'en-IN',
  setPreferredVoiceLang: (l) => set({ preferredVoiceLang: l }),
  preferredTtsLang: 'en-IN',
  setPreferredTtsLang: (l) => set({ preferredTtsLang: l }),
  hapticEnabled: true,
  setHapticEnabled: (v) => set({ hapticEnabled: v }),
  textSizeMultiplier: 1.0,
  setTextSizeMultiplier: (v) => set({ textSizeMultiplier: v }),
  voiceProvider: 'sarvam',
  setVoiceProvider: (voiceProvider) => set({ voiceProvider }),
  backendUrl: resolveBackendUrl(process.env.EXPO_PUBLIC_BACKEND_URL),
  setBackendUrl: (backendUrl) => set({ backendUrl: resolveBackendUrl(backendUrl) }),
  ttsEnabled: true,
  setTtsEnabled: (ttsEnabled) => set({ ttsEnabled }),
  detectedSpeechLang: null,
  setDetectedSpeechLang: (detectedSpeechLang) => set({ detectedSpeechLang }),
  documentHash: null,
  setDocumentHash: (documentHash) => set({ documentHash }),

  // Nishan 2.0 — Activity log
  activityItems: [],
  addActivityItem: (item) =>
    set((state) => ({ activityItems: [item, ...state.activityItems].slice(0, 50) })),
  removeActivityItem: (id) =>
    set((state) => ({ activityItems: state.activityItems.filter((i) => i.id !== id) })),
  clearActivity: () => set({ activityItems: [] }),
}));
