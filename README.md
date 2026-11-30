# Nishan (निशान / அடையாளம்)

**Voice-Directed, Evidence-Linked Document Intelligence & AR Highlighting System**  
*Built for Indian families, patients, caregivers, and professionals.*

[![Tests](https://img.shields.io/badge/tests-305%20passed%20(15%20suites)-success)](https://github.com/cobra-008/Nishaan)
[![Expo](https://img.shields.io/badge/Expo-SDK%2058-blue)](https://expo.dev)
[![React Native](https://img.shields.io/badge/React%20Native-0.88-cyan)](https://reactnative.dev)
[![Docker](https://img.shields.io/badge/Docker-Single%20Command-blue?logo=docker)](https://www.docker.com)
[![Sarvam AI](https://img.shields.io/badge/Sarvam%20AI-STT%20%26%20TTS-orange)](https://www.sarvam.ai)
[![Gemini](https://img.shields.io/badge/Google%20Gemini-Multimodal%20OCR-brightgreen)](https://ai.google.dev)
[![License](https://img.shields.io/badge/license-MIT-green)](LICENSE)

---

## 🌟 What is Nishan?

**Nishan** allows anyone to photograph or upload a real-world document (blood test report, hospital bill, mark sheet, academic record, or official notice), speak or type a natural-language question in **English**, **Hindi (Hinglish)**, or **Tamil (Tanglish)**, and instantly see the exact answers highlighted with **bounding boxes**, **numbered tags**, and **audible summaries** — with zero persistent storage.

> **Key Difference:** Nishan is **not a generic chatbot** and **not a document storage app**. It is an **instant perceptual AR lens** that links answers strictly to printed visual evidence.

---

## ⚡ Quick Start: 1-Command Docker Setup (Evaluator Guide)

You can run Nishan immediately on any machine with Docker installed. **No secret API keys or `.env` file required!**

### Step 1: Clone the Repository
```bash
git clone https://github.com/cobra-008/Nishaan.git
cd Nishaan
```

### Step 2: Start with Docker Compose
```bash
docker compose up --build
```

### Step 3: Open in Your Browser
Navigate to:
```
http://localhost:3000
```
- The web app will launch directly into the **Nishan Camera & Document Viewport**.
- **Zero Configuration Needed:** Evaluators can click the **Samples** button in the header or the **Try Samples** button in the viewport to test full interactive document intelligence (Blood Report, Hospital Bill, Official Notice) with complete bounding boxes, dynamic suggestions, and summary cards.
- **Dedicated Health Check:** Available at `http://localhost:3000/health`.

To stop the container:
```bash
docker compose down
```

---

## 🚀 Local Development Setup (Expo & Node.js)

### Prerequisites
- **Node.js**: v18.0.0 or higher (v20+ recommended)
- **npm**: v9.0.0 or higher
- **Git**
- *(Optional for mobile)*: [Expo Go](https://expo.dev/go) app on your Android or iOS device.

### Step 1: Clone & Install Dependencies
```bash
git clone https://github.com/cobra-008/Nishaan.git
cd Nishaan
npm install
```

### Step 2: Run the Web App
```bash
npm run web
```
Your default browser will open `http://localhost:8081` with the full Nishan application.

### Step 3: Run on Mobile (Android / iOS via Expo Go)
```bash
npm start
```
- Open **Expo Go** on your physical phone or simulator.
- Scan the QR code displayed in the terminal.

### Step 4: Run the Backend Proxy Server
Nishan includes a lightweight, secure Node.js proxy service that keeps Sarvam AI keys on the server and serves the web frontend:
```bash
npm run server
```
- Runs on: `http://localhost:3000` (configurable via `PORT` environment variable).
- Verifies health at: `http://localhost:3000/health`.

---

## 🧪 Testing & Verification

Nishan includes a comprehensive automated test suite covering semantic parsing, mathematical reasoning, table extraction, homography tracking, and state isolation:

```bash
# Run all unit tests (305 tests across 15 suites)
npm test

# Run tests in watch mode
npm run test:watch

# TypeScript type check
npm run type-check

# Test Sarvam backend connectivity
npm run test:sarvam
```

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

## 📁 Repository Structure

```
Nishaan/
├── Dockerfile                    # Multi-stage production container build
├── docker-compose.yml            # 1-command startup configuration (Port 3000)
├── .dockerignore                 # Excludes local cache and secrets
├── .env.example                  # Environment variable reference
├── package.json                  # Dependencies & npm scripts
│
├── server/
│   ├── index.js                  # Native Node.js backend proxy & SPA static server
│   └── test_connection.js        # Sarvam API connectivity tester
│
├── src/
│   ├── config/
│   │   └── env.ts                # Cross-platform environment & backend resolution
│   │
│   ├── engine/
│   │   ├── geminiDocumentReasoner.ts # Gemini structured JSON reasoning
│   │   ├── parser.ts                 # Natural language instruction parser
│   │   ├── validator.ts              # Deterministic Draw/Ask/Refuse engine
│   │   ├── suggestions.ts            # Dynamic document-specific suggestion generator
│   │   └── answerGenerator.ts        # Multilingual conversational answer synthesizer
│   │
│   ├── vision/
│   │   ├── homography.ts             # 4-point perspective transform & tracking
│   │   └── documentTracker.ts        # Real-time document stabilization
│   │
│   ├── providers/
│   │   ├── OcrProvider.ts            # Multimodal Gemini & Vision OCR provider
│   │   ├── SarvamVoiceProvider.ts    # Indian English / Hindi / Tamil STT
│   │   ├── SarvamTtsProvider.ts      # Indian English / Hindi / Tamil TTS
│   │   └── DocumentPickerProvider.ts # File & photo import handler
│   │
│   ├── screens/
│   │   ├── CameraFirstScreen.tsx     # Primary AR document viewport
│   │   ├── HomeScreen.tsx            # Classic empty / fallback state
│   │   ├── ViewerScreen.tsx          # Multi-step document inspection
│   │   └── PrivacySettingsScreen.tsx # Privacy & telemetry policy
│   │
│   ├── components/
│   │   ├── VoiceInstructionComposer.tsx # Input bar + waveform + suggestions
│   │   ├── LiveAROverlay.tsx         # SVG bounding boxes & highlight renderer
│   │   ├── InspectionCard.tsx        # Tap-to-inspect evidence details
│   │   ├── SummarySheet.tsx          # Modal sheet of all extracted findings
│   │   └── SamplePickerModal.tsx     # Offline sample document picker
│   │
│   ├── locales/
│   │   ├── en-IN.ts                  # Indian English strings & grammar
│   │   ├── hi-IN.ts                  # Hindi / Hinglish strings & grammar
│   │   └── ta-IN.ts                  # Tamil / Tanglish strings & grammar
│   │
│   ├── store/
│   │   └── appStore.ts               # Zustand global state (strictly isolated)
│   │
│   └── __tests__/                    # 15 Test suites (305 automated tests)
│       ├── documentIntelligence.test.ts
│       ├── marksheet.test.ts
│       ├── billing.test.ts
│       ├── sequential_lifecycle.test.ts
│       └── sarvam_voice_integration.test.ts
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

## 👥 Authors & Acknowledgments

- **Team Nishan**
- Powered by **Google Gemini** & **Sarvam AI**
