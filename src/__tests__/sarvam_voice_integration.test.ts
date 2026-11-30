// Nishan — Sarvam Voice Integration Test Suite
// Verifies:
//   1. SarvamVoiceProvider (saaras:v3) recording lifecycle, permissions, and STT payload
//   2. SarvamTtsProvider (bulbul:v3) synthesis, playback, deduplication, and fallback
//   3. Voice provider switching in useAppStore
//   4. Document execution pipeline with evidence alignment (Apex Blood & Priya Bill)
//   5. Multilingual spoken feedback and medical safety guardrails

declare const global: any;

import { SarvamVoiceProvider } from '../providers/SarvamVoiceProvider';
import { SarvamTtsProvider } from '../providers/SarvamTtsProvider';
import { useAppStore } from '../store/appStore';
import { parseCommand } from '../engine/parser';
import { validate, getDrawFindings, getRefuseFindings } from '../engine/validator';
import { SAMPLE_APEX_BLOOD, SAMPLE_PRIYA_BILL } from '../data/sampleDocuments';
import * as Speech from 'expo-speech';
import * as FileSystem from 'expo-file-system/legacy';
import { AudioModule, createAudioPlayer } from 'expo-audio';

// Mock expo-audio
jest.mock('expo-audio', () => {
  const mockRecord = jest.fn();
  const mockPrepare = jest.fn().mockResolvedValue(undefined);
  const mockStop = jest.fn().mockResolvedValue(undefined);

  class MockAudioRecorder {
    uri = 'file:///cache/mock_recording.wav';
    record = mockRecord;
    prepareToRecordAsync = mockPrepare;
    stop = mockStop;
  }

  const mockPlayer = {
    play: jest.fn(),
    pause: jest.fn(),
    release: jest.fn(),
  };

  return {
    AudioModule: {
      AudioRecorder: MockAudioRecorder,
      requestRecordingPermissionsAsync: jest.fn().mockResolvedValue({ granted: true, status: 'granted' }),
      setAudioModeAsync: jest.fn().mockResolvedValue(undefined),
    },
    RecordingPresets: {
      HIGH_QUALITY: { sampleRate: 16000 },
    },
    requestRecordingPermissionsAsync: jest.fn().mockResolvedValue({ granted: true, status: 'granted' }),
    setAudioModeAsync: jest.fn().mockResolvedValue(undefined),
    createAudioPlayer: jest.fn(() => mockPlayer),
  };
});

// Mock expo-file-system/legacy
jest.mock('expo-file-system/legacy', () => ({
  cacheDirectory: 'file:///mock_cache/',
  EncodingType: {
    Base64: 'base64',
  },
  readAsStringAsync: jest.fn().mockResolvedValue('UklGRiQAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA='),
  getInfoAsync: jest.fn().mockResolvedValue({ exists: true, size: 1024 }),
  writeAsStringAsync: jest.fn().mockResolvedValue(undefined),
  deleteAsync: jest.fn().mockResolvedValue(undefined),
}));

// Mock expo-speech
jest.mock('expo-speech', () => ({
  speak: jest.fn(),
  stop: jest.fn(),
}));

describe('Nishan — Sarvam Voice Integration', () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    jest.clearAllMocks();
    SarvamVoiceProvider.cancelRecording();
    useAppStore.setState({
      voiceProvider: 'sarvam',
      backendUrl: 'http://192.168.29.180:5001',
      ttsEnabled: true,
      lang: 'en-IN',
      preferredVoiceLang: 'en-IN',
      preferredTtsLang: 'en-IN',
    });
  });

  afterEach(() => {
    SarvamVoiceProvider.cancelRecording();
  });

  afterAll(() => {
    global.fetch = originalFetch;
  });

  describe('1. SarvamVoiceProvider (saaras:v3 STT)', () => {
    it('isAvailable returns true when AudioModule.AudioRecorder exists', () => {
      expect(SarvamVoiceProvider.isAvailable()).toBe(true);
    });

    it('requests microphone permissions correctly', async () => {
      const granted = await SarvamVoiceProvider.requestPermission();
      expect(granted).toBe(true);
      expect(AudioModule.requestRecordingPermissionsAsync).toHaveBeenCalled();
    });

    it('starts an active recording session when permissions are granted', async () => {
      const res = await SarvamVoiceProvider.startRecording();
      expect(res.success).toBe(true);
      expect(SarvamVoiceProvider.isRecording()).toBe(true);
    });

    it('reports permissionDenied when permission is not granted', async () => {
      (AudioModule.requestRecordingPermissionsAsync as jest.Mock).mockResolvedValueOnce({
        granted: false,
        status: 'denied',
      });
      const res = await SarvamVoiceProvider.startRecording();
      expect(res.success).toBe(false);
      expect(res.permissionDenied).toBe(true);
      expect(SarvamVoiceProvider.isRecording()).toBe(false);
    });

    it('cancels active recording immediately', async () => {
      await SarvamVoiceProvider.startRecording();
      expect(SarvamVoiceProvider.isRecording()).toBe(true);
      SarvamVoiceProvider.cancelRecording();
      expect(SarvamVoiceProvider.isRecording()).toBe(false);
    });

    it('rejects recordings shorter than 600ms as tooShort', async () => {
      await SarvamVoiceProvider.startRecording();
      // Instantly stop
      const res = await SarvamVoiceProvider.stopAndTranscribe('http://192.168.29.180:5001', 'en-IN');
      expect(res.tooShort).toBe(true);
      expect(res.success).toBe(false);
      expect(SarvamVoiceProvider.isRecording()).toBe(false);
    });

    it('sends base64 audio to POST /api/sarvam/stt with saaras:v3 model', async () => {
      await SarvamVoiceProvider.startRecording();

      // Simulate 1 second recording duration
      (SarvamVoiceProvider as any).recordingStartTime = Date.now() - 1200;

      const mockResponse = {
        transcript: 'Highlight values outside reference range',
        language_code: 'en-IN',
        model: 'saaras:v3',
      };

      global.fetch = jest.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => mockResponse,
      } as any);

      const res = await SarvamVoiceProvider.stopAndTranscribe('http://192.168.29.180:5001', 'en-IN');

      expect(res.success).toBe(true);
      expect(res.transcript).toBe('Highlight values outside reference range');
      expect(global.fetch).toHaveBeenCalledWith(
        'http://192.168.29.180:5001/api/sarvam/stt',
        expect.objectContaining({
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: expect.stringContaining('"model":"saaras:v3"'),
        })
      );
      expect(FileSystem.deleteAsync).toHaveBeenCalled();
    });

    it('handles backend STT error gracefully', async () => {
      await SarvamVoiceProvider.startRecording();
      (SarvamVoiceProvider as any).recordingStartTime = Date.now() - 1200;

      global.fetch = jest.fn().mockResolvedValue({
        ok: false,
        status: 500,
        json: async () => ({ error: 'Sarvam API internal error' }),
      } as any);

      const res = await SarvamVoiceProvider.stopAndTranscribe('http://192.168.29.180:5001', 'en-IN');
      expect(res.success).toBe(false);
      expect(res.error).toContain('Sarvam API internal error');
    });
  });

  describe('2. SarvamTtsProvider (bulbul:v3 TTS)', () => {
    it('stops active audio player and native speech when stop() is called', async () => {
      await SarvamTtsProvider.stop();
      expect(Speech.stop).toHaveBeenCalled();
    });

    it('sends POST /api/sarvam/tts with bulbul:v3 and plays returned audio', async () => {
      const mockTtsResponse = {
        success: true,
        audios: ['UklGRiQAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA='],
        model: 'bulbul:v3',
        speaker: 'kavya',
      };

      global.fetch = jest.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => mockTtsResponse,
      } as any);

      const success = await SarvamTtsProvider.speak(
        '4 items have been highlighted.',
        'en-IN',
        'http://192.168.29.180:5001'
      );

      expect(success).toBe(true);
      expect(global.fetch).toHaveBeenCalledWith(
        'http://192.168.29.180:5001/api/sarvam/tts',
        expect.objectContaining({
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: expect.stringContaining('"model":"bulbul:v3"'),
        })
      );
      expect(FileSystem.writeAsStringAsync).toHaveBeenCalled();
      expect(createAudioPlayer).toHaveBeenCalled();
    });

    it('falls back to expo-speech when backend TTS fails', async () => {
      global.fetch = jest.fn().mockRejectedValue(new Error('Network request failed'));

      const success = await SarvamTtsProvider.speak(
        'Diagnostic Imaging: 2000',
        'en-IN',
        'http://192.168.29.180:5001'
      );

      expect(success).toBe(false);
      expect(Speech.speak).toHaveBeenCalledWith(
        'Diagnostic Imaging: 2000',
        expect.objectContaining({ language: 'en' })
      );
    });

    it('falls back to expo-speech with correct locale for Hindi and Tamil', async () => {
      global.fetch = jest.fn().mockResolvedValue({
        ok: false,
        status: 503,
        json: async () => ({ error: 'Service Unavailable' }),
      } as any);

      await SarvamTtsProvider.speak('4 items check karne ke liye mile.', 'hi-IN', 'http://192.168.29.180:5001');
      expect(Speech.speak).toHaveBeenCalledWith(
        '4 items check karne ke liye mile.',
        expect.objectContaining({ language: 'hi' })
      );

      await SarvamTtsProvider.speak('4 vishayangalai sari paarkka vendum.', 'ta-IN', 'http://192.168.29.180:5001');
      expect(Speech.speak).toHaveBeenCalledWith(
        '4 vishayangalai sari paarkka vendum.',
        expect.objectContaining({ language: 'ta' })
      );
    });
  });

  describe('3. Voice Provider Architecture & Store Settings', () => {
    it('initializes with Sarvam as the default built-in voice provider', () => {
      const state = useAppStore.getState();
      expect(state.voiceProvider).toBe('sarvam');
      expect(state.backendUrl).toBe('http://192.168.29.180:5001');
      expect(state.ttsEnabled).toBe(true);
    });

    it('allows switching between sarvam, wispr_flow, and manual modes', () => {
      const { setVoiceProvider } = useAppStore.getState();

      setVoiceProvider('wispr_flow');
      expect(useAppStore.getState().voiceProvider).toBe('wispr_flow');

      setVoiceProvider('manual');
      expect(useAppStore.getState().voiceProvider).toBe('manual');

      setVoiceProvider('sarvam');
      expect(useAppStore.getState().voiceProvider).toBe('sarvam');
    });

    it('allows updating backend URL and toggling TTS', () => {
      const { setBackendUrl, setTtsEnabled } = useAppStore.getState();

      setBackendUrl('http://192.168.1.100:5001');
      expect(useAppStore.getState().backendUrl).toBe('http://192.168.1.100:5001');

      setTtsEnabled(false);
      expect(useAppStore.getState().ttsEnabled).toBe(false);
    });
  });

  describe('4. Document Evidence Alignment via Voice Instructions', () => {
    it('executes transcribed instruction "Highlight abnormal values" on Apex Blood Report', () => {
      const apexTokens = SAMPLE_APEX_BLOOD.allRows.flatMap((r) => r.tokens.map((t) => t.text));
      const parsed = parseCommand('Highlight abnormal values', apexTokens);

      const result = validate(
        parsed,
        SAMPLE_APEX_BLOOD.labRows,
        [],
        SAMPLE_APEX_BLOOD.allRows,
        'en-IN',
        'blood_report'
      );

      const draws = getDrawFindings(result);
      expect(draws.length).toBe(4);

      // Verify all 4 abnormal findings match expected test rows
      const names = draws.map((d) => d.label);
      expect(names).toContain('Hemoglobin');
      expect(names).toContain('Fasting Blood Glucose');
      expect(names).toContain('HbA1c');
      expect(names).toContain('Total Cholesterol');

      // Verify normal rows are NOT highlighted
      expect(names).not.toContain('Platelet Count');
      expect(names).not.toContain('WBC Count');
      expect(names).not.toContain('Serum Creatinine');
    });

    it('executes transcribed instruction "Charges above 1500" on Priya Hospital Bill', () => {
      const priyaTokens = SAMPLE_PRIYA_BILL.allRows.flatMap((r) => r.tokens.map((t) => t.text));
      const parsed = parseCommand('Charges above 1500', priyaTokens);

      const result = validate(
        parsed,
        [],
        SAMPLE_PRIYA_BILL.billingRows,
        SAMPLE_PRIYA_BILL.allRows,
        'en-IN',
        'hospital_bill'
      );

      const draws = getDrawFindings(result);
      // Room (3000), Lab (1800), Diagnostic (2000), Diagnostic (2000)
      expect(draws.length).toBe(4);

      const highlightedLabels = draws.map((d) => d.label);
      expect(highlightedLabels).toContain('Room Charges');
      expect(highlightedLabels).toContain('Laboratory Services');
      expect(highlightedLabels.filter((l) => l === 'Diagnostic Imaging').length).toBe(2);

      // Verify rows <= 1500 and Total are excluded
      expect(highlightedLabels).not.toContain('Consultation');
      expect(highlightedLabels).not.toContain('Pharmacy');
      expect(highlightedLabels).not.toContain('Nursing Care');
      expect(highlightedLabels).not.toContain('Total');
    });

    it('triggers medical safety guardrail refusal for prescription/treatment queries', () => {
      const apexTokens = SAMPLE_APEX_BLOOD.allRows.flatMap((r) => r.tokens.map((t) => t.text));
      const parsed = parseCommand('What medicine should I take for low hemoglobin?', apexTokens);

      const result = validate(
        parsed,
        SAMPLE_APEX_BLOOD.labRows,
        [],
        SAMPLE_APEX_BLOOD.allRows,
        'en-IN',
        'blood_report'
      );

      expect(result.refuseCount).toBe(1);
      const refuses = getRefuseFindings(result);
      expect(refuses.length).toBe(1);
      expect(refuses[0].refusalMessage).toContain('cannot recommend medicines or treatment');
      expect(getDrawFindings(result).length).toBe(0);
    });
  });
});
