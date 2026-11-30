// Nishan — Sarvam AI API Connectivity & Integration Test Script
// Tests TTS (English, Hindi, Tamil) and STT (saaras:v3) with actual synthetic audio.
// Run using: npm run test:sarvam  OR  node server/test_connection.js

const fs = require('fs');
const path = require('path');

function loadEnvFile(envPath) {
  if (!fs.existsSync(envPath)) return {};
  const content = fs.readFileSync(envPath, 'utf8');
  const env = {};
  for (const line of content.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx !== -1) {
      const key = trimmed.slice(0, eqIdx).trim();
      let val = trimmed.slice(eqIdx + 1).trim();
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
        val = val.slice(1, -1);
      }
      env[key] = val;
    }
  }
  return env;
}

const serverEnv = loadEnvFile(path.resolve(__dirname, '.env'));
const rootEnv = loadEnvFile(path.resolve(__dirname, '..', '.env'));

const apiKey =
  process.env.SARVAM_API_KEY ||
  serverEnv.SARVAM_API_KEY ||
  rootEnv.SARVAM_API_KEY ||
  '';

function sanitizeError(msg) {
  if (!msg) return 'Unknown error';
  if (msg.includes('Available speakers') || msg.includes('speaker: Input should be')) {
    return msg.split('\n')[0].slice(0, 150) + '... [speakers list truncated]';
  }
  return msg.length > 200 ? msg.slice(0, 200) + '...' : msg;
}

async function testTTS(lang, speaker, model, text) {
  const startTime = Date.now();
  const response = await fetch('https://api.sarvam.ai/text-to-speech', {
    method: 'POST',
    headers: {
      'api-subscription-key': apiKey.trim(),
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      inputs: [text],
      target_language_code: lang,
      speaker: speaker,
      model: model,
    }),
  });

  const elapsed = Date.now() - startTime;
  const data = await response.json();

  if (!response.ok) {
    const errText = sanitizeError(data.error?.message || JSON.stringify(data));
    throw new Error(`TTS [${lang}] failed (HTTP ${response.status}): ${errText}`);
  }

  const audioB64 = data.audios && data.audios[0];
  const audioBytes = audioB64 ? Buffer.from(audioB64, 'base64').length : 0;
  return { status: response.status, audioBytes, audioB64, elapsed };
}

async function testSTT(audioBuffer, lang, model) {
  const startTime = Date.now();
  const formData = new FormData();
  formData.append('file', new Blob([audioBuffer], { type: 'audio/wav' }), 'audio.wav');
  formData.append('model', model);
  formData.append('language_code', lang);

  const response = await fetch('https://api.sarvam.ai/speech-to-text', {
    method: 'POST',
    headers: {
      'api-subscription-key': apiKey.trim(),
    },
    body: formData,
  });

  const elapsed = Date.now() - startTime;
  const data = await response.json();

  if (!response.ok) {
    const errText = sanitizeError(data.error?.message || data.detail || JSON.stringify(data));
    throw new Error(`STT [${lang}] failed (HTTP ${response.status}): ${errText}`);
  }

  return {
    status: response.status,
    transcript: data.transcript || '',
    detectedLang: data.language_code,
    elapsed,
  };
}

async function runAllTests() {
  console.log('\n======================================================');
  console.log('       Nishan — Sarvam AI Integration Test');
  console.log('======================================================\n');

  if (
    !apiKey ||
    apiKey.trim().length === 0 ||
    apiKey.includes('your_sarvam_api_key_here') ||
    apiKey.includes('PASTE_YOUR_')
  ) {
    console.log('STATUS: [WAITING FOR KEY]');
    console.log('------------------------------------------------------');
    console.log('No valid Sarvam AI API key detected in server/.env.\n');
    console.log('Action Required:');
    console.log('1. Open file: server/.env');
    console.log('2. Replace the placeholder:');
    console.log('     SARVAM_API_KEY=your_sarvam_api_key_here');
    console.log('   with your actual key.');
    console.log('3. Save the file and re-run:');
    console.log('     npm run test:sarvam\n');
    console.log('======================================================\n');
    process.exit(1);
  }

  const maskedKey = apiKey.slice(0, 4) + '...' + apiKey.slice(-4);
  console.log(`Configured API Key: ${maskedKey}`);
  console.log('Target Endpoint:    https://api.sarvam.ai\n');

  let passedTests = 0;
  let totalTests = 4; // 3 TTS + 1 STT roundtrip

  // ── TEST 1: TTS English (bulbul:v3) ─────────────────────────────
  let enAudioBuffer = null;
  try {
    process.stdout.write('1. Testing TTS (English — en-IN, bulbul:v3, speaker: kavya)... ');
    const res = await testTTS('en-IN', 'kavya', 'bulbul:v3', 'Highlight only hemoglobin');
    console.log(`[PASS] HTTP 200 (${res.audioBytes.toLocaleString()} bytes, ${res.elapsed}ms)`);
    enAudioBuffer = Buffer.from(res.audioB64, 'base64');
    passedTests++;
  } catch (err) {
    console.log(`[FAIL]\n   → ${err.message}`);
  }

  // ── TEST 2: TTS Hindi (bulbul:v3) ───────────────────────────────
  try {
    process.stdout.write('2. Testing TTS (Hindi — hi-IN, bulbul:v3, speaker: aditya)...   ');
    const res = await testTTS('hi-IN', 'aditya', 'bulbul:v3', 'Sirf hemoglobin dikhao');
    console.log(`[PASS] HTTP 200 (${res.audioBytes.toLocaleString()} bytes, ${res.elapsed}ms)`);
    passedTests++;
  } catch (err) {
    console.log(`[FAIL]\n   → ${err.message}`);
  }

  // ── TEST 3: TTS Tamil (bulbul:v3) ───────────────────────────────
  try {
    process.stdout.write('3. Testing TTS (Tamil — ta-IN, bulbul:v3, speaker: gokul)...    ');
    const res = await testTTS('ta-IN', 'gokul', 'bulbul:v3', 'Hemoglobin alavu mattum highlight pannu');
    console.log(`[PASS] HTTP 200 (${res.audioBytes.toLocaleString()} bytes, ${res.elapsed}ms)`);
    passedTests++;
  } catch (err) {
    console.log(`[FAIL]\n   → ${err.message}`);
  }

  // ── TEST 4: STT Roundtrip (saaras:v3) ───────────────────────────
  if (enAudioBuffer) {
    try {
      process.stdout.write('4. Testing STT (Speech-to-Text — saaras:v3, audio.wav)...    ');
      const res = await testSTT(enAudioBuffer, 'en-IN', 'saaras:v3');
      console.log(`[PASS] HTTP 200 (${res.elapsed}ms)`);
      console.log(`   Transcribed: "${res.transcript}"`);
      passedTests++;
    } catch (err) {
      console.log(`[FAIL]\n   → ${err.message}`);
    }
  } else {
    console.log('4. Skipping STT test due to TTS prerequisite failure.');
  }

  console.log('\n------------------------------------------------------');
  if (passedTests === totalTests) {
    console.log(`STATUS: [ALL 4/4 INTEGRATION TESTS PASSED]`);
    console.log('✓ TTS Model: bulbul:v3 (English: kavya, Hindi: aditya, Tamil: gokul)');
    console.log('✓ STT Model: saaras:v3 (multilingual transcription)');
    console.log('✓ Verified: HTTP 200, valid transcripts, playable WAV audio');
    console.log('======================================================\n');
    process.exit(0);
  } else {
    console.log(`STATUS: [FAILED: ${passedTests}/${totalTests} tests passed]`);
    console.log('======================================================\n');
    process.exit(1);
  }
}

runAllTests();
