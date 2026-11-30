// Nishan — Sarvam Text-to-Speech Spoken Feedback Provider
// Uses bulbul:v3 via the backend proxy with fallback to expo-speech for offline resilience.
// Handles audio session management, cleanup of temporary files, and stops overlapping audio.

import * as Speech from 'expo-speech';
import * as FileSystem from 'expo-file-system/legacy';
import { AppLang } from '../store/appStore';
import { resolveBackendUrl, DEFAULT_BACKEND_URL } from '../config/env';

// Lazily load expo-audio to prevent native module access before React Native runtime is ready
let _createAudioPlayer: any = null;
function getCreateAudioPlayer() {
  if (!_createAudioPlayer) {
    try {
      const audioPkg = require('expo-audio');
      _createAudioPlayer = audioPkg.createAudioPlayer;
    } catch (e) {
      console.warn('[SarvamTTS] Failed to lazily load expo-audio createAudioPlayer:', e);
      return null;
    }
  }
  return _createAudioPlayer;
}

export class SarvamTtsProvider {
  private static currentPlayer: any = null;
  private static currentAudioFile: string | null = null;
  private static isAudioPlaying: boolean = false;
  private static abortController: AbortController | null = null;

  /**
   * Stops any currently playing audio or native speech synthesis immediately.
   */
  public static async stop(): Promise<void> {
    if (this.abortController) {
      this.abortController.abort();
      this.abortController = null;
    }

    if (this.currentPlayer) {
      try {
        if (typeof this.currentPlayer.pause === 'function') {
          this.currentPlayer.pause();
        }
        if (typeof this.currentPlayer.release === 'function') {
          this.currentPlayer.release();
        }
      } catch (err) {
        console.warn('[SarvamTTS] Error stopping audio player:', err);
      }
      this.currentPlayer = null;
    }

    this.isAudioPlaying = false;

    // Also stop expo-speech if active
    try {
      Speech.stop();
    } catch {}

    // Clean up temporary audio file if exists
    if (this.currentAudioFile) {
      const fileToDelete = this.currentAudioFile;
      this.currentAudioFile = null;
      FileSystem.deleteAsync(fileToDelete, { idempotent: true }).catch(() => {});
    }
  }

  /**
   * Speaks verified feedback using Sarvam AI TTS via backend proxy with fallback to device TTS.
   */
  public static async speak(
    text: string,
    lang: AppLang = 'en-IN',
    backendUrl: string = DEFAULT_BACKEND_URL
  ): Promise<boolean> {
    if (!text || !text.trim()) return false;

    // Stop previous audio to prevent overlapping speech
    await this.stop();

    const normalizedText = text.trim();
    const speechLocale = lang === 'ta-IN' ? 'ta' : lang === 'hi-IN' ? 'hi' : 'en';
    const targetUrl = `${resolveBackendUrl(backendUrl)}/api/sarvam/tts`;

    const requestController = new AbortController();
    this.abortController = requestController;
    const timeoutId = setTimeout(() => {
      if (!requestController.signal.aborted) {
        requestController.abort();
      }
    }, 25000); // 25s timeout

    const startTime = Date.now();
    try {
      console.log(`[SarvamTTS] Requesting Sarvam TTS for "${normalizedText.slice(0, 50)}..." in ${lang} at ${targetUrl}...`);

      let response: any;
      try {
        response = await fetch(targetUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            text: normalizedText,
            language_code: lang,
            model: 'bulbul:v3',
          }),
          signal: requestController.signal,
        });
      } finally {
        clearTimeout(timeoutId);
        if (this.abortController === requestController) {
          this.abortController = null;
        }
      }

      const elapsedMs = Date.now() - startTime;
      console.log(`[SarvamTTS] Backend proxy responded in ${elapsedMs}ms with HTTP ${response.status}`);

      if (!response.ok) {
        console.warn(`[SarvamTTS] Backend proxy returned HTTP ${response.status}. Using device TTS fallback.`);
        this.fallbackSpeech(normalizedText, speechLocale);
        return false;
      }

      const data = await response.json();
      if (!data.success || !Array.isArray(data.audios) || !data.audios[0]) {
        console.warn('[SarvamTTS] No audio returned from backend proxy. Using device TTS fallback.');
        this.fallbackSpeech(normalizedText, speechLocale);
        return false;
      }

      // Write base64 audio to temp file
      const base64Audio = data.audios[0];
      const tempPath = `${FileSystem.cacheDirectory}nishan_tts_${Date.now()}.wav`;

      await FileSystem.writeAsStringAsync(tempPath, base64Audio, {
        encoding: FileSystem.EncodingType.Base64,
      });

      this.currentAudioFile = tempPath;
      console.log('[SarvamTTS] Saved audio to temp file:', tempPath);

      // Play via expo-audio createAudioPlayer
      try {
        const createAudioPlayerFn = getCreateAudioPlayer();
        if (!createAudioPlayerFn) {
          throw new Error('expo-audio createAudioPlayer unavailable');
        }
        const player = createAudioPlayerFn({ uri: tempPath });
        this.currentPlayer = player;
        this.isAudioPlaying = true;
        player.play();
        console.log('[SarvamTTS] Playback started successfully via expo-audio.');
        return true;
      } catch (playErr) {
        console.warn('[SarvamTTS] expo-audio player failed, falling back to device TTS:', playErr);
        this.fallbackSpeech(normalizedText, speechLocale);
        return false;
      }
    } catch (err: any) {
      if (err.name === 'AbortError') {
        console.warn('[SarvamTTS] Proxy request timed out. Using device TTS fallback.');
      } else {
        console.warn('[SarvamTTS] Network/proxy exception:', err?.message || err);
      }
      this.fallbackSpeech(normalizedText, speechLocale);
      return false;
    }
  }

  private static fallbackSpeech(text: string, speechLocale: string): void {
    try {
      this.isAudioPlaying = true;
      Speech.speak(text, {
        language: speechLocale,
        onDone: () => {
          this.isAudioPlaying = false;
        },
        onError: () => {
          this.isAudioPlaying = false;
        },
      });
    } catch (err) {
      console.error('[SarvamTTS] Device speech fallback failed:', err);
      this.isAudioPlaying = false;
    }
  }

  public static isPlaying(): boolean {
    return this.isAudioPlaying;
  }
}
