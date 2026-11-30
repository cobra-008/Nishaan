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

## 🔑 Environment Variables & Optional API Keys

Nishan is designed to **boot and operate fully without any `.env` file or API keys** by defaulting to offline verified sample documents and local heuristics.

To enable **Live Camera OCR** and **Indian-Language Voice AI**, copy `.env.example` to `.env`:

```bash
cp .env.example .env
```

Edit `.env` with your credentials:

```ini
# Google Gemini API Key (Multimodal OCR & Document Intelligence)
EXPO_PUBLIC_GEMINI_API_KEY=your_gemini_api_key_here

# Gemini Model Selection (Defaults to gemini-3.5-flash-lite)
EXPO_PUBLIC_GEMINI_MODEL=gemini-3.5-flash-lite

# Sarvam AI API Key (Indian Accent STT & TTS)
SARVAM_API_KEY=your_sarvam_api_key_here

# Backend Proxy URL
# On Web/Docker: http://localhost:3000
# On Android Mobile: http://<YOUR_COMPUTER_LAN_IP>:3000
EXPO_PUBLIC_BACKEND_URL=http://localhost:3000

# Server Port
PORT=3000
```

> 🔒 **Security Notice:** `SARVAM_API_KEY` is strictly consumed on the backend proxy server (`server/index.js`) and is **never** bundled or exposed to the client bundle.

---

## 🎯 How to Use Nishan (Step-by-Step User Guide)

### 1. Document Loading
- **Try Verified Samples (No keys required)**: Tap **Samples** in the top navigation or **Try Samples** in the center viewport to choose:
  - 🩸 **Kaveri Diagnostics Blood Report**: Check out-of-range biomarkers (Glucose, HbA1c).
  - 🏥 **Sri Balaji Multispeciality Hospital Bill**: Check large expenses and duplicate charges.
  - 📜 **Official Marksheet / Academic Record**: Find highest marks, pass/fail status, and top students.
- **Upload Any File**: Tap the **File** icon (`📄`) to upload any PDF, TXT, DOCX, or scanned image from your device.
- **Live Camera / Photo**: Tap the **Gallery** icon (`🖼️`) or use the live camera viewfinder.

### 2. Natural Language Queries
Speak or type instructions naturally in any supported language:

| Intent Category | English Example | Hindi / Hinglish Example | Tamil / Tanglish Example |
|---|---|---|---|
| **Abnormal Values** | *"Highlight every value outside its reference range"* | *"Range se bahar waale values check karo"* | *"Range-ku veliya irukka values kaatu"* |
| **Highest / Lowest** | *"Which item is the most expensive?"* | *"Sabse mehenga item kaunsa hai?"* | *"Edhu romba costly item?"* |
| **Numerical Filters** | *"Mark all charges above ₹1,500"* | *"1500 se zyada charges dikhao"* | *"1500 ku meela irukka charges kaatu"* |
| **Academic / Marks** | *"Who got A+ grade?"* | *"A+ grade kisko mila?"* | *"Yaarukku A+ grade kedachadhu?"* |
| **Duplicates** | *"Show duplicate or repeated entries"* | *"Ek jaise duplicate entries dhundho"* | *"Duplicate charges paaru"* |
| **Targeted Search** | *"Find HbA1c and Fasting Glucose"* | *"Glucose aur HbA1c dikhao"* | *"HbA1c engay irukku?"* |

### 3. Dynamic Suggestion Chips
- Whenever a document is loaded, Nishan dynamically scans its type and structure to generate **context-aware suggestion chips** right above the input bar (e.g., *"Show abnormal values"*, *"Highest expense"*, *"Grade A+ students"*).
- Simply tap any chip to execute the query immediately!

### 4. Interactive AR Highlights & Evidence Cards
- **Bounding Boxes**: Matching lines and values are instantly spotlighted with high-contrast amber borders.
- **Tap to Inspect**: Tap any highlighted box to open an **Inspection Card** displaying:
  - Exact label, extracted value, and reference range / unit.
  - Plain-language explanation of why this finding matched.
  - **Listen** button to hear the finding spoken via Sarvam Indian TTS.
- **Summary Sheet**: Tap the bottom findings pill to expand a complete summary of all matched items with share and export actions.

---

## 🏛️ System Architecture

```
┌───────────────────────────────────────────────────────────────────┐
│                      Nishan Mobile / Web App                      │
│                  (React Native + Expo SDK 58)                     │
└──────────────┬─────────────────────────────────────┬──────────────┘
               │                                     │
    [Multimodal Document]                 [Voice Query: Mic / Text]
               │                                     │
               ▼                                     ▼
┌───────────────────────────────┐     ┌─────────────────────────────┐
│       OCR Provider            │     │  Sarvam Voice Provider      │
│  - Gemini Multimodal API      │     │  - STT: saaras:v3           │
│  - Bounding Box Normalizer    │     │  - TTS: bulbul:v3           │
│  - Table & Key-Value Resolver │     │  - Multilingual Streaming   │
└──────────────┬────────────────┘     └──────────────┬──────────────┘
               │                                     │
               └──────────────────┬──────────────────┘
                                  ▼
┌───────────────────────────────────────────────────────────────────┐
│              Document Intelligence & Reasoning Engine             │
│  - Strict Document Isolation (zero cross-contamination)           │
│  - Semantic & Numerical Intent Parser (Max/Min/Range/Filter)      │
│  - Deterministic Validator (Draw / Ask / Refuse)                  │
│  - Dynamic Contextual Suggestions Generator                       │
└─────────────────────────────────┬─────────────────────────────────┘
                                  ▼
┌───────────────────────────────────────────────────────────────────┐
│                      Perceptual AR Viewport                       │
│  - SVG Spotlight Mask & Amber Evidence Bounding Boxes             │
│  - Perspective Homography Stabilization Matrix                    │
│  - Bilingual Spoken Explanations & Inspection Cards               │
└───────────────────────────────────────────────────────────────────┘
```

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

## 🔒 Privacy & Security First

- **Ephemeral Processing**: Scanned frames and document images exist in volatile memory only.
- **Zero Cloud Storage**: No document is ever stored in an external database or persistent bucket.
- **Zero User Telemetry**: No tracking, cookies, analytics, or behavioral surveillance.
- **Device-Only Export**: Annotated exports remain entirely on your local filesystem.

---

## 📋 Hackathon Compliance Checklist

| Requirement | Status | Implementation Details |
|---|---|---|
| **Public GitHub Repo** | ✅ Passed | Available publicly at `https://github.com/cobra-008/Nishaan` |
| **Docker Compose** | ✅ Passed | Single-command launch via `docker-compose.yml` (`docker compose up`) |
| **Port Exposure** | ✅ Passed | Bound to `3000:3000`; opens directly into Nishan SPA web app |
| **Zero-Key Startup** | ✅ Passed | Starts immediately with sample documents; displays key prompt gracefully |
| **`.env.example`** | ✅ Passed | Comprehensive `.env.example` provided with placeholders |
| **Original Code** | ✅ Passed | **21,017 lines** of custom TypeScript/JavaScript code |
| **Automated Tests** | ✅ Passed | **305 tests across 15 suites passing (100% green)** |

---

## 👥 Authors & Acknowledgments

- **Team Nishan**
- Powered by **Google Gemini** & **Sarvam AI**
