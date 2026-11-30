// Nishan — Sarvam Built-in Voice Provider
// Records audio using expo-audio and sends it to the secure backend proxy for Sarvam saaras:v3 STT.
// Zero API key exposure — all secrets remain on the backend proxy.

import * as FileSystem from 'expo-file-system/legacy';
import { AppLang } from '../store/appStore';
import { resolveBackendUrl, DEFAULT_BACKEND_URL } from '../config/env';

// Lazily load expo-audio to prevent native module access before React Native runtime is ready
let _audioModule: any = null;
let _recordingPresets: any = null;
let _requestRecordingPermissionsAsync: any = null;
let _setAudioModeAsync: any = null;

function getAudioModule() {
  if (!_audioModule) {
    try {
      const expoAudio = require('expo-audio');
      _audioModule = expoAudio.AudioModule;
      _recordingPresets = expoAudio.RecordingPresets;
      _requestRecordingPermissionsAsync = expoAudio.requestRecordingPermissionsAsync;
      _setAudioModeAsync = expoAudio.setAudioModeAsync;
    } catch (err) {
      console.warn('[SarvamVoice] Failed to lazily load expo-audio module:', err);
      return null;
    }
  }
  return {
    AudioModule: _audioModule,
    RecordingPresets: _recordingPresets,
    requestRecordingPermissionsAsync: _requestRecordingPermissionsAsync,
    setAudioModeAsync: _setAudioModeAsync,
  };
}

export interface SarvamSttResult {
  success: boolean;
  transcript: string;
  durationMs: number;
  languageCode?: string;
  error?: string;
  tooShort?: boolean;
}

export class SarvamVoiceProvider {
  private static recorder: any = null;
  private static recordingStartTime: number = 0;
  private static isRecordingActive: boolean = false;
  private static abortController: AbortController | null = null;

  /**
   * Checks if audio recording is supported on this platform/environment.
   */
  public static isAvailable(): boolean {
    try {
      const audio = getAudioModule();
      return Boolean(audio && audio.AudioModule && audio.AudioModule.AudioRecorder);
    } catch {
      return false;
    }
  }

  /**
   * Requests microphone recording permissions safely.
   */
  public static async requestPermission(): Promise<boolean> {
    try {
      console.log('[SarvamVoice] Requesting microphone permissions...');
      const audio = getAudioModule();
      if (!audio) return false;
      const { AudioModule, requestRecordingPermissionsAsync } = audio;
      if (AudioModule && typeof AudioModule.requestRecordingPermissionsAsync === 'function') {
        const res = await AudioModule.requestRecordingPermissionsAsync();
        return res?.granted === true || res?.status === 'granted';
      }
      if (typeof requestRecordingPermissionsAsync === 'function') {
        const res = await requestRecordingPermissionsAsync();
        return res?.granted === true || res?.status === 'granted';
      }
      return false;
    } catch (err) {
      console.error('[SarvamVoice] Permission request error:', err);
      return false;
    }
  }

  /**
   * Starts an active microphone recording session.
   */
  public static async startRecording(): Promise<{ success: boolean; permissionDenied?: boolean }> {
    try {
      console.log('[SarvamVoice] Starting audio recording session...');

      const hasPermission = await this.requestPermission();
      if (!hasPermission) {
        console.warn('[SarvamVoice] Microphone permission denied');
        this.isRecordingActive = false;
        return { success: false, permissionDenied: true };
      }

      const audio = getAudioModule();
      if (!audio || !audio.AudioModule) {
        console.warn('[SarvamVoice] AudioModule unavailable for recording');
        this.isRecordingActive = false;
        return { success: false };
      }
      const { AudioModule, RecordingPresets, setAudioModeAsync } = audio;

      // Configure audio session mode for recording
      try {
        if (typeof AudioModule.setAudioModeAsync === 'function') {
          await AudioModule.setAudioModeAsync({
            allowsRecording: true,
            playsInSilentMode: true,
          });
        } else if (typeof setAudioModeAsync === 'function') {
          await setAudioModeAsync({
            allowsRecording: true,
            playsInSilentMode: true,
          });
        }
      } catch (modeErr) {
        console.warn('[SarvamVoice] Audio mode configuration notice:', modeErr);
      }

      // Clean up previous recorder if any
      if (this.recorder) {
        try {
          await this.recorder.stop();
        } catch {}
        this.recorder = null;
      }

      // Create new AudioRecorder instance
      const preset = RecordingPresets?.HIGH_QUALITY || {};
      const recorder = new AudioModule.AudioRecorder(preset);
      await recorder.prepareToRecordAsync();
      recorder.record();

      this.recorder = recorder;
      this.recordingStartTime = Date.now();
      this.isRecordingActive = true;

      console.log('[SarvamVoice] Recording actively started at:', this.recordingStartTime);
      return { success: true };
    } catch (err: any) {
      console.error('[SarvamVoice] Failed to start recording:', err);
      this.recorder = null;
      this.isRecordingActive = false;
      return { success: false };
    }
  }

  /**
   * Stops recording and sends the audio file to the backend proxy for Sarvam STT.
   */
  public static async stopAndTranscribe(
    backendUrl: string = DEFAULT_BACKEND_URL,
    lang: AppLang = 'en-IN'
  ): Promise<SarvamSttResult> {
    const durationMs = this.recordingStartTime > 0 ? Date.now() - this.recordingStartTime : 0;
    console.log(`[SarvamVoice] Finalizing recording session (duration: ${durationMs}ms)...`);

    if (!this.recorder) {
      this.isRecordingActive = false;
      return { success: false, transcript: '', durationMs, error: 'No active recording found' };
    }

    let audioUri: string | null = null;
    try {
      console.log('[SarvamVoice] Stopping audio recorder...');
      await this.recorder.stop();
      audioUri = this.recorder.uri;
      this.recorder = null;
      this.isRecordingActive = false;
      // Allow audio stream buffer to finish flushing to disk
      await new Promise((resolve) => setTimeout(resolve, 150));
    } catch (err: any) {
      console.warn('[SarvamVoice] Recorder finalization notice:', err?.message || err);
      this.recorder = null;
      this.isRecordingActive = false;
    }

    // Reset audio session mode to standard playback
    try {
      const audio = getAudioModule();
      if (audio?.AudioModule && typeof audio.AudioModule.setAudioModeAsync === 'function') {
        await audio.AudioModule.setAudioModeAsync({
          allowsRecording: false,
          playsInSilentMode: true,
        });
      }
    } catch {}

    // Reject recordings under 600ms to avoid empty taps
    if (durationMs < 600) {
      console.log(`[SarvamVoice] Recording too short (${durationMs}ms) — ignoring.`);
      return { success: false, transcript: '', durationMs, tooShort: true };
    }

    if (!audioUri) {
      return { success: false, transcript: '', durationMs, error: 'Audio file URI not generated by recorder' };
    }

    // Verify audio file existence and non-zero size before reading if supported
    if (typeof FileSystem.getInfoAsync === 'function') {
      const fileInfo = await FileSystem.getInfoAsync(audioUri).catch(() => null);
      if (fileInfo && !fileInfo.exists) {
        console.warn('[SarvamVoice] Audio file does not exist on disk:', audioUri);
        return { success: false, transcript: '', durationMs, error: 'Recorded audio file could not be read' };
      }
      if (fileInfo && 'size' in fileInfo && fileInfo.size === 0) {
        console.warn('[SarvamVoice] Audio file is 0 bytes:', audioUri);
        return { success: false, transcript: '', durationMs, error: 'Recorded audio file is empty' };
      }
    }

    const targetUrl = `${resolveBackendUrl(backendUrl)}/api/sarvam/stt`;

    // Fresh AbortController per request to avoid race conditions and premature cancellation
    const requestController = new AbortController();
    this.abortController = requestController;

    // 30-second reasonable transcription timeout per requirement
    const timeoutId = setTimeout(() => {
      if (!requestController.signal.aborted) {
        console.warn(`[SarvamVoice] STT request exceeded 30s timeout to ${targetUrl}`);
        requestController.abort();
      }
    }, 30000);

    const startTime = Date.now();

    try {
      console.log('[SarvamVoice] Reading recorded audio from disk:', audioUri);
      const base64Audio = await FileSystem.readAsStringAsync(audioUri, {
        encoding: FileSystem.EncodingType.Base64,
      });

      if (!base64Audio || base64Audio.trim().length === 0) {
        return { success: false, transcript: '', durationMs, error: 'Empty audio payload' };
      }

      console.log(
        `[SarvamVoice] Sending STT request to ${targetUrl} (payload: ${base64Audio.length} chars, model: saaras:v3, lang: ${lang})...`
      );

      let response: any;
      try {
        response = await fetch(targetUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            audio_base64: base64Audio,
            language_code: lang,
            model: 'saaras:v3',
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
      console.log(`[SarvamVoice] Backend STT responded in ${elapsedMs}ms with HTTP ${response.status}`);

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        const msg = errorData.error || `Backend returned HTTP ${response.status}`;
        console.warn(`[SarvamVoice] Backend STT error (HTTP ${response.status}):`, msg);
        return { success: false, transcript: '', durationMs, error: String(msg) };
      }

      const result = await response.json();
      const transcript = (result.transcript || '').trim();
      console.log(`[SarvamVoice] Sarvam STT succeeded in ${elapsedMs}ms: "${transcript}"`);

      // Clean up local temp file asynchronously
      FileSystem.deleteAsync(audioUri, { idempotent: true }).catch(() => {});

      return {
        success: transcript.length > 0,
        transcript,
        durationMs,
        languageCode: result.language_code || lang,
      };
    } catch (err: any) {
      const elapsedMs = Date.now() - startTime;
      const isCanceled =
        requestController.signal.aborted ||
        err?.name === 'AbortError' ||
        String(err?.message || '').toLowerCase().includes('canceled') ||
        String(err?.message || '').toLowerCase().includes('aborted');

      if (isCanceled) {
        console.warn(`[SarvamVoice] STT request canceled or timed out after ${elapsedMs}ms: ${targetUrl}`);
        return {
          success: false,
          transcript: '',
          durationMs,
          error: 'Voice transcription timed out or was cancelled. Please check backend connection.',
        };
      }

      console.warn(`[SarvamVoice] Network error after ${elapsedMs}ms reaching ${targetUrl}:`, err?.message || err);
      return {
        success: false,
        transcript: '',
        durationMs,
        error: `Could not reach backend at ${targetUrl}. (${err?.message || 'Network error'})`,
      };
    }
  }

  /**
   * Cancels the active recording session immediately without transcribing.
   */
  public static cancelRecording(): void {
    if (this.abortController) {
      this.abortController.abort();
      this.abortController = null;
    }
    if (this.recorder) {
      try {
        this.recorder.stop();
      } catch {}
      this.recorder = null;
    }
    this.isRecordingActive = false;
    this.recordingStartTime = 0;
  }

  public static isRecording(): boolean {
    return this.isRecordingActive;
  }
}
