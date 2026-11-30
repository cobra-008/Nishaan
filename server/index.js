// Nishan — Secure Sarvam AI Backend Proxy Service
// Keeps SARVAM_API_KEY strictly on the backend, away from the client Expo bundle.
// Uses native Node.js HTTP, fetch, and FormData (Zero external runtime dependencies).

const http = require('http');
const fs = require('fs');
const path = require('path');

// ── Environment Configuration ─────────────────────────────────────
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
      // Remove surrounding quotes if present
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
        val = val.slice(1, -1);
      }
      env[key] = val;
    }
  }
  return env;
}

// Check server/.env first, then root .env
const serverEnvPath = path.resolve(__dirname, '.env');
const rootEnvPath = path.resolve(__dirname, '..', '.env');

const serverEnv = loadEnvFile(serverEnvPath);
const rootEnv = loadEnvFile(rootEnvPath);

const SARVAM_API_KEY =
  process.env.SARVAM_API_KEY ||
  serverEnv.SARVAM_API_KEY ||
  rootEnv.SARVAM_API_KEY ||
  '';

const PORT = parseInt(process.env.PORT || serverEnv.PORT || rootEnv.PORT || '3000', 10);
const SARVAM_BASE_URL = 'https://api.sarvam.ai';

// ── Model & Speaker Mappings ──────────────────────────────────────
const DEFAULT_STT_MODEL = 'saaras:v3';
const DEFAULT_TTS_MODEL = 'bulbul:v3';

// Verified compatible speakers per language and model
const DEFAULT_SPEAKERS = {
  'bulbul:v3': {
    'en-IN': 'kavya',
    'hi-IN': 'aditya',
    'ta-IN': 'gokul',
  },
  'bulbul:v4-flash': {
    'en-IN': 'ishita_en_medical',
    'hi-IN': 'aditya_hi_conversational',
    'ta-IN': 'gokul_ta_narration',
  },
};

function resolveSpeaker(model, lang, requestedSpeaker) {
  if (requestedSpeaker && typeof requestedSpeaker === 'string' && requestedSpeaker.trim()) {
    return requestedSpeaker.trim();
  }
  const modelMap = DEFAULT_SPEAKERS[model] || DEFAULT_SPEAKERS['bulbul:v3'];
  return modelMap[lang] || modelMap['en-IN'] || 'kavya';
}

function sanitizeErrorMessage(rawMessage) {
  if (!rawMessage) return 'Unknown error from Sarvam AI';
  // If the error message lists hundreds of speakers, truncate concisely
  if (rawMessage.includes('Available speakers') || rawMessage.includes('speaker: Input should be')) {
    const lines = rawMessage.split('\n');
    const sanitized = lines.map(line => {
      if (line.length > 180) {
        return line.slice(0, 160) + '... [truncated]';
      }
      return line;
    }).join(' ');
    return sanitized;
  }
  return rawMessage;
}

// ── Helpers ───────────────────────────────────────────────────────
function sendJson(res, statusCode, data) {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  });
  res.end(JSON.stringify(data));
}

function handleCors(res) {
  res.writeHead(204, {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Max-Age': '86400',
  });
  res.end();
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on('data', (chunk) => chunks.push(chunk));
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

function isKeyConfigured() {
  return Boolean(
    SARVAM_API_KEY &&
    SARVAM_API_KEY.trim().length > 0 &&
    !SARVAM_API_KEY.includes('your_sarvam_api_key_here') &&
    !SARVAM_API_KEY.includes('PASTE_YOUR_')
  );
}

// ── Proxy Request Handlers ────────────────────────────────────────

// Health check
function handleHealth(req, res) {
  sendJson(res, 200, {
    status: 'ok',
    service: 'nishan-sarvam-proxy',
    hasSarvamKey: isKeyConfigured(),
    supportedModels: {
      stt: ['saaras:v3', 'saarika:v2.5'],
      tts: ['bulbul:v3', 'bulbul:v4-flash'],
    },
    defaultSpeakers: {
      'bulbul:v3': DEFAULT_SPEAKERS['bulbul:v3'],
      'bulbul:v4-flash': DEFAULT_SPEAKERS['bulbul:v4-flash'],
    },
    supportedLanguages: ['en-IN', 'hi-IN', 'ta-IN'],
  });
}

// Connectivity test
async function handleTestConnectivity(req, res) {
  if (!isKeyConfigured()) {
    return sendJson(res, 400, {
      success: false,
      error: 'SARVAM_API_KEY is not configured or still contains the placeholder.',
      instruction: 'Paste your Sarvam AI API key into server/.env (e.g. SARVAM_API_KEY=your_key_here).',
    });
  }

  try {
    console.log('[SarvamProxy] Testing connectivity with Sarvam AI API...');
    const response = await fetch(`${SARVAM_BASE_URL}/text-to-speech`, {
      method: 'POST',
      headers: {
        'api-subscription-key': SARVAM_API_KEY.trim(),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        inputs: ['Nishan connectivity test.'],
        target_language_code: 'en-IN',
        speaker: 'kavya',
        model: 'bulbul:v3',
      }),
    });

    if (response.ok) {
      console.log('[SarvamProxy] Connectivity test PASSED (HTTP 200)');
      return sendJson(res, 200, {
        success: true,
        message: 'Successfully connected to Sarvam AI API!',
        status: response.status,
      });
    }

    const errorBody = await response.text();
    const sanitizedError = sanitizeErrorMessage(errorBody);
    console.error(`[SarvamProxy] Connectivity test FAILED (HTTP ${response.status}):`, sanitizedError);
    return sendJson(res, response.status, {
      success: false,
      status: response.status,
      error: `Sarvam AI returned HTTP ${response.status}`,
      details: sanitizedError,
    });
  } catch (err) {
    console.error('[SarvamProxy] Connectivity test network error:', err);
    return sendJson(res, 502, {
      success: false,
      error: `Failed to reach Sarvam AI servers: ${err.message}`,
    });
  }
}

function parseMultipartBuffer(buffer, boundary) {
  const parts = [];
  const delimiter = Buffer.from(`--${boundary}`);
  let start = buffer.indexOf(delimiter);

  while (start !== -1) {
    start += delimiter.length;
    if (buffer[start] === 0x2d && buffer[start + 1] === 0x2d) break; // '--' end
    if (buffer[start] === 0x0d && buffer[start + 1] === 0x0a) start += 2; // skip CRLF

    const nextDelimiter = buffer.indexOf(delimiter, start);
    if (nextDelimiter === -1) break;

    const partBuffer = buffer.subarray(start, nextDelimiter - 2);
    const headerEnd = partBuffer.indexOf(Buffer.from('\r\n\r\n'));
    if (headerEnd !== -1) {
      const headerStr = partBuffer.subarray(0, headerEnd).toString('utf8');
      const data = partBuffer.subarray(headerEnd + 4);

      const nameMatch = headerStr.match(/name="([^"]+)"/);
      const filenameMatch = headerStr.match(/filename="([^"]+)"/);
      const contentTypeMatch = headerStr.match(/Content-Type:\s*([^\r\n]+)/i);

      parts.push({
        name: nameMatch ? nameMatch[1] : '',
        filename: filenameMatch ? filenameMatch[1] : undefined,
        contentType: contentTypeMatch ? contentTypeMatch[1].trim() : undefined,
        data,
      });
    }
    start = nextDelimiter;
  }
  return parts;
}

// Speech-to-Text Proxy
async function handleSTT(req, res, rawBody) {
  if (!isKeyConfigured()) {
    return sendJson(res, 503, {
      success: false,
      error: 'SARVAM_API_KEY is not configured on the backend.',
    });
  }

  try {
    const contentType = req.headers['content-type'] || '';
    let audioBuffer;
    let languageCode = 'unknown';
    let model = DEFAULT_STT_MODEL;

    if (contentType.includes('application/json')) {
      const parsed = JSON.parse(rawBody.toString('utf8'));
      if (!parsed.audio && !parsed.audio_base64) {
        return sendJson(res, 400, { success: false, error: 'Missing audio or audio_base64 in JSON payload' });
      }
      const b64 = parsed.audio || parsed.audio_base64;
      audioBuffer = Buffer.from(b64.replace(/^data:audio\/[a-z0-9]+;base64,/, ''), 'base64');
      if (parsed.language_code) languageCode = parsed.language_code;
      if (parsed.model) model = parsed.model;
    } else if (contentType.includes('multipart/form-data')) {
      const boundaryMatch = contentType.match(/boundary=(?:"([^"]+)"|([^;]+))/i);
      const boundary = boundaryMatch ? (boundaryMatch[1] || boundaryMatch[2]) : null;
      if (boundary) {
        const parts = parseMultipartBuffer(rawBody, boundary);
        const filePart = parts.find(p => p.name === 'file' || p.filename);
        if (filePart) {
          audioBuffer = filePart.data;
        }
        const langPart = parts.find(p => p.name === 'language_code');
        if (langPart) languageCode = langPart.data.toString('utf8').trim();
        const modelPart = parts.find(p => p.name === 'model');
        if (modelPart) model = modelPart.data.toString('utf8').trim();
      }
    } else {
      // Direct binary audio upload
      audioBuffer = rawBody;
      const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
      if (url.searchParams.get('language_code')) languageCode = url.searchParams.get('language_code');
      if (url.searchParams.get('model')) model = url.searchParams.get('model');
    }

    if (!audioBuffer || audioBuffer.length === 0) {
      return sendJson(res, 400, { success: false, error: 'Empty audio payload received' });
    }

    // Build standard multipart/form-data payload for Sarvam STT
    const formData = new FormData();
    const audioBlob = new Blob([audioBuffer], { type: 'audio/wav' });
    formData.append('file', audioBlob, 'audio.wav');
    formData.append('model', model);
    if (languageCode && languageCode !== 'unknown') {
      formData.append('language_code', languageCode);
    }

    console.log(`[SarvamProxy] Forwarding STT request (${audioBuffer.length} bytes, model: ${model}, lang: ${languageCode})...`);

    const sarvamRes = await fetch(`${SARVAM_BASE_URL}/speech-to-text`, {
      method: 'POST',
      headers: {
        'api-subscription-key': SARVAM_API_KEY.trim(),
      },
      body: formData,
    });

    const data = await sarvamRes.json();
    if (!sarvamRes.ok) {
      const sanitized = sanitizeErrorMessage(data.error?.message || JSON.stringify(data));
      console.error(`[SarvamProxy] Sarvam STT returned error (${sarvamRes.status}):`, sanitized);
      return sendJson(res, sarvamRes.status, { success: false, error: sanitized });
    }

    console.log('[SarvamProxy] Sarvam STT succeeded:', data.transcript ? `"${data.transcript.slice(0, 40)}..."` : '(empty)');
    return sendJson(res, 200, {
      success: true,
      transcript: data.transcript || '',
      language_code: data.language_code,
      timestamps: data.timestamps || [],
    });
  } catch (err) {
    console.error('[SarvamProxy] STT error:', err);
    return sendJson(res, 500, { success: false, error: err.message });
  }
}

// Text-to-Speech Proxy
async function handleTTS(req, res, rawBody) {
  if (!isKeyConfigured()) {
    return sendJson(res, 503, {
      success: false,
      error: 'SARVAM_API_KEY is not configured on the backend.',
    });
  }

  try {
    const parsed = JSON.parse(rawBody.toString('utf8'));
    let textInputs = [];

    if (Array.isArray(parsed.inputs)) {
      textInputs = parsed.inputs;
    } else if (typeof parsed.text === 'string' && parsed.text.trim()) {
      textInputs = [parsed.text.trim()];
    }

    if (!textInputs.length) {
      return sendJson(res, 400, { success: false, error: 'Missing text or inputs in request payload' });
    }

    const model = parsed.model || DEFAULT_TTS_MODEL;
    const targetLanguageCode = parsed.target_language_code || parsed.language_code || 'en-IN';
    const speaker = resolveSpeaker(model, targetLanguageCode, parsed.speaker);

    const payload = {
      inputs: textInputs,
      target_language_code: targetLanguageCode,
      speaker: speaker,
      pitch: typeof parsed.pitch === 'number' ? parsed.pitch : 0,
      pace: typeof parsed.pace === 'number' ? parsed.pace : 1.0,
      loudness: typeof parsed.loudness === 'number' ? parsed.loudness : 1.0,
      speech_sample_rate: parsed.speech_sample_rate || 22050,
      enable_preprocessing: parsed.enable_preprocessing !== false,
      model: model,
    };

    console.log(`[SarvamProxy] Forwarding TTS request (${textInputs.length} items, model: ${model}, lang: ${payload.target_language_code}, speaker: ${payload.speaker})...`);

    const sarvamRes = await fetch(`${SARVAM_BASE_URL}/text-to-speech`, {
      method: 'POST',
      headers: {
        'api-subscription-key': SARVAM_API_KEY.trim(),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    const data = await sarvamRes.json();
    if (!sarvamRes.ok) {
      const sanitized = sanitizeErrorMessage(data.error?.message || JSON.stringify(data));
      console.error(`[SarvamProxy] Sarvam TTS returned error (${sarvamRes.status}):`, sanitized);
      return sendJson(res, sarvamRes.status, { success: false, error: sanitized });
    }

    console.log(`[SarvamProxy] Sarvam TTS succeeded (${data.audios ? data.audios.length : 0} audio clips generated)`);
    return sendJson(res, 200, {
      success: true,
      audios: data.audios || [],
    });
  } catch (err) {
    console.error('[SarvamProxy] TTS error:', err);
    return sendJson(res, 500, { success: false, error: err.message });
  }
}

// ── Static Web App Serving (SPA) ──────────────────────────────────
const DIST_DIR = path.resolve(__dirname, '..', 'dist');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.wav': 'audio/wav',
  '.map': 'application/json',
};

function tryServeStatic(req, res) {
  if (!fs.existsSync(DIST_DIR)) return false;
  if (req.method !== 'GET' && req.method !== 'HEAD') return false;

  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  let safePath = path.normalize(decodeURIComponent(url.pathname));

  // Security: prevent directory traversal
  if (safePath.includes('..')) return false;

  let filePath = path.join(DIST_DIR, safePath);

  // If requesting root or directory, check for index.html
  if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
    filePath = path.join(filePath, 'index.html');
  }

  // If specific file does not exist, check if it's an asset or SPA route
  if (!fs.existsSync(filePath)) {
    // If it looks like a file request with an extension, let it 404
    if (path.extname(safePath)) {
      return false;
    }
    // Otherwise fallback to index.html for SPA client-side routing
    filePath = path.join(DIST_DIR, 'index.html');
  }

  if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';
    res.writeHead(200, {
      'Content-Type': contentType,
      'Access-Control-Allow-Origin': '*',
      'Cache-Control': ext === '.html' ? 'no-cache' : 'public, max-age=31536000',
    });
    if (req.method === 'HEAD') {
      res.end();
    } else {
      fs.createReadStream(filePath).pipe(res);
    }
    return true;
  }
  return false;
}

// ── HTTP Request Router ───────────────────────────────────────────
const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') {
    return handleCors(res);
  }

  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const pathname = url.pathname;

  // Dedicated Health endpoints
  if ((pathname === '/health' || pathname === '/api/health') && req.method === 'GET') {
    return handleHealth(req, res);
  }

  // Connectivity test
  if ((pathname === '/api/sarvam/test' || pathname === '/test') && req.method === 'POST') {
    return handleTestConnectivity(req, res);
  }

  // Speech-to-text
  if ((pathname === '/api/sarvam/stt' || pathname === '/stt') && req.method === 'POST') {
    const rawBody = await readBody(req);
    return handleSTT(req, res, rawBody);
  }

  // Text-to-speech
  if ((pathname === '/api/sarvam/tts' || pathname === '/tts') && req.method === 'POST') {
    const rawBody = await readBody(req);
    return handleTTS(req, res, rawBody);
  }

  // Serve static web app (SPA) from dist/ if available
  if (tryServeStatic(req, res)) {
    return;
  }

  // If dist/ is not built and root is requested, fall back to health check
  if (pathname === '/' && req.method === 'GET') {
    return handleHealth(req, res);
  }

  // 404 Not Found
  return sendJson(res, 404, { error: 'Not found', pathname });
});

// Start listening if run directly
if (require.main === module) {
  server.listen(PORT, '0.0.0.0', () => {
    console.log(`\n======================================================`);
    console.log(` Nishan Sarvam AI Backend Proxy Running`);
    console.log(` Endpoint:   http://localhost:${PORT}`);
    console.log(` STT Model:  ${DEFAULT_STT_MODEL}`);
    console.log(` TTS Model:  ${DEFAULT_TTS_MODEL}`);
    console.log(` Key Status: ${isKeyConfigured() ? 'CONFIGURED' : 'NOT CONFIGURED (Placeholder)'}`);
    console.log(`======================================================\n`);
  });
}

module.exports = { server, isKeyConfigured, resolveSpeaker, sanitizeErrorMessage };
