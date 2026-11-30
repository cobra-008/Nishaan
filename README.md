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
| Framework | React Native + Expo (SDK 58) |
| Language | TypeScript (strict) |
| Routing | Expo Router (~58.0) |
| State | Zustand |
| Fuzzy Match | Fuse.js |
| SVG Overlay | react-native-svg |
| Voice & Audio | Sarvam AI Proxy (STT/TTS), expo-audio, expo-speech |
| Camera | expo-camera |
| Gallery | expo-image-picker |
| Animation | react-native-reanimated |
| Backend Proxy | Native Node.js HTTP server (`server/index.js`) |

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

### Prerequisites

- **Node.js** (v18 or newer) and **npm**
- **Expo Go** app installed on your phone ([Android Play Store](https://play.google.com/store/apps/details?id=host.exp.exponent) / [iOS App Store](https://apps.apple.com/app/expo-go/id982107779))
- Your **laptop and phone connected to the same Wi-Fi network**

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables

1. **Backend Proxy (`server/.env`)** — Required for Sarvam AI voice (STT/TTS):
   ```bash
   cp server/.env.example server/.env
   ```
   Edit `server/.env` and set your Sarvam API key and port:
   ```env
   SARVAM_API_KEY=your_sarvam_api_key_here
   PORT=5001
   ```
   *(If `PORT` is omitted, `server/index.js` defaults to `3000`.)*

2. **Mobile App (root `.env`)** — Optional for offline **Samples** mode, required for live camera OCR and connecting your phone to the local backend:
   Create a `.env` file in the project root:
   ```env
   # Replace with your laptop's local Wi-Fi IPv4 address (do NOT use localhost for a physical phone)
   EXPO_PUBLIC_BACKEND_URL=http://<YOUR_LAPTOP_LAN_IP>:5001

   # Required for live camera/gallery OCR (optional if only testing built-in Samples)
   EXPO_PUBLIC_GEMINI_API_KEY=your_gemini_api_key_here
   EXPO_PUBLIC_GEMINI_MODEL=gemini-3.5-flash-lite

   # Optional fallback providers
   # EXPO_PUBLIC_WISPR_API_KEY=your_wispr_key_here
   # EXPO_PUBLIC_VISION_API_KEY=your_google_vision_key_here
   ```

   **How to find `<YOUR_LAPTOP_LAN_IP>`:**
   - **Windows (PowerShell / CMD):** Run `ipconfig` and look for the `IPv4 Address` under your active Wi-Fi adapter (e.g., `192.168.1.42`).
   - **macOS:** Run `ipconfig getifaddr en0` in Terminal.
   - **Linux:** Run `hostname -I`.

---

### 3. Run on Your Laptop

Open **two terminals** in the project root:

**Terminal 1 — Start the Sarvam AI Backend Proxy:**
```bash
npm run server
```
You should see `Nishan Sarvam AI Backend Proxy Running` on `http://localhost:5001`.

**Terminal 2 — Start the Expo Dev Server:**
```bash
npm start
```
From the Expo CLI menu in Terminal 2, choose where to open the app on your laptop:
- Press **`w`** (or run `npm run web`) to open in your **web browser**
- Press **`a`** (or run `npm run android`) to open in an **Android Emulator** (requires Android Studio)
- Press **`i`** (or run `npm run ios`) to open in an **iOS Simulator** (macOS with Xcode only)

---

### 4. Run on Your Phone (Using Expo Go)

1. Make sure your **phone and laptop are on the same Wi-Fi network**.
2. Ensure `EXPO_PUBLIC_BACKEND_URL` in the root `.env` is set to `http://<YOUR_LAPTOP_LAN_IP>:5001` (not `localhost` or `127.0.0.1`).
3. Start the backend proxy in **Terminal 1**:
   ```bash
   npm run server
   ```
4. Start Expo in **Terminal 2** (use `-c` to clear cache whenever `.env` changes):
   ```bash
   npx expo start -c
   ```
5. Open the app in **Expo Go** using the QR code shown in Terminal 2:
   - **Android:** Open the **Expo Go** app -> tap **Scan QR code** -> scan the QR code in your terminal.
   - **iOS (iPhone):** Open the built-in **Camera** app -> point it at the QR code in your terminal -> tap the **"Open in Expo Go"** banner.
6. *(Optional)* Verify the phone-to-laptop backend connection inside the app via **Settings -> Backend Server URL -> Test Connection**.

#### Troubleshooting Expo Go & Local Network
- **QR code / Metro bundler won't load on phone:** Public/office/college Wi-Fi networks often block device-to-device connections. Run Expo in tunnel mode instead:
  ```bash
  npx expo start --tunnel -c
  ```
- **Phone cannot reach the backend (`:5001`):**
  - Confirm both devices are on the same Wi-Fi (not mobile data or a guest network with AP isolation).
  - Allow Node.js / port `5001` through your laptop's firewall (e.g., Windows Defender Firewall).
  - Re-check your laptop's IPv4 address (`ipconfig`) in case it changed, update `.env`, and restart Expo with `npx expo start -c`.

---

### 5. Tests & Type-Checking

```bash
# Run unit tests
npm test

# Type-check TypeScript
npm run type-check

# Test Sarvam AI backend connectivity
npm run test:sarvam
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
