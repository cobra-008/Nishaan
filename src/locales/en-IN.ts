// Indian English locale - en-IN
// Nishan voice command lexicon and UI strings

export const locale = {
  lang: 'en-IN',
  name: 'Indian English',

  // ---- UI Strings ----
  ui: {
    appName: 'Nishan',
    tagline: 'Understand your documents.',

    // Home screen
    scanPaper: 'Scan Paper',
    uploadImage: 'Upload Image',
    tryBloodReport: 'Try Sample Blood Report',
    tryHospitalBill: 'Try Sample Hospital Bill',
    scanDescription: 'Point your camera at a printed document',
    uploadDescription: 'Choose an image from your gallery',

    // Voice bar
    tapToSpeak: 'Tap to speak...',
    holdMic: 'Hold mic to speak',
    listening: 'Listening...',
    processing: 'Processing your command...',

    // Confirmation bar
    checking: 'Checking:',
    edit: 'Edit',
    run: 'Run',
    cancel: 'Cancel',

    // Viewer controls
    overlayOn: 'Overlay On',
    overlayOff: 'Overlay Off',
    zoom1x: '1x',
    zoom14x: '1.4x',
    scanNew: 'Scan New',

    // Inspection card
    discussWithDoctor: 'Discuss with your doctor.',
    reviewAtBilling: 'Review at billing desk.',
    ocrSource: 'OCR source:',
    abovePrintedRange: 'Above printed range',
    belowPrintedRange: 'Below printed range',
    withinRange: 'Within normal range',
    duplicateEntry: 'appears more than once',
    aboveThreshold: 'Amount above threshold',

    // Summary sheet
    findings: 'Findings',
    unreadableRows: 'Unreadable Rows',
    noFindings: 'No matching lines found',
    listen: 'Listen',
    resetHighlights: 'Reset Highlights',
    shareAnnotated: 'Share Annotated Image',

    // States
    documentReady: 'Document ready. Tap the instruction bar to speak.',
    noResultsFound: 'No matching lines found',
    retakePhoto: 'Retake Photo',
    tryAgain: 'Try Again',
    openSettings: 'Open Settings',
    uploadFromGallery: 'Upload from Gallery',
    typeCommand: 'Type Command',
    retry: 'Retry',

    // Loading stages
    loadingOCR: 'Reading your document...',
    loadingRows: 'Reading table rows...',
    loadingValidation: 'Verifying values...',
    loadingHighlights: 'Preparing highlights...',

    // Errors
    errorBlurry: 'Could not read the document clearly.',
    errorBlurryHint: 'The photo may be blurry, too dark, or rotated. Please retake in good light.',
    errorNoise: 'Too much background noise. Move closer and speak again.',
    errorGarbled: 'Could not understand the voice command. Please try again.',
    errorOffline: 'No internet connection. Document saved. Tap Retry when connected.',
    errorFileType: 'Only JPG and PNG images are supported.',
    errorFileSize: 'Image is too large. Please use an image under 20 MB.',
    errorPermissionCamera: 'Camera access is needed to scan documents.',
    errorPermissionMic: 'Microphone access is needed to hear your command.',
    errorPermissionGallery: 'Gallery access is needed to load images.',

    // Privacy screen
    privacyTitle: 'Data and Privacy',
    privacyEphemeral: 'Your document image is processed only while the app is open and is never stored on our servers.',
    privacyVoice: 'Your voice command is converted to text on-device and is never sent to or mixed with your document content.',
    privacyNoBackground: 'Nothing is retained in the background. When you close the app, all data is cleared.',
    privacyShare: 'The Share Annotated Image feature generates a file on your device only - it does not upload anything.',
  },

  // ---- Voice Command Lexicon ----
  // Maps spoken phrases to canonical intents
  intents: {
    range_check: [
      'highlight every value outside its printed reference range',
      'show values outside range',
      'mark abnormal values',
      'flag out of range',
      'show high and low values',
      'values outside normal',
      'abnormal results',
      'show me what is abnormal',
      'highlight abnormal',
      'out of range values',
      'values not in range',
    ],
    amount_filter: [
      'mark charges above',
      'show amounts above',
      'highlight charges more than',
      'flag bills above',
      'charges greater than',
      'amounts exceeding',
      'entries above',
    ],
    repeated_entry: [
      'repeated entries',
      'duplicate charges',
      'duplicate entries',
      'show duplicates',
      'repeated billing',
      'possible duplicates',
      'entries that appear twice',
      'check for duplicates',
    ],
    semantic_search: [
      'show',
      'find',
      'highlight',
      'where is',
      'scroll to',
      'go to',
      'mark',
    ],
  },

  // ---- Fuzzy Medical Term Lexicon ----
  medicalTerms: {
    hemoglobin: ['hemoglobin', 'haemoglobin', 'hb', 'haemo', 'hemo', 'hemoglobeen'],
    glucose: ['glucose', 'sugar', 'blood sugar', 'fasting glucose', 'fbs', 'rbs'],
    hba1c: ['hba1c', 'a1c', 'glycated', 'glycosylated hemoglobin', 'hb a1c'],
    creatinine: ['creatinine', 'kreatinine', 'creatinin', 'kidney marker', 'creatinin'],
    cholesterol: ['cholesterol', 'colesterol', 'total cholesterol', 'ldl', 'hdl'],
    tsh: ['tsh', 'thyroid', 'thyroid stimulating hormone', 'thyroid test'],
    sgpt: ['sgpt', 'alt', 'liver enzymes', 'alanine transaminase'],
    urea: ['urea', 'blood urea', 'bun'],
    bilirubin: ['bilirubin', 'bilrubin', 'bili'],
  },

  // ---- Revision Triggers ----
  // Words that signal the user wants to cancel/replace previous partial command
  revisionTriggers: [
    'wait', 'no', 'actually', 'sorry', 'wait no', 'nahi', 'nahi nahi',
    'illai', 'illa', 'cancel that', 'forget it', 'start over',
    'rukk', 'ek second', 'hold on',
  ],

  // ---- Confirmation Phrases ----
  confirmations: [
    'yes', 'correct', 'run', 'ok', 'okay', 'go', 'show me', 'do it',
    'ha', 'haan', 'aamam', 'seri',
  ],

  // TTS templates
  tts: {
    documentReady: 'Document ready. Tap the instruction bar to speak.',
    noiseTooLoud: 'Too much background noise. Move closer and speak again.',
    confirmPrompt: (action: string) => `I will ${action}. Tap Run to continue.`,
    foundResults: (count: number) => `Found ${count} matching item${count !== 1 ? 's' : ''}.`,
    noResults: 'No matching lines found in this document.',
    rowUnreadable: (row: number) => `Could not read row ${row} clearly. Retake photo in brighter light.`,
  },
} as const;

export type Locale = typeof locale;
