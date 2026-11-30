// Tamil / Tanglish locale - ta-IN
// Nishan voice command lexicon and UI strings

export const locale = {
  lang: 'ta-IN',
  name: 'Tamil',

  ui: {
    appName: 'Nishan',
    tagline: 'Ungal documents-ai purindhu kollungal.',

    scanPaper: 'Kagitham Scan Seiyungal',
    uploadImage: 'Image Upload Seiyungal',
    tryBloodReport: 'Sample Blood Report Paarkka',
    tryHospitalBill: 'Sample Hospital Bill Paarkka',
    scanDescription: 'Camera-ai printed document-il point seiyungal',
    uploadDescription: 'Gallery-il irundhu image therthedukka',

    tapToSpeak: 'Pesuvatharkku tap seiyungal...',
    holdMic: 'Mic-ai pidiththu pesungal',
    listening: 'Ketkirein...',
    processing: 'Command process aagiradu...',

    checking: 'Paarkkirein:',
    edit: 'Thiruththu',
    run: 'Odi',
    cancel: 'Nillunga',

    overlayOn: 'Overlay On',
    overlayOff: 'Overlay Off',
    zoom1x: '1x',
    zoom14x: '1.4x',
    scanNew: 'Pudhu Scan',

    discussWithDoctor: 'Doctor-idam pesungal.',
    reviewAtBilling: 'Billing counter-il paarkka sollungal.',
    ocrSource: 'OCR text:',
    abovePrintedRange: 'Printed range-ai vida adhikam',
    belowPrintedRange: 'Printed range-ai vida kammi',
    withinRange: 'Normal range-il irukkiradhu',
    duplicateEntry: 'oru murayirkku melaaga vandhadhu',
    aboveThreshold: 'Amount limit-ai vida adhikam',

    findings: 'Kandupidiththavai',
    unreadableRows: 'Padikka mudiyaadha Rows',
    noFindings: 'Paduththu paarkka enna-um illai',
    listen: 'Ketka',
    resetHighlights: 'Highlights Neekkungal',
    shareAnnotated: 'Annotated Image Share Seiyungal',

    documentReady: 'Document thaiyaar. Pesuvatharkku tap seiyungal.',
    noResultsFound: 'Paduththu paarkka enna-um illai',
    retakePhoto: 'Meendum Photo Edukka',
    tryAgain: 'Meendum Muyarchi Seiyungal',
    openSettings: 'Settings Thirakkavum',
    uploadFromGallery: 'Gallery-il Irundhu Upload Seiyungal',
    typeCommand: 'Command Type Seiyungal',
    retry: 'Meendum Try Seiyungal',

    loadingOCR: 'Document-ai padikirein...',
    loadingRows: 'Rows padikirein...',
    loadingValidation: 'Values sari paarkkirein...',
    loadingHighlights: 'Highlights thaiyaaraagiradu...',

    errorBlurry: 'Document theliva padikavillai.',
    errorBlurryHint: 'Photo blur-aaga, irulaaga, alladu sariyaaga ilaama irukkalaam. Nalla vellichaththil meendum edungal.',
    errorNoise: 'Adhigama sattham irukkiradhu. Nerungki vandhu meendum pesungal.',
    errorGarbled: 'Voice command puriyavillai. Meendum muyarchi seiyungal.',
    errorOffline: 'Internet illai. Document save aagiradu. Meendum internet vandhadhan Retry tap seiyungal.',
    errorFileType: 'JPG matrum PNG images mattum support seigiradu.',
    errorFileSize: 'Image miga periadhu. 20 MB-il kiraiyana image payan paduthungal.',
    errorPermissionCamera: 'Documents scan seiya camera access thevai.',
    errorPermissionMic: 'Command ketka mic access thevai.',
    errorPermissionGallery: 'Images load seiya gallery access thevai.',

    privacyTitle: 'Data matrum Privacy',
    privacyEphemeral: 'Ungal document image app thiranda nilaiyil mattum process aagiradu, engal servers-il eppodhumae save aagaadhu.',
    privacyVoice: 'Ungal kulal device-ilae text-aaga maarrukiradhu, document content-il irundhu thanimaiyaaga vaikkapadukiradhu.',
    privacyNoBackground: 'App moodi viddaal ellaa data-vum azhikkapadum. Ennuvumae nirkkaadhu.',
    privacyShare: 'Share Annotated Image feature ungal device-il mattum file urudhuvaakkiradhu - ennuvumae upload aagaadhu.',
  },

  intents: {
    range_check: [
      'range-ku veliya irukka values kaatu',
      'abnormal values highlight sei',
      'normal illaadhavai kaatu',
      'range vittu vittavai mark sei',
      'adhi aana matrum kammi aana values kaatu',
      'abnormal results',
      'reference range vittu vittavai',
      'normal range-ku veliye iruppavai',
    ],
    amount_filter: [
      'rupaay-ku meela irukka charges kaatu',
      'ku meela irukka amount mark sei',
      'ku meela irukka charges highlight sei',
      'ku meela irukka entries',
    ],
    repeated_entry: [
      'duplicate charges',
      'oru maadiri entries',
      'repeated entries kaatu',
      'maarumudikkum entries',
      'oru murayirkku meelaa vandha entries',
      'duplicate paaru',
    ],
    semantic_search: [
      'kaatu',
      'enga irukku',
      'mark sei',
      'highlight sei',
      'show sei',
      'thedi paar',
    ],
  },

  medicalTerms: {
    hemoglobin: ['hemoglobin', 'haemoglobin', 'hb', 'rathaththin kami', 'blood count'],
    glucose: ['glucose', 'sugar', 'blood sugar', 'inippu', 'madhumegam', 'fasting sugar'],
    hba1c: ['hba1c', 'a1c', 'moondru maadha sugar', 'glycated hemoglobin'],
    creatinine: ['creatinine', 'kidney test', 'siruneeraga test'],
    cholesterol: ['cholesterol', 'fat in blood', 'lipid'],
    tsh: ['tsh', 'thyroid', 'thyroid test'],
    sgpt: ['sgpt', 'alt', 'liver test', 'liver enzymes'],
    urea: ['urea', 'blood urea'],
    bilirubin: ['bilirubin', 'manjal kamalai test', 'jaundice test'],
  },

  revisionTriggers: [
    'illa', 'illai', 'actually', 'sorry', 'wait', 'oru nimisham',
    'cancel', 'vittu vidu', 'thappu', 'nillungal', 'meendum',
    'hold on', 'ek second',
  ],

  confirmations: [
    'aamam', 'seri', 'run sei', 'ok', 'yes', 'kaatu', 'ha',
    'correct', 'do it', 'go', 'run', 'mudikku',
  ],

  tts: {
    documentReady: 'Document thaiyaar. Pesuvatharkku tap seiyungal.',
    noiseTooLoud: 'Adhigama sattham irukkiradhu. Nerungki vandhu meendum pesungal.',
    confirmPrompt: (action: string) => `Naan ${action} seiven. Thodarnthu Odi tap seiyungal.`,
    foundResults: (count: number) => `${count} matching item kandupidikkapaṭṭadhu.`,
    noResults: 'Idha document-il paduththu paarkka ennuvumae illai.',
    rowUnreadable: (row: number) => `Row ${row} theliva padikavillai. Nalla vellichaththil meendum photo edungal.`,
  },
} as const;

export type Locale = typeof locale;
