# Nishan

**Voice-Directed Evidence-Linked Document Highlighter**  
*Portrait-first mobile application for Indian families, patients, and caregivers.*

---

## What is Nishan?

Nishan lets users photograph a blood report or hospital bill, speak a command in English, Hindi (Hinglish), or Tamil (Tanglish), and instantly see the relevant rows highlighted with amber borders, numbered tags, and evidence cards - without storing any data.

**It is not a chatbot. It is not a document manager.**

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | React Native + Expo (SDK 51) |
| Language | TypeScript (strict) |
| Routing | Expo Router v3 |
| State | Zustand |
| Fuzzy Match | Fuse.js |
| SVG Overlay | react-native-svg |
| TTS | expo-speech |
| Camera | expo-camera |
| Gallery | expo-image-picker |
| Animation | react-native-reanimated |

---

## Project Structure

```
Nishaan/
├── app/                          # Expo Router screens
│   ├── _layout.tsx               # Root stack navigator
│   ├── index.tsx                 # Home / Empty state
│   ├── viewer.tsx                # Document + voice workflow
│   ├── scanner.tsx               # Camera scanner
│   ├── privacy.tsx               # Data & Privacy info
│   └── permission.tsx            # Permission denied recovery
│
├── src/
│   ├── theme/
│   │   └── tokens.ts             # Midnight Indigo & Amber palette + typography
│   │
│   ├── locales/
│   │   ├── en-IN.ts              # Indian English
│   │   ├── hi-IN.ts              # Hindi / Hinglish
│   │   ├── ta-IN.ts              # Tamil / Tanglish
│   │   └── index.ts              # Locale switcher
│   │
│   ├── engine/
│   │   ├── parser.ts             # Command parser + revision resolver + fuzzy matcher
│   │   └── validator.ts          # Deterministic Draw/Ask/Refuse engine
│   │
│   ├── components/
│   │   ├── DocumentSpotlightViewer.tsx   # SVG mask, amber boxes, numbered tags
│   │   ├── ConfirmationBar.tsx           # Edit/Run confirmation UI
│   │   ├── VoiceBar.tsx                  # Mic button + text input
│   │   ├── InspectionCard.tsx            # Tap-to-inspect evidence card
│   │   ├── SummarySheet.tsx              # Findings + TTS + Share
│   │   └── CameraScanner.tsx             # A4 alignment viewfinder
│   │
│   ├── screens/
│   │   ├── HomeScreen.tsx               # Empty state
│   │   ├── ViewerScreen.tsx             # Core 5-step workflow
│   │   └── PrivacySettingsScreen.tsx    # Privacy information
│   │
│   ├── store/
│   │   └── appStore.ts                  # Zustand global state
│   │
│   ├── data/
│   │   └── sampleDocuments.ts           # Kaveri blood report + Sri Balaji bill
│   │
│   └── __tests__/
│       ├── parser.test.ts               # Parser unit tests
│       └── validator.test.ts            # Validator unit tests
│
├── package.json
├── app.json
├── tsconfig.json
├── babel.config.js
└── README.md
```

---

## Core Workflow (5 Steps)

```
1. CAPTURE    → Scan paper (camera) | Upload image | Try sample
2. SPEAK      → Voice input (Wispr Flow / in-app mic / typed)
3. INTERPRET  → Parser resolves revisions, detects intent, confirms
4. VALIDATE   → Deterministic engine: Draw / Ask / Refuse (never hallucinate)
5. HIGHLIGHT  → SVG spotlight mask + amber boxes + tap-to-inspect cards
```

---

## Supported Commands (All Languages)

| Intent | English Example | Hindi Example | Tamil Example |
|---|---|---|---|
| `range_check` | "highlight every value outside its printed reference range" | "range se bahar waale values check karo" | "range-ku veliya irukka values kaatu" |
| `amount_filter` | "mark charges above Rs 1,500" | "1500 se zyada charges dikhao" | "1500 ku meela irukka charges kaatu" |
| `repeated_entry_group` | "show duplicate charges" | "ek jaise entries dhundho" | "duplicate paaru" |
| `semantic_search` | "find HbA1c" | "glucose dikhao" | "kaatu TSH" |

**Mid-sentence revisions are automatically resolved:**  
`"Sugar dikhao, wait no, highlight every value outside its printed reference range"` → `range_check`

---

## Design System

| Token | Value |
|---|---|
| App Background | `#F8F6F1` (Warm Alabaster) |
| Card Surface | `#FDFCF9` |
| Document Tray | `#EAE6DC` |
| Confirmation Bar | `#E3E7F1` |
| Primary Ink | `#0F1A36` (Midnight Navy) |
| Secondary Text | `#4A5568` |
| Structural Border | `#C5CCD9` |
| Highlight / Tags | `#D99B00` (Warm Amber) |
| Refusal Red | `#B43E2F` |
| Spotlight Mask | `rgba(15,26,54, 0.42)` |

**Strict guardrails:** No gradients, no shadows, no pure white, no glassmorphism, no emojis, minimum 16px body text, minimum 48x48px touch targets.

---

## Sample Documents (Offline Demo)

### Kaveri Diagnostics Blood Report
10 rows with pre-mapped normalized bounding boxes:
- **Flagged:** Fasting Glucose 126 mg/dL (above 70-100), HbA1c 6.8% (above 4.0-5.6)
- **Normal:** Hemoglobin, Creatinine, Total Cholesterol, TSH, Urea, Bilirubin, RBC
- **Refused:** Row 9 SGPT/ALT (simulated smudge, confidence 0.42 < threshold 0.70)

### Sri Balaji Multispeciality Hospital Bill
8 rows:
- **Above Rs 1,500:** Blood Test Panel Rs 1,800, Ultrasound Rs 2,500, Room Charges Rs 3,200
- **Duplicate:** Consultation Fee Rs 500 appears twice (rows 1 and 7)

---

## Running the Project

```bash
# Install dependencies
npm install

# Start Expo dev server
npm start

# Run on Android
npm run android

# Run on iOS
npm run ios

# Run unit tests
npm test

# Type-check
npm run type-check
```

---

## Privacy Architecture

- Document images processed **ephemerally in memory only**
- Voice and document data are **strictly isolated**
- **Zero persistent storage** - all data cleared on app close
- No account required, no analytics, no background processing
- Share Annotated Image generates a local file only - never uploads

---

## Adding a New Language (e.g. Telugu)

1. Create `src/locales/te-IN.ts` following the shape of `en-IN.ts`
2. Add medical term variants and revision triggers for Telugu
3. Register in `src/locales/index.ts`
4. Add `'te-IN'` to `AppLang` type in `appStore.ts`
5. Add language chip in `HomeScreen.tsx`

No changes required to `parser.ts`, `validator.ts`, or any component.
