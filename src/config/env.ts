// Environment and API Configuration for Nishan
import { Platform } from 'react-native';

export const VISION_API_KEY = process.env.EXPO_PUBLIC_VISION_API_KEY ?? '';
export const WISPR_API_KEY = process.env.EXPO_PUBLIC_WISPR_API_KEY ?? '';
export const GEMINI_API_KEY = process.env.EXPO_PUBLIC_GEMINI_API_KEY ?? '';

// Centralized Gemini model configuration (configurable via EXPO_PUBLIC_GEMINI_MODEL, defaults to gemini-3.5-flash-lite)
export const GEMINI_MODEL = (process.env.EXPO_PUBLIC_GEMINI_MODEL || 'gemini-3.5-flash-lite').trim();

export const HAS_VISION_KEY = VISION_API_KEY.trim().length > 0;
export const HAS_WISPR_KEY = WISPR_API_KEY.trim().length > 0;
export const HAS_GEMINI_KEY = GEMINI_API_KEY.trim().length > 0;
export const HAS_STT_KEY = HAS_WISPR_KEY || HAS_GEMINI_KEY;
export const HAS_OCR_KEY = HAS_GEMINI_KEY || HAS_VISION_KEY;

export const GOOGLE_VISION_ENDPOINT = `https://vision.googleapis.com/v1/images:annotate?key=${VISION_API_KEY}`;
export const WISPR_ENDPOINT = 'https://api.wisprflow.ai/v1/audio/transcriptions';

// Native Gemini API endpoint without API key in query param (authenticated strictly via x-goog-api-key header)
export const GEMINI_BASE_ENDPOINT = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;
export const GEMINI_STT_ENDPOINT = GEMINI_BASE_ENDPOINT;
export const GEMINI_OCR_ENDPOINT = GEMINI_BASE_ENDPOINT;

// Sarvam AI backend proxy URL (configurable via EXPO_PUBLIC_BACKEND_URL, defaults to MacBook LAN IP:5001)
export const DEFAULT_BACKEND_URL = 'http://192.168.29.180:5001';

export function resolveBackendUrl(customUrl?: string | null): string {
  const isWeb = Platform.OS === 'web' || (typeof window !== 'undefined' && Boolean(window.location?.origin));

  if (customUrl && customUrl.trim()) {
    const trimmed = customUrl.trim().replace(/\/+$/, '');
    // Sanitize obsolete IPs and localhost on Android mobile devices where localhost is unreachable
    if (!isWeb && (trimmed.includes('10.97.130.208') || trimmed.includes('localhost') || trimmed.includes('127.0.0.1'))) {
      // Fall through to configured / web origin
    } else {
      return trimmed;
    }
  }

  // If EXPO_PUBLIC_BACKEND_URL is explicitly set
  if (process.env.EXPO_PUBLIC_BACKEND_URL && process.env.EXPO_PUBLIC_BACKEND_URL.trim()) {
    const envUrl = process.env.EXPO_PUBLIC_BACKEND_URL.trim().replace(/\/+$/, '');
    if (isWeb || (!envUrl.includes('localhost') && !envUrl.includes('127.0.0.1'))) {
      return envUrl;
    }
  }

  // On web, always default to the current host origin (e.g. http://localhost:3000)
  if (isWeb && typeof window !== 'undefined' && window.location?.origin) {
    return window.location.origin;
  }

  return DEFAULT_BACKEND_URL;
}

export const BACKEND_URL = resolveBackendUrl(process.env.EXPO_PUBLIC_BACKEND_URL);
