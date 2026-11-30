// Nishan Localization System
// Scalable central dictionary with typed t() translation function
// Supports en-IN, hi-IN, ta-IN; architecture ready for te-IN etc.

import { useAppStore, AppLang } from '../store/appStore';

// ---- Full locale dictionary ----

const strings = {
  // ---- App brand ----
  appName: {
    'en-IN': 'nishan.',
    'hi-IN': 'nishan.',
    'ta-IN': 'nishan.',
  },
  taglinePrimary: {
    'en-IN': 'Make paper speak.',
    'hi-IN': 'Kaagaz ko bolta banao.',
    'ta-IN': 'Kaagithathai pesavaiungal.',
  },
  taglineSecondary: {
    'en-IN': 'Speak naturally. See what matters.',
    'hi-IN': 'Swabhavik bolein. Zaroori cheez dekhein.',
    'ta-IN': 'இயல்பாகப் பேசுங்கள். முக்கியமானவற்றைப் பாருங்கள்.',
  },

  // ---- Navigation tabs ----
  tabScan: {
    'en-IN': 'Scan',
    'hi-IN': 'Scan',
    'ta-IN': 'Scan',
  },
  tabSamples: {
    'en-IN': 'Samples',
    'hi-IN': 'Samples',
    'ta-IN': 'Samples',
  },
  tabActivity: {
    'en-IN': 'Activity',
    'hi-IN': 'Activity',
    'ta-IN': 'Activity',
  },
  tabSettings: {
    'en-IN': 'Settings',
    'hi-IN': 'Settings',
    'ta-IN': 'Settings',
  },

  // ---- Onboarding ----
  onboardingSkip: {
    'en-IN': 'Skip',
    'hi-IN': 'Skip',
    'ta-IN': 'தவிர்',
  },
  onboardingNext: {
    'en-IN': 'Next',
    'hi-IN': 'Aage',
    'ta-IN': 'அடுத்து',
  },
  onboardingBack: {
    'en-IN': 'Back',
    'hi-IN': 'Wapas',
    'ta-IN': 'பின்',
  },
  onboardingGetStarted: {
    'en-IN': 'Get Started',
    'hi-IN': 'Shuru Karein',
    'ta-IN': 'தொடங்கு',
  },
  onboarding1Title: {
    'en-IN': 'Point at a document',
    'hi-IN': 'Document par point karein',
    'ta-IN': 'ஆவணத்தை நோக்கிப் பிடி',
  },
  onboarding1Body: {
    'en-IN': 'Hold your phone steady over a printed paper — blood report, hospital bill, or official notice.',
    'hi-IN': 'Phone ko printed kagaz ke upar steady rakkhein — blood report, hospital bill ya official notice.',
    'ta-IN': 'அச்சிடப்பட்ட காகிதத்தின் மேல் உங்கள் போனை நிலையாகப் பிடிங்கள் — blood report, hospital bill or official notice.',
  },
  onboarding2Title: {
    'en-IN': 'Speak naturally',
    'hi-IN': 'Swabhavik bolein',
    'ta-IN': 'இயல்பாகப் பேசுங்கள்',
  },
  onboarding2Body: {
    'en-IN': 'Use Wispr Flow to dictate in English, Tamil, Hindi or any mix. Say: "Hemoglobin value mattum highlight pannu."',
    'hi-IN': 'Wispr Flow se English, Tamil, Hindi ya mix mein bolein. Kahein: "Sirf hemoglobin value dikhao."',
    'ta-IN': 'Wispr Flow-ஐப் பயன்படுத்தி English, Tamil, Hindi கலந்து பேசுங்கள். சொல்லுங்கள்: "ஹீமோகுளோபின் மதிப்பை மட்டும் காட்டு."',
  },
  onboarding3Title: {
    'en-IN': 'See what matters',
    'hi-IN': 'Zaroori cheez dekhein',
    'ta-IN': 'முக்கியமானதை பாருங்கள்',
  },
  onboarding3Body: {
    'en-IN': 'Nishan highlights exactly the rows you asked for — based on verified printed values, not invented answers.',
    'hi-IN': 'Nishan sirf unhi rows ko highlight karta hai jo aapne maanga — printed verified values ke aadhar par, koi invented answer nahi.',
    'ta-IN': 'Nishan நீங்கள் கேட்ட வரிசைகளை மட்டும் highlight செய்யும் — printed values ஆதாரமாக, கற்பனை பதில்கள் அல்ல.',
  },

  // ---- Language selection ----
  languagePageTitle: {
    'en-IN': 'Your language. Your way.',
    'hi-IN': 'Aapki bhasha. Aapka tarika.',
    'ta-IN': 'உங்கள் மொழி. உங்கள் வழி.',
  },
  languageAppLabel: {
    'en-IN': 'App & interface language',
    'hi-IN': 'App ki bhasha',
    'ta-IN': 'App மொழி',
  },
  languageVoiceLabel: {
    'en-IN': 'Voice instruction language',
    'hi-IN': 'Voice command ki bhasha',
    'ta-IN': 'குரல் அறிவுறுத்தல் மொழி',
  },
  languageTtsLabel: {
    'en-IN': 'Spoken feedback language',
    'hi-IN': 'Spoken feedback ki bhasha',
    'ta-IN': 'பேச்சு feedback மொழி',
  },

  // ---- Camera / scanning states ----
  cameraPointAtDoc: {
    'en-IN': 'Point camera at a document',
    'hi-IN': 'Camera ko document par point karein',
    'ta-IN': 'Camera-ஐ ஆவணத்தை நோக்கி பிடிங்கள்',
  },
  cameraReady: {
    'en-IN': 'Ready — speak or type your instruction',
    'hi-IN': 'Taiyar — command bolein ya type karein',
    'ta-IN': 'தயார் — உங்கள் அறிவுறுத்தலைப் பேசுங்கள் அல்லது தட்டச்சு செய்யுங்கள்',
  },
  cameraReading: {
    'en-IN': 'Reading your document...',
    'hi-IN': 'Document padh raha hoon...',
    'ta-IN': 'ஆவணத்தை படிக்கிறேன்...',
  },
  cameraUnderstanding: {
    'en-IN': 'Understanding your instruction...',
    'hi-IN': 'Aapka command samajh raha hoon...',
    'ta-IN': 'உங்கள் அறிவுறுத்தலை புரிந்துகொள்கிறேன்...',
  },
  cameraFindingEvidence: {
    'en-IN': 'Finding evidence...',
    'hi-IN': 'Evidence dhundh raha hoon...',
    'ta-IN': 'சான்றுகள் தேடுகிறேன்...',
  },
  cameraHighlighted: {
    'en-IN': 'items highlighted',
    'hi-IN': 'items highlight kiye',
    'ta-IN': 'வரிசைகள் highlight செய்யப்பட்டன',
  },
  cameraHoldSteady: {
    'en-IN': 'Hold steady — aligning...',
    'hi-IN': 'Steady rakhein — align ho raha hai...',
    'ta-IN': 'நிலையாகப் பிடிங்கள் — align ஆகிறது...',
  },
  cameraAlignmentLost: {
    'en-IN': 'Alignment lost — highlights hidden',
    'hi-IN': 'Alignment kho gaya — highlights chupa diye',
    'ta-IN': 'Alignment தொலைந்தது — highlights மறைக்கப்பட்டன',
  },
  cameraFreeze: {
    'en-IN': 'Freeze',
    'hi-IN': 'Freeze',
    'ta-IN': 'Freeze',
  },
  cameraLive: {
    'en-IN': 'Live',
    'hi-IN': 'Live',
    'ta-IN': 'Live',
  },
  cameraUpload: {
    'en-IN': 'Upload',
    'hi-IN': 'Upload',
    'ta-IN': 'Upload',
  },
  cameraSamples: {
    'en-IN': 'Samples',
    'hi-IN': 'Samples',
    'ta-IN': 'Samples',
  },

  // ---- Composer ----
  composerLabel: {
    'en-IN': 'YOUR INSTRUCTION',
    'hi-IN': 'AAPKA COMMAND',
    'ta-IN': 'உங்கள் அறிவுறுத்தல்',
  },
  composerPlaceholder: {
    'en-IN': 'Speak or type your instruction...',
    'hi-IN': 'Command bolein ya type karein...',
    'ta-IN': 'உங்கள் அறிவுறுத்தலைப் பேசுங்கள் அல்லது தட்டச்சு செய்யுங்கள்...',
  },
  composerUnderstood: {
    'en-IN': 'UNDERSTOOD',
    'hi-IN': 'SAMJHA',
    'ta-IN': 'புரிந்தது',
  },
  composerResult: {
    'en-IN': 'RESULT',
    'hi-IN': 'RESULT',
    'ta-IN': 'முடிவு',
  },
  composerRun: {
    'en-IN': 'Run',
    'hi-IN': 'Chalao',
    'ta-IN': 'இயக்கு',
  },
  composerClear: {
    'en-IN': 'Clear',
    'hi-IN': 'Clear',
    'ta-IN': 'அழி',
  },
  composerCancel: {
    'en-IN': 'Cancel',
    'hi-IN': 'Cancel',
    'ta-IN': 'ரத்து',
  },

  // ---- Waveform button ----
  dictateWithFlow: {
    'en-IN': 'Dictate with Flow',
    'hi-IN': 'Flow se bolein',
    'ta-IN': 'Flow-ல் பேசுங்கள்',
  },

  // ---- Samples screen ----
  samplesTitle: {
    'en-IN': 'Try Nishan.',
    'hi-IN': 'Nishan try karein.',
    'ta-IN': 'Nishan-ஐ முயற்சி செய்யுங்கள்.',
  },
  samplesSubtitle: {
    'en-IN': 'Explore what your documents can tell you.',
    'hi-IN': 'Dekhein aapke documents kya bata sakte hain.',
    'ta-IN': 'உங்கள் ஆவணங்கள் என்ன சொல்ல முடியும் என்று ஆராயுங்கள்.',
  },
  samplesTry: {
    'en-IN': 'Try Sample',
    'hi-IN': 'Sample try karein',
    'ta-IN': 'Sample முயற்சி செய்யுங்கள்',
  },
  samplesFictionalLabel: {
    'en-IN': 'FICTIONAL SAMPLE — Not real data',
    'hi-IN': 'FICTIONAL SAMPLE — Real data nahi',
    'ta-IN': 'FICTIONAL SAMPLE — உண்மையான தரவு அல்ல',
  },

  // ---- Activity screen ----
  activityTitle: {
    'en-IN': 'Activity',
    'hi-IN': 'Activity',
    'ta-IN': 'செயல்பாடு',
  },
  activityEmpty: {
    'en-IN': 'No saved documents yet.',
    'hi-IN': 'Koi saved documents nahi hain.',
    'ta-IN': 'இதுவரை சேமிக்கப்பட்ட ஆவணங்கள் இல்லை.',
  },
  activityStartScanning: {
    'en-IN': 'Start Scanning',
    'hi-IN': 'Scanning shuru karein',
    'ta-IN': 'Scanning தொடங்கு',
  },
  activityPrivacyNote: {
    'en-IN': 'Nishan does not automatically save real documents. Items appear only when you explicitly save.',
    'hi-IN': 'Nishan automatically real documents save nahi karta. Items tab hi dikhenge jab aap explicitly save karein.',
    'ta-IN': 'Nishan தானாக உண்மையான ஆவணங்களை சேமிக்காது. நீங்கள் explicit ஆக சேமித்தாலே items தெரியும்.',
  },

  // ---- Settings ----
  settingsTitle: {
    'en-IN': 'Settings',
    'hi-IN': 'Settings',
    'ta-IN': 'அமைப்புகள்',
  },
  settingsPreferences: {
    'en-IN': 'Preferences',
    'hi-IN': 'Preferences',
    'ta-IN': 'விருப்பங்கள்',
  },
  settingsVoice: {
    'en-IN': 'Voice Input',
    'hi-IN': 'Voice Input',
    'ta-IN': 'குரல் உள்ளீடு',
  },
  settingsDocumentProcessing: {
    'en-IN': 'Document Processing',
    'hi-IN': 'Document Processing',
    'ta-IN': 'ஆவண செயல்முறை',
  },
  settingsPrivacy: {
    'en-IN': 'Privacy & Data',
    'hi-IN': 'Privacy & Data',
    'ta-IN': 'தனியுரிமை & தரவு',
  },
  settingsAbout: {
    'en-IN': 'About',
    'hi-IN': 'About',
    'ta-IN': 'பற்றி',
  },
  settingsHapticFeedback: {
    'en-IN': 'Haptic Feedback',
    'hi-IN': 'Haptic Feedback',
    'ta-IN': 'Haptic Feedback',
  },
  settingsWisprSetup: {
    'en-IN': 'Wispr Flow Setup',
    'hi-IN': 'Wispr Flow Setup',
    'ta-IN': 'Wispr Flow அமைப்பு',
  },
  settingsClearCache: {
    'en-IN': 'Clear Cached Data',
    'hi-IN': 'Cached Data clear karein',
    'ta-IN': 'Cache data அழி',
  },
  settingsDeleteAll: {
    'en-IN': 'Delete All Local Data',
    'hi-IN': 'Sabha local data delete karein',
    'ta-IN': 'அனைத்து local data-வையும் அழி',
  },
  settingsReopenOnboarding: {
    'en-IN': 'Reopen Onboarding',
    'hi-IN': 'Onboarding dobara dekhein',
    'ta-IN': 'Onboarding மீண்டும் பார்',
  },

  // ---- Inspection / findings ----
  inspectionClose: {
    'en-IN': 'Close',
    'hi-IN': 'Band Karein',
    'ta-IN': 'மூடு',
  },
  inspectionListen: {
    'en-IN': 'Listen',
    'hi-IN': 'Sunein',
    'ta-IN': 'கேளுங்கள்',
  },
  inspectionClearHighlight: {
    'en-IN': 'Clear this highlight',
    'hi-IN': 'Yeh highlight hatao',
    'ta-IN': 'இந்த highlight அழி',
  },
  inspectionViewInDoc: {
    'en-IN': 'View in document',
    'hi-IN': 'Document mein dekhein',
    'ta-IN': 'ஆவணத்தில் பார்',
  },
  inspectionPrintedRange: {
    'en-IN': 'Printed reference range',
    'hi-IN': 'Printed reference range',
    'ta-IN': 'Printed reference range',
  },
  inspectionSafetyNote: {
    'en-IN': 'Nishan highlights printed values only. Consult your doctor for medical advice.',
    'hi-IN': 'Nishan sirf printed values highlight karta hai. Medical advice ke liye doctor se milein.',
    'ta-IN': 'Nishan printed values மட்டும் highlight செய்யும். Medical advice-க்கு doctor-ஐ சந்தியுங்கள்.',
  },

  // ---- Medical refusal ----
  medicalRefusal: {
    'en-IN': 'Nishan only highlights printed document values and cannot recommend medicines or treatment. Please consult your doctor.',
    'hi-IN': 'Nishan sirf printed document values highlight karta hai aur dawa ya ilaaj recommend nahi kar sakta. Kripya apne doctor se milein.',
    'ta-IN': 'Nishan printed document values மட்டும் highlight செய்கிறது, மருந்து அல்லது சிகிச்சை பரிந்துரைக்க முடியாது. உங்கள் மருத்துவரை சந்தியுங்கள்.',
  },

  // ---- Error states ----
  errorBlurry: {
    'en-IN': 'Could not read the document clearly.',
    'hi-IN': 'Document clearly nahi padha ja saka.',
    'ta-IN': 'ஆவணத்தை தெளிவாக படிக்க முடியவில்லை.',
  },
  errorBlurryHint: {
    'en-IN': 'The photo may be blurry, too dark, or rotated. Please retake in good light.',
    'hi-IN': 'Photo blur, bahut dark ya rotated ho sakta hai. Achhi roshni mein dobara lein.',
    'ta-IN': 'Photo blur, மிகவும் இருண்டது அல்லது சுழற்றப்பட்டிருக்கலாம். நல்ல வெளிச்சத்தில் மீண்டும் எடுங்கள்.',
  },
  errorOffline: {
    'en-IN': 'No internet connection. OCR unavailable — try a sample.',
    'hi-IN': 'Internet connection nahi. OCR available nahi — sample try karein.',
    'ta-IN': 'Internet connection இல்லை. OCR கிடைக்கவில்லை — sample முயற்சி செய்யுங்கள்.',
  },
  errorModelNotFound: {
    'en-IN': 'AI model not available. Please check your API key.',
    'hi-IN': 'AI model available nahi. API key check karein.',
    'ta-IN': 'AI model கிடைக்கவில்லை. உங்கள் API key சரிபார்க்கவும்.',
  },
  errorQuota: {
    'en-IN': 'API quota exceeded. Please wait and try again.',
    'hi-IN': 'API quota khatam ho gaya. Thodi der baad try karein.',
    'ta-IN': 'API quota தீர்ந்துவிட்டது. சிறிது நேரம் காத்து மீண்டும் முயற்சி செய்யுங்கள்.',
  },
  errorNoDocument: {
    'en-IN': 'No document loaded. Scan or upload a document first.',
    'hi-IN': 'Koi document load nahi hua. Pehle scan ya upload karein.',
    'ta-IN': 'ஆவணம் load ஆகவில்லை. முதலில் scan அல்லது upload செய்யுங்கள்.',
  },
  errorPermissionCamera: {
    'en-IN': 'Camera access is required to scan documents.',
    'hi-IN': 'Documents scan karne ke liye camera access zaroori hai.',
    'ta-IN': 'ஆவணங்களை scan செய்ய camera அணுகல் தேவை.',
  },
  errorPermissionMic: {
    'en-IN': 'Microphone access is required to record audio.',
    'hi-IN': 'Audio record karne ke liye microphone access zaroori hai.',
    'ta-IN': 'Audio பதிவு செய்ய microphone அணுகல் தேவை.',
  },

  // ---- Wispr setup ----
  wisprSetupTitle: {
    'en-IN': 'Connect Wispr Flow',
    'hi-IN': 'Wispr Flow connect karein',
    'ta-IN': 'Wispr Flow இணைக்கவும்',
  },
  wisprSetupBody: {
    'en-IN': 'Wispr Flow is a voice input tool that lets you dictate naturally in any language. Nishan receives your dictated text through the standard keyboard interface.',
    'hi-IN': 'Wispr Flow ek voice input tool hai jo aapko kisi bhi bhasha mein naturally bolne deta hai. Nishan aapka dictated text standard keyboard interface se receive karta hai.',
    'ta-IN': 'Wispr Flow என்பது எந்த மொழியிலும் இயல்பாக பேச அனுமதிக்கும் voice input tool. Nishan உங்கள் dictated text-ஐ standard keyboard interface மூலம் பெறுகிறது.',
  },
  wisprModeALabel: {
    'en-IN': 'Mode A: External Wispr (Active)',
    'hi-IN': 'Mode A: External Wispr (Active)',
    'ta-IN': 'Mode A: External Wispr (செயலில்)',
  },
  wisprModeBLabel: {
    'en-IN': 'Mode B: Direct Streaming (Not configured)',
    'hi-IN': 'Mode B: Direct Streaming (Configure nahi hua)',
    'ta-IN': 'Mode B: Direct Streaming (கட்டமைக்கப்படவில்லை)',
  },
  wisprTestPlaceholder: {
    'en-IN': 'Try dictating: Highlight only the hemoglobin value.',
    'hi-IN': 'Ise bolo: Sirf hemoglobin ki value highlight karo.',
    'ta-IN': 'இதை பேசுங்கள்: Hemoglobin value mattum highlight pannu.',
  },

  // ---- Viewer ----
  viewerSourceLive: {
    'en-IN': 'Live',
    'hi-IN': 'Live',
    'ta-IN': 'Live',
  },
  viewerSourceUploaded: {
    'en-IN': 'Uploaded',
    'hi-IN': 'Uploaded',
    'ta-IN': 'Uploaded',
  },
  viewerSourceSample: {
    'en-IN': 'Sample',
    'hi-IN': 'Sample',
    'ta-IN': 'Sample',
  },
  viewerResetView: {
    'en-IN': 'Reset View',
    'hi-IN': 'View reset karein',
    'ta-IN': 'View மீட்டமை',
  },

  // ---- Summary sheet ----
  summaryItemsHighlighted: {
    'en-IN': 'items highlighted',
    'hi-IN': 'items highlight kiye',
    'ta-IN': 'வரிசைகள் highlight',
  },
  summaryNoFindings: {
    'en-IN': 'No matching lines found',
    'hi-IN': 'Koi matching lines nahi mili',
    'ta-IN': 'பொருந்தும் வரிகள் எதுவும் இல்லை',
  },
  summaryClearAll: {
    'en-IN': 'Clear all',
    'hi-IN': 'Sab clear karein',
    'ta-IN': 'அனைத்தும் அழி',
  },
  summaryEditInstruction: {
    'en-IN': 'Edit instruction',
    'hi-IN': 'Command edit karein',
    'ta-IN': 'அறிவுறுத்தல் திருத்து',
  },

  // ---- Help ----
  helpTitle: {
    'en-IN': 'How Nishan Works',
    'hi-IN': 'Nishan kaise kaam karta hai',
    'ta-IN': 'Nishan எப்படி வேலை செய்கிறது',
  },

  // ---- Privacy ----
  privacyTitle: {
    'en-IN': 'Privacy & Data',
    'hi-IN': 'Privacy & Data',
    'ta-IN': 'தனியுரிமை & தரவு',
  },

  // ---- Missing key banner ----
  missingKeyBanner: {
    'en-IN': 'Add EXPO_PUBLIC_GEMINI_API_KEY in .env for live OCR, or tap Samples to test.',
    'hi-IN': 'Live OCR ke liye .env mein EXPO_PUBLIC_GEMINI_API_KEY add karein, ya Samples tap karein.',
    'ta-IN': 'Live OCR-க்கு .env-ல் EXPO_PUBLIC_GEMINI_API_KEY சேர்க்கவும், அல்லது Samples tap செய்யவும்.',
  },

  // ---- Loading stages ----
  loadingOCR: {
    'en-IN': 'Reading your document...',
    'hi-IN': 'Document padh raha hoon...',
    'ta-IN': 'ஆவணத்தை படிக்கிறேன்...',
  },
  loadingRows: {
    'en-IN': 'Reading table rows...',
    'hi-IN': 'Rows padh raha hoon...',
    'ta-IN': 'வரிகளை படிக்கிறேன்...',
  },
  loadingValidation: {
    'en-IN': 'Verifying values...',
    'hi-IN': 'Values verify kar raha hoon...',
    'ta-IN': 'மதிப்புகளை சரிபார்க்கிறேன்...',
  },
  loadingHighlights: {
    'en-IN': 'Preparing highlights...',
    'hi-IN': 'Highlights taiyar kar raha hoon...',
    'ta-IN': 'Highlights தயார் செய்கிறேன்...',
  },

  // ---- Direction indicators ----
  directionHigh: {
    'en-IN': 'Above range',
    'hi-IN': 'Range se upar',
    'ta-IN': 'Range-ஐ விட அதிகம்',
  },
  directionLow: {
    'en-IN': 'Below range',
    'hi-IN': 'Range se kam',
    'ta-IN': 'Range-ஐ விட குறைவு',
  },
  directionNormal: {
    'en-IN': 'Within range',
    'hi-IN': 'Range ke andar',
    'ta-IN': 'Range-க்குள்',
  },

  // ---- General UI ----
  edit: {
    'en-IN': 'Edit',
    'hi-IN': 'Edit',
    'ta-IN': 'திருத்து',
  },
  retry: {
    'en-IN': 'Retry',
    'hi-IN': 'Dobara try karein',
    'ta-IN': 'மீண்டும் முயற்சி',
  },
  back: {
    'en-IN': 'Back',
    'hi-IN': 'Wapas',
    'ta-IN': 'பின்',
  },
  done: {
    'en-IN': 'Done',
    'hi-IN': 'Ho Gaya',
    'ta-IN': 'முடிந்தது',
  },
  save: {
    'en-IN': 'Save',
    'hi-IN': 'Save',
    'ta-IN': 'சேமி',
  },
  openSettings: {
    'en-IN': 'Open Settings',
    'hi-IN': 'Settings kholein',
    'ta-IN': 'Settings திற',
  },
} as const;

type StringKey = keyof typeof strings;

// ---- Translation function ----

export function t(key: StringKey, lang: AppLang): string {
  const entry = strings[key] as Record<string, string>;
  return entry[lang] ?? entry['en-IN'] ?? key;
}

// ---- useLocale hook ----

export function useLocale() {
  const lang = useAppStore((s) => s.lang);
  return {
    lang,
    t: (key: StringKey) => t(key, lang),
  };
}

// ---- getLocale function (for use outside hooks) ----
// Returns backward-compatible locale object with .ui namespace for existing code

const uiStrings = {
  'en-IN': {
    appName: 'nishan.',
    tagline: 'Make paper speak.',
    tapToSpeak: 'Tap to speak...',
    holdMic: 'Hold mic to speak',
    listening: 'Listening...',
    processing: 'Processing your command...',
    checking: 'Checking:',
    edit: 'Edit',
    run: 'Run',
    cancel: 'Cancel',
    overlayOn: 'Overlay On',
    overlayOff: 'Overlay Off',
    scanNew: 'Scan New',
    discussWithDoctor: 'Discuss with your doctor.',
    reviewAtBilling: 'Review at billing desk.',
    ocrSource: 'OCR source:',
    abovePrintedRange: 'Above printed range',
    belowPrintedRange: 'Below printed range',
    withinRange: 'Within normal range',
    duplicateEntry: 'appears more than once',
    findings: 'Findings',
    noFindings: 'No matching lines found',
    listen: 'Listen',
    resetHighlights: 'Reset Highlights',
    documentReady: 'Document ready. Tap the instruction bar to speak.',
    noResultsFound: 'No matching lines found',
    retakePhoto: 'Retake Photo',
    tryAgain: 'Try Again',
    openSettings: 'Open Settings',
    uploadFromGallery: 'Upload from Gallery',
    typeCommand: 'Type Command',
    retry: 'Retry',
    loadingOCR: 'Reading your document...',
    loadingRows: 'Reading table rows...',
    loadingValidation: 'Verifying values...',
    loadingHighlights: 'Preparing highlights...',
    errorBlurry: 'Could not read the document clearly.',
    errorBlurryHint: 'The photo may be blurry, too dark, or rotated.',
    errorNoise: 'Too much background noise.',
    errorGarbled: 'Could not understand the voice command.',
    errorOffline: 'No internet connection.',
    errorFileType: 'Only JPG and PNG images are supported.',
    errorFileSize: 'Image is too large.',
    errorPermissionCamera: 'Camera access is needed.',
    errorPermissionMic: 'Microphone access is needed.',
    errorPermissionGallery: 'Gallery access is needed.',
    privacyTitle: 'Data and Privacy',
  },
  'hi-IN': {
    appName: 'nishan.',
    tagline: 'Kaagaz ko bolta banao.',
    tapToSpeak: 'Bolne ke liye tap karein...',
    holdMic: 'Mic dabaye rakhein',
    listening: 'Sun raha hoon...',
    processing: 'Command process ho rahi hai...',
    checking: 'Jaanch raha hoon:',
    edit: 'Edit',
    run: 'Chalao',
    cancel: 'Cancel',
    overlayOn: 'Overlay On',
    overlayOff: 'Overlay Off',
    scanNew: 'Naya Scan',
    discussWithDoctor: 'Doctor se baat karein.',
    reviewAtBilling: 'Billing desk par check karein.',
    ocrSource: 'OCR source:',
    abovePrintedRange: 'Range se upar',
    belowPrintedRange: 'Range se kam',
    withinRange: 'Normal range mein',
    duplicateEntry: 'ek se zyada baar aaya',
    findings: 'Findings',
    noFindings: 'Koi matching lines nahi mili',
    listen: 'Sunein',
    resetHighlights: 'Highlights reset karein',
    documentReady: 'Document taiyar. Command bolein.',
    noResultsFound: 'Koi matching lines nahi mili',
    retakePhoto: 'Photo dobara lein',
    tryAgain: 'Dobara try karein',
    openSettings: 'Settings kholein',
    uploadFromGallery: 'Gallery se upload karein',
    typeCommand: 'Command type karein',
    retry: 'Dobara try karein',
    loadingOCR: 'Document padh raha hoon...',
    loadingRows: 'Rows padh raha hoon...',
    loadingValidation: 'Values verify kar raha hoon...',
    loadingHighlights: 'Highlights taiyar kar raha hoon...',
    errorBlurry: 'Document clearly nahi padha ja saka.',
    errorBlurryHint: 'Photo blur ya dark ho sakta hai.',
    errorNoise: 'Bahut zyada background noise hai.',
    errorGarbled: 'Voice command samajh nahi aaya.',
    errorOffline: 'Internet connection nahi hai.',
    errorFileType: 'Sirf JPG aur PNG images supported hain.',
    errorFileSize: 'Image bahut badi hai.',
    errorPermissionCamera: 'Camera access zaroori hai.',
    errorPermissionMic: 'Microphone access zaroori hai.',
    errorPermissionGallery: 'Gallery access zaroori hai.',
    privacyTitle: 'Data aur Privacy',
  },
  'ta-IN': {
    appName: 'nishan.',
    tagline: 'Kaagithathai pesavaiungal.',
    tapToSpeak: 'பேசுவதற்கு tap செய்யுங்கள்...',
    holdMic: 'Mic பிடித்து பேசுங்கள்',
    listening: 'கேட்கிறேன்...',
    processing: 'Command செயல்படுத்துகிறேன்...',
    checking: 'சரிபார்க்கிறேன்:',
    edit: 'திருத்து',
    run: 'இயக்கு',
    cancel: 'ரத்து',
    overlayOn: 'Overlay On',
    overlayOff: 'Overlay Off',
    scanNew: 'புதிய Scan',
    discussWithDoctor: 'Doctor-ஐ சந்தியுங்கள்.',
    reviewAtBilling: 'Billing desk-ல் சரிபார்க்கவும்.',
    ocrSource: 'OCR source:',
    abovePrintedRange: 'Range-ஐ விட அதிகம்',
    belowPrintedRange: 'Range-ஐ விட குறைவு',
    withinRange: 'Normal range-க்குள்',
    duplicateEntry: 'ஒன்றுக்கும் மேல் உள்ளது',
    findings: 'கண்டுபிடிப்புகள்',
    noFindings: 'பொருந்தும் வரிகள் இல்லை',
    listen: 'கேளுங்கள்',
    resetHighlights: 'Highlights மீட்டமை',
    documentReady: 'ஆவணம் தயார். Command பேசுங்கள்.',
    noResultsFound: 'பொருந்தும் வரிகள் இல்லை',
    retakePhoto: 'மீண்டும் படம் எடு',
    tryAgain: 'மீண்டும் முயற்சி',
    openSettings: 'Settings திற',
    uploadFromGallery: 'Gallery-ல் இருந்து upload செய்',
    typeCommand: 'Command தட்டச்சு செய்',
    retry: 'மீண்டும் முயற்சி',
    loadingOCR: 'ஆவணத்தை படிக்கிறேன்...',
    loadingRows: 'வரிகளை படிக்கிறேன்...',
    loadingValidation: 'மதிப்புகளை சரிபார்க்கிறேன்...',
    loadingHighlights: 'Highlights தயார் செய்கிறேன்...',
    errorBlurry: 'ஆவணத்தை தெளிவாக படிக்க முடியவில்லை.',
    errorBlurryHint: 'Photo blur ஆக அல்லது இருண்டதாக இருக்கலாம்.',
    errorNoise: 'அதிக background noise.',
    errorGarbled: 'Voice command புரியவில்லை.',
    errorOffline: 'Internet connection இல்லை.',
    errorFileType: 'JPG மற்றும் PNG மட்டும் supported.',
    errorFileSize: 'Image மிகவும் பெரியது.',
    errorPermissionCamera: 'Camera அணுகல் தேவை.',
    errorPermissionMic: 'Microphone அணுகல் தேவை.',
    errorPermissionGallery: 'Gallery அணுகல் தேவை.',
    privacyTitle: 'தரவு மற்றும் தனியுரிமை',
  },
} as const;

export type LegacyUiStrings = (typeof uiStrings)['en-IN'];

export function getLocale(lang: AppLang) {
  const ui = uiStrings[lang] ?? uiStrings['en-IN'];
  return {
    lang,
    ui,
    t: (key: StringKey) => t(key, lang),
  };
}

// ---- Legacy locale exports (backward compat) ----
// Keep existing getLocale() usage from other files working
export { AppLang };
