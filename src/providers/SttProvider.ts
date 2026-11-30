// Nishan Speech-To-Text Provider
// Migrated to expo-audio with live Wispr / Gemini Flash STT and Metro logging

import * as FileSystem from 'expo-file-system/legacy';
import {
  HAS_WISPR_KEY,
  WISPR_ENDPOINT,
  WISPR_API_KEY,
  HAS_GEMINI_KEY,
  GEMINI_API_KEY,
  GEMINI_STT_ENDPOINT,
  HAS_STT_KEY,
} from '../config/env';

// Lazily load expo-audio to prevent native module access before React Native runtime is ready
let _sttAudioModule: any = null;
let _sttRecordingPresets: any = null;
let _sttRequestRecordingPermissionsAsync: any = null;
let _sttSetAudioModeAsync: any = null;

function getSttAudioModule() {
  if (!_sttAudioModule) {
    try {
      const expoAudio = require('expo-audio');
      _sttAudioModule = expoAudio.AudioModule;
      _sttRecordingPresets = expoAudio.RecordingPresets;
      _sttRequestRecordingPermissionsAsync = expoAudio.requestRecordingPermissionsAsync;
      _sttSetAudioModeAsync = expoAudio.setAudioModeAsync;
    } catch (err) {
      console.warn('[STT] Failed to lazily load expo-audio module:', err);
      return null;
    }
  }
  return {
    AudioModule: _sttAudioModule,
    RecordingPresets: _sttRecordingPresets,
    requestRecordingPermissionsAsync: _sttRequestRecordingPermissionsAsync,
    setAudioModeAsync: _sttSetAudioModeAsync,
  };
}

export interface SttResult {
  transcript: string;
  isFallback: boolean;
  durationMs: number;
  tooShort?: boolean;
  noKey?: boolean;
  error?: string;
  errorCode?: 'no_key' | 'auth_error' | 'model_not_found' | 'quota_exceeded' | 'stt_error';
}

export class SttProvider {
  private static recorder: any = null;
  private static recordingStartTime: number = 0;

  /**
   * Safely checks if native audio recording is available in current environment.
   */
  public static isAvailable(): boolean {
    try {
      const audio = getSttAudioModule();
      return Boolean(audio && audio.AudioModule && audio.AudioModule.AudioRecorder);
    } catch {
      return false;
    }
  }

  /**
   * Requests audio recording permissions safely and logs status.
   */
  public static async requestPermission(): Promise<boolean> {
    try {
      console.log('[STT] Requesting microphone permission via AudioModule...');
      const audio = getSttAudioModule();
      if (!audio) return false;
      const { AudioModule, requestRecordingPermissionsAsync } = audio;
      if (AudioModule && typeof AudioModule.requestRecordingPermissionsAsync === 'function') {
        const res = await AudioModule.requestRecordingPermissionsAsync();
        console.log('[STT] AudioModule.requestRecordingPermissionsAsync response:', res);
        return res?.granted === true || res?.status === 'granted';
      }
      if (typeof requestRecordingPermissionsAsync === 'function') {
        const res = await requestRecordingPermissionsAsync();
        console.log('[STT] requestRecordingPermissionsAsync fallback response:', res);
        return res?.granted === true || res?.status === 'granted';
      }
      console.warn('[STT] No permission request function available on AudioModule');
      return false;
    } catch (err) {
      console.error('[STT] Error requesting microphone permissions:', err);
      return false;
    }
  }

  /**
   * Starts an audio recording session with expo-audio.
   * Configures audio mode, prepares recorder, and calls recorder.record().
   */
  public static async startRecording(
    onMetering?: (metering: number) => void
  ): Promise<{ success: boolean; permissionDenied?: boolean }> {
    try {
      console.log('[STT] startRecording initiated');

      if (!this.isAvailable()) {
        console.warn('[STT] AudioModule is unavailable in this environment');
        return { success: false };
      }

      const hasPermission = await this.requestPermission();
      if (!hasPermission) {
        console.warn('[STT] Microphone permission was not granted by user');
        return { success: false, permissionDenied: true };
      }

      const audio = getSttAudioModule();
      if (!audio || !audio.AudioModule) {
        console.warn('[STT] AudioModule is unavailable in this environment');
        return { success: false };
      }
      const { AudioModule, RecordingPresets, setAudioModeAsync } = audio;

      // Configure audio session mode before recording
      try {
        console.log('[STT] Calling AudioModule.setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true })');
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
        console.warn('[STT] setAudioModeAsync notice:', modeErr);
      }

      // Stop & clean up previous recorder if any
      if (this.recorder) {
        try {
          console.log('[STT] Cleaning up prior active recorder');
          await this.recorder.stop();
        } catch (cleanupErr) {
          console.warn('[STT] Cleanup notice:', cleanupErr);
        }
        this.recorder = null;
      }

      // Initialize AudioRecorder with HIGH_QUALITY preset
      console.log('[STT] Creating AudioRecorder with RecordingPresets.HIGH_QUALITY');
      const preset = RecordingPresets?.HIGH_QUALITY || {};
      const recorder = new AudioModule.AudioRecorder(preset);

      // Call prepareToRecordAsync() before record()
      console.log('[STT] Calling recorder.prepareToRecordAsync()...');
      await recorder.prepareToRecordAsync();

      // Start recording
      console.log('[STT] Calling recorder.record()...');
      recorder.record();

      this.recorder = recorder;
      this.recordingStartTime = Date.now();
      console.log('[STT] Audio recording actively recording at timestamp:', this.recordingStartTime);
      return { success: true };
    } catch (err) {
      console.error('[STT] Failed to start audio recording:', err);
      this.recorder = null;
      return { success: false };
    }
  }

  /**
   * Stops recording and transcribes audio via Wispr Flow, Gemini 2.5 Flash, or local fallback.
   */
  public static async stopAndTranscribe(): Promise<SttResult> {
    const durationMs = this.recordingStartTime > 0 ? Date.now() - this.recordingStartTime : 0;
    console.log('[STT] stopAndTranscribe called. Elapsed duration:', durationMs, 'ms');

    if (!this.recorder) {
      console.warn('[STT] No recorder instance found on stopAndTranscribe');
      return { transcript: '', isFallback: true, durationMs };
    }

    let uri: string | null = null;
    try {
      console.log('[STT] Stopping audio recorder...');
      await this.recorder.stop();
      uri = this.recorder.uri;
      this.recorder = null;
      console.log('[STT] Recorder stopped successfully. File URI:', uri, 'duration:', durationMs, 'ms');
    } catch (err) {
      console.error('[STT] Error stopping audio recorder:', err);
      this.recorder = null;
    }

    // Reset audio session mode to standard playback
    try {
      const audio = getSttAudioModule();
      if (audio?.AudioModule && typeof audio.AudioModule.setAudioModeAsync === 'function') {
        await audio.AudioModule.setAudioModeAsync({
          allowsRecording: false,
          playsInSilentMode: true,
        });
      }
    } catch {
      // ignore
    }

    // Rejection rule: only reject if actual duration is under 800ms
    if (durationMs < 800) {
      console.log('[STT] Audio duration is under 800ms (' + durationMs + 'ms). Flagged as too short.');
      return { transcript: '', isFallback: true, durationMs, tooShort: true };
    }

    if (!uri) {
      console.warn('[STT] No recorded audio URI found after stopping recorder');
      return { transcript: '', isFallback: true, durationMs };
    }

    // If NO STT API key is set in .env, do NOT falsely say "could not hear audio"
    if (!HAS_STT_KEY) {
      console.log('[STT] Neither EXPO_PUBLIC_WISPR_API_KEY nor EXPO_PUBLIC_GEMINI_API_KEY is configured in .env. Returning noKey flag for keyboard/dictation fallback.');
      return { transcript: '', isFallback: true, durationMs, noKey: true };
    }

    // 1. Wispr Flow API transcription if key configured
    if (HAS_WISPR_KEY) {
      try {
        console.log('[STT] Sending audio to Wispr Flow at', WISPR_ENDPOINT);
        const fileInfo = await FileSystem.getInfoAsync(uri);
        if (fileInfo.exists) {
          const formData = new FormData();
          formData.append('file', {
            uri,
            type: 'audio/m4a',
            name: 'audio.m4a',
          } as any);
          formData.append('model', 'wispr-flow');
          formData.append('language', 'en');

          const response = await fetch(WISPR_ENDPOINT, {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${WISPR_API_KEY}`,
            },
            body: formData,
          });

          if (response.ok) {
            const result = await response.json();
            const text = result.text || result.transcript || '';
            console.log('[STT] Wispr Flow transcription result:', text);
            if (text.trim().length > 0) {
              return { transcript: text.trim(), isFallback: false, durationMs };
            }
          } else {
            const errText = await response.text();
            console.warn('[STT] Wispr Flow API responded with error:', response.status, errText);
          }
        }
      } catch (wisprErr) {
        console.error('[STT] Wispr Flow transcription exception:', wisprErr);
      }
    }

    // 2. Gemini inline audio transcription
    if (HAS_GEMINI_KEY) {
      try {
        console.log('[STT] Checking recorded audio file size at', uri);
        const fileInfo = await FileSystem.getInfoAsync(uri);
        if (!fileInfo.exists || (fileInfo.size !== undefined && fileInfo.size === 0)) {
          console.warn('[STT] Recorded audio file does not exist or has 0 bytes');
          return {
            transcript: '',
            isFallback: true,
            durationMs,
            error: 'Empty audio recording',
            errorCode: 'stt_error',
          };
        }

        console.log('[STT] Reading audio as base64 (file size:', fileInfo.size, 'bytes)...');
        const base64Audio = await FileSystem.readAsStringAsync(uri, {
          encoding: FileSystem.EncodingType.Base64,
        });

        if (!base64Audio || base64Audio.trim().length === 0) {
          console.warn('[STT] Audio base64 string is empty');
          return {
            transcript: '',
            isFallback: true,
            durationMs,
            error: 'Empty audio payload',
            errorCode: 'stt_error',
          };
        }

        // Determine audio mime type dynamically
        let audioMime = 'audio/mp4';
        const lowerUri = uri.toLowerCase();
        if (lowerUri.endsWith('.wav')) {
          audioMime = 'audio/wav';
        } else if (lowerUri.endsWith('.aac')) {
          audioMime = 'audio/aac';
        } else if (lowerUri.endsWith('.mp3')) {
          audioMime = 'audio/mp3';
        } else if (lowerUri.endsWith('.m4a') || lowerUri.endsWith('.mp4')) {
          audioMime = 'audio/mp4';
        }

        console.log(`[STT] Sending ${Math.round(base64Audio.length / 1024)} KB (${audioMime}) to Gemini STT endpoint...`);

        const prompt =
          'You are a verbatim speech-to-text transcriber for medical and billing document queries in India. ' +
          'Transcribe the user\'s spoken audio exactly as spoken. The user may speak Indian English, Hindi, Hinglish, Tamil, or Tanglish. ' +
          'Output ONLY the transcribed query text. Do not include quotes, explanation, punctuation commentary, or markdown formatting.';

        const response = await fetch(GEMINI_STT_ENDPOINT, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': GEMINI_API_KEY,
          },
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  {
                    inlineData: {
                      mimeType: audioMime,
                      data: base64Audio,
                    },
                  },
                  {
                    text: prompt,
                  },
                ],
              },
            ],
            generationConfig: {
              thinkingConfig: {
                thinkingLevel: 'LOW',
              },
            },
          }),
        });

        console.log(`[STT] Gemini STT response status: ${response.status} ${response.statusText}`);

        if (response.ok) {
          const data = await response.json();
          const candidateText =
            data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() ?? '';
          console.log('[STT] Gemini transcription result:', candidateText);
          if (candidateText.length > 0) {
            return { transcript: candidateText, isFallback: false, durationMs };
          }
        } else {
          const errBody = await response.text();
          console.warn('[STT] Gemini API error response:', response.status, errBody);
          let errorCode: 'model_not_found' | 'auth_error' | 'quota_exceeded' | 'stt_error' = 'stt_error';
          if (response.status === 404) {
            errorCode = 'model_not_found';
          } else if (response.status === 401 || response.status === 403) {
            errorCode = 'auth_error';
          } else if (response.status === 429) {
            errorCode = 'quota_exceeded';
          }
          return {
            transcript: '',
            isFallback: true,
            durationMs,
            error: `Gemini STT returned status ${response.status}`,
            errorCode,
          };
        }
      } catch (geminiErr: any) {
        console.error('[STT] Gemini STT exception:', geminiErr);
        return {
          transcript: '',
          isFallback: true,
          durationMs,
          error: String(geminiErr?.message || geminiErr),
          errorCode: 'stt_error',
        };
      }
    }

    console.warn('[STT] Audio was recorded (' + durationMs + 'ms) but STT transcription returned empty.');
    return {
      transcript: '',
      isFallback: true,
      durationMs,
    };
  }

  /**
   * Cancel in-progress recording without transcribing.
   */
  public static async cancelRecording(): Promise<void> {
    if (this.recorder) {
      try {
        console.log('[STT] Cancelling audio recording');
        await this.recorder.stop();
      } catch (err) {
        // ignore
      }
      this.recorder = null;
    }
  }
}
