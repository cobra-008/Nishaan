// Hindi / Hinglish locale - hi-IN
// Nishan voice command lexicon and UI strings

export const locale = {
  lang: 'hi-IN',
  name: 'Hindi',

  ui: {
    appName: 'Nishan',
    tagline: 'Apne documents ko samjhein.',

    scanPaper: 'Kagaz Scan Karein',
    uploadImage: 'Image Upload Karein',
    tryBloodReport: 'Sample Blood Report Dekhein',
    tryHospitalBill: 'Sample Hospital Bill Dekhein',
    scanDescription: 'Camera ko printed document par point karein',
    uploadDescription: 'Gallery se image chunein',

    tapToSpeak: 'Bolne ke liye tap karein...',
    holdMic: 'Mic dabakar bolein',
    listening: 'Sun raha hoon...',
    processing: 'Command process ho rahi hai...',

    checking: 'Check ho raha hai:',
    edit: 'Edit',
    run: 'Chalao',
    cancel: 'Ruko',

    overlayOn: 'Overlay On',
    overlayOff: 'Overlay Off',
    zoom1x: '1x',
    zoom14x: '1.4x',
    scanNew: 'Naya Scan',

    discussWithDoctor: 'Doctor se baat karein.',
    reviewAtBilling: 'Billing counter par check karein.',
    ocrSource: 'OCR text:',
    abovePrintedRange: 'Printed range se zyada',
    belowPrintedRange: 'Printed range se kam',
    withinRange: 'Normal range mein hai',
    duplicateEntry: 'ek se zyada baar aaya hai',
    aboveThreshold: 'Amount limit se zyada',

    findings: 'Findings',
    unreadableRows: 'Jo padha nahi ja saka',
    noFindings: 'Koi matching line nahi mili',
    listen: 'Suno',
    resetHighlights: 'Highlights Hatao',
    shareAnnotated: 'Annotated Image Share Karein',

    documentReady: 'Document taiyar hai. Bolne ke liye tap karein.',
    noResultsFound: 'Koi matching line nahi mili',
    retakePhoto: 'Dobara Photo Lein',
    tryAgain: 'Phir Koshish Karein',
    openSettings: 'Settings Kholein',
    uploadFromGallery: 'Gallery se Upload Karein',
    typeCommand: 'Command Type Karein',
    retry: 'Dobara Try Karein',

    loadingOCR: 'Document padh raha hoon...',
    loadingRows: 'Rows padh raha hoon...',
    loadingValidation: 'Values verify ho rahi hain...',
    loadingHighlights: 'Highlights taiyar ho rahi hain...',

    errorBlurry: 'Document clearly nahi padha ja saka.',
    errorBlurryHint: 'Photo blur, andheri, ya tilti ho sakti hai. Acchi roshni mein dobara lein.',
    errorNoise: 'Bahut zyada awaaz hai. Paas aake phir bolein.',
    errorGarbled: 'Voice command samajh nahi aaya. Phir koshish karein.',
    errorOffline: 'Internet nahi hai. Document save hai. Jab internet aaye, Retry tap karein.',
    errorFileType: 'Sirf JPG aur PNG images supported hain.',
    errorFileSize: 'Image bahut badi hai. 20 MB se chhoti image use karein.',
    errorPermissionCamera: 'Documents scan karne ke liye camera access chahiye.',
    errorPermissionMic: 'Command sunne ke liye mic access chahiye.',
    errorPermissionGallery: 'Images load karne ke liye gallery access chahiye.',

    privacyTitle: 'Data aur Privacy',
    privacyEphemeral: 'Aapka document image sirf app khule rehne tak process hota hai, kabhi hamare servers par save nahi hota.',
    privacyVoice: 'Aapki awaaz device par hi text mein badalti hai, aur document content se alag rakhi jaati hai.',
    privacyNoBackground: 'App band karte hi sab data clear ho jaata hai. Kuch bhi retain nahi hota.',
    privacyShare: 'Share Annotated Image feature sirf aapke device par file banata hai - kuch bhi upload nahi hota.',
  },

  intents: {
    range_check: [
      'range se bahar dikhao',
      'abnormal values highlight karo',
      'jo normal nahi hai wo dikhao',
      'range ke bahar jo hai mark karo',
      'high aur low values dikhao',
      'abnormal results',
      'normal se alag values',
      'kaunsa value range mein nahi hai',
      'reference range ke bahar',
    ],
    amount_filter: [
      'se zyada charges dikhao',
      'se zyada amount mark karo',
      'se bade charges highlight karo',
      'se zyada waale entries',
      'se upar waale bills',
    ],
    repeated_entry: [
      'duplicate charges',
      'ek jaise entries',
      'repeated entries',
      'jo baar baar aaya',
      'duplicate dhundho',
      'dobara aane waale entries',
    ],
    semantic_search: [
      'dikhao',
      'dhundho',
      'kahan hai',
      'mark karo',
      'highlight karo',
      'show karo',
    ],
  },

  medicalTerms: {
    hemoglobin: ['hemoglobin', 'haemoglobin', 'hb', 'khoon ki kami', 'blood count'],
    glucose: ['glucose', 'sugar', 'blood sugar', 'cheeni', 'madhumeh', 'fasting sugar'],
    hba1c: ['hba1c', 'a1c', 'teen mahine ka sugar', 'glycated hemoglobin'],
    creatinine: ['creatinine', 'kidney test', 'gurda test'],
    cholesterol: ['cholesterol', 'fat in blood', 'lipid'],
    tsh: ['tsh', 'thyroid', 'thyroid ka test'],
    sgpt: ['sgpt', 'alt', 'liver test', 'liver enzymes'],
    urea: ['urea', 'blood urea'],
    bilirubin: ['bilirubin', 'jaundice test', 'peeliya'],
  },

  revisionTriggers: [
    'ruko', 'nahi', 'actually', 'sorry', 'nahi nahi', 'ek second',
    'rukk', 'woh nahi', 'cancel', 'bhool jao', 'dobara',
    'wait', 'hold on', 'ek minute',
  ],

  confirmations: [
    'ha', 'haan', 'theek hai', 'chalao', 'ok', 'yes', 'dikhao',
    'sahi hai', 'kar do', 'go', 'run',
  ],

  tts: {
    documentReady: 'Document taiyar hai. Bolne ke liye tap karein.',
    noiseTooLoud: 'Bahut zyada awaaz hai. Paas aake phir bolein.',
    confirmPrompt: (action: string) => `Main ${action} karunga. Chalao tap karein.`,
    foundResults: (count: number) => `${count} matching item${count !== 1 ? '' : ''} mila.`,
    noResults: 'Is document mein koi matching line nahi mili.',
    rowUnreadable: (row: number) => `Row ${row} clearly nahi padha ja saka. Acchi roshni mein dobara photo lein.`,
  },
} as const;

export type Locale = typeof locale;
