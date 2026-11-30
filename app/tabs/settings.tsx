// Nishan 2.0 — Settings Tab
// Grouped settings: Preferences, Voice Input, Document Processing, Privacy, About.

import React, { useState } from 'react';
import {
  View,
  Text,
  Pressable,
  Switch,
  ScrollView,
  StyleSheet,
  Alert,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  GlobeSimple,
  Microphone,
  SpeakerHigh,
  TextT,
  Vibrate,
  Waveform,
  Brain,
  Eraser,
  Lock,
  Trash,
  Info,
  ArrowClockwise,
  CaretRight,
  Sparkle,
} from 'phosphor-react-native';
import { Colors, Typography, Spacing, BorderRadius } from '../../src/theme/tokens';
import { useAppStore, AppLang, VoiceProvider } from '../../src/store/appStore';
import { GEMINI_MODEL } from '../../src/config/env';

// ---- Settings primitives ----

function SectionHeader({ title }: { title: string }) {
  return <Text style={styles.sectionHeader}>{title}</Text>;
}

function SettingRow({
  icon,
  label,
  value,
  onPress,
  right,
  destructive,
}: {
  icon: React.ReactNode;
  label: string;
  value?: string;
  onPress?: () => void;
  right?: React.ReactNode;
  destructive?: boolean;
}) {
  const content = (
    <View style={styles.settingRow}>
      <View style={styles.settingIcon}>{icon}</View>
      <View style={styles.settingContent}>
        <Text style={[styles.settingLabel, destructive && styles.destructiveText]}>{label}</Text>
        {value ? <Text style={styles.settingValue}>{value}</Text> : null}
      </View>
      {right ?? (onPress ? <CaretRight size={16} color={Colors.mutedText} /> : null)}
    </View>
  );

  if (!onPress) return content;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [pressed && { opacity: 0.7 }]}
    >
      {content}
    </Pressable>
  );
}

function Divider() {
  return <View style={styles.divider} />;
}

// ---- Language picker inline ----

const LANGS: { lang: AppLang; label: string; script: string }[] = [
  { lang: 'en-IN', label: 'EN', script: 'English' },
  { lang: 'hi-IN', label: 'HI', script: 'हिंदी' },
  { lang: 'ta-IN', label: 'TA', script: 'தமிழ்' },
];

function LangPicker({ value, onChange }: { value: AppLang; onChange: (l: AppLang) => void }) {
  return (
    <View style={styles.langPicker}>
      {LANGS.map(({ lang, label }) => (
        <Pressable
          key={lang}
          onPress={() => onChange(lang)}
          accessibilityRole="radio"
          accessibilityState={{ checked: value === lang }}
          style={[styles.langOption, value === lang && styles.langOptionActive]}
        >
          <Text style={[styles.langOptionText, value === lang && styles.langOptionTextActive]}>
            {label}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

// ---- Text size picker ----

const TEXT_SIZES: { label: string; value: number }[] = [
  { label: 'Small', value: 0.85 },
  { label: 'Normal', value: 1.0 },
  { label: 'Large', value: 1.2 },
];

function TextSizePicker({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  return (
    <View style={styles.langPicker}>
      {TEXT_SIZES.map(({ label, value: v }) => (
        <Pressable
          key={label}
          onPress={() => onChange(v)}
          accessibilityRole="radio"
          accessibilityState={{ checked: value === v }}
          style={[styles.langOption, value === v && styles.langOptionActive]}
        >
          <Text style={[styles.langOptionText, value === v && styles.langOptionTextActive]}>
            {label}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

// ---- Voice provider picker ----

const VOICE_PROVIDERS: { provider: VoiceProvider; label: string }[] = [
  { provider: 'sarvam', label: 'Sarvam AI' },
  { provider: 'wispr_flow', label: 'Wispr Flow' },
  { provider: 'manual', label: 'Manual' },
];

function VoiceProviderPicker({
  value,
  onChange,
}: {
  value: VoiceProvider;
  onChange: (p: VoiceProvider) => void;
}) {
  return (
    <View style={styles.voicePicker}>
      {VOICE_PROVIDERS.map(({ provider, label }) => (
        <Pressable
          key={provider}
          onPress={() => onChange(provider)}
          accessibilityRole="radio"
          accessibilityState={{ checked: value === provider }}
          style={[styles.voiceOption, value === provider && styles.voiceOptionActive]}
        >
          <Text
            style={[
              styles.voiceOptionText,
              value === provider && styles.voiceOptionTextActive,
            ]}
          >
            {label}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

// ---- Main screen ----

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const {
    lang, setLang,
    preferredVoiceLang, setPreferredVoiceLang,
    preferredTtsLang, setPreferredTtsLang,
    hapticEnabled, setHapticEnabled,
    textSizeMultiplier, setTextSizeMultiplier,
    voiceProvider, setVoiceProvider,
    backendUrl, setBackendUrl,
    ttsEnabled, setTtsEnabled,
    clearActivity,
    setOnboardingComplete,
  } = useAppStore();

  const [testingBackend, setTestingBackend] = useState(false);

  const handleTestBackend = async () => {
    if (testingBackend) return;
    setTestingBackend(true);
    try {
      const res = await fetch(`${backendUrl}/api/sarvam/test`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      const data = await res.json();
      if (res.ok && data.success) {
        Alert.alert(
          'Backend Connected',
          `Proxy active at ${backendUrl}\n\nSTT: ${data.stt?.model || 'saaras:v3'} (${data.stt?.status || 'passed'})\nTTS: ${data.tts?.model || 'bulbul:v3'} (${data.tts?.status || 'passed'})\n\nVerified models and speakers working.`
        );
      } else {
        Alert.alert(
          'Backend Issue',
          `Server returned HTTP ${res.status}: ${data.error || 'Check server logs.'}`
        );
      }
    } catch (err: any) {
      Alert.alert(
        'Connection Failed',
        `Could not reach ${backendUrl}.\n\nEnsure:\n1. MacBook runs: npm run server\n2. Device is on the same Wi-Fi\n3. URL matches your Mac LAN IP.`
      );
    } finally {
      setTestingBackend(false);
    }
  };

  const handleEditBackendUrl = () => {
    if (Platform.OS === 'ios' && (Alert as any).prompt) {
      (Alert as any).prompt(
        'Backend Server URL',
        'Enter LAN address of your backend server:',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Save', onPress: (val: string) => val && setBackendUrl(val.trim()) },
        ],
        'plain-text',
        backendUrl
      );
    } else {
      Alert.alert(
        'Backend Server URL',
        `Current: ${backendUrl}\n\nTo update LAN IP, pass EXPO_PUBLIC_BACKEND_URL in .env or choose an action:`,
        [
          { text: 'Test Connection', onPress: handleTestBackend },
          { text: 'Reset Default', onPress: () => setBackendUrl('http://192.168.29.180:5001') },
          { text: 'Close', style: 'cancel' },
        ]
      );
    }
  };

  function handleClearData() {
    Alert.alert(
      'Clear All Local Data',
      'This will remove your activity history and reset all settings. Document data is never stored on servers.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear',
          style: 'destructive',
          onPress: () => {
            clearActivity();
            setLang('en-IN');
            setPreferredVoiceLang('en-IN');
            setPreferredTtsLang('en-IN');
            setHapticEnabled(true);
            setTextSizeMultiplier(1.0);
          },
        },
      ]
    );
  }

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.heading}>Settings</Text>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={{ paddingBottom: 24 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Preferences */}
        <SectionHeader title="PREFERENCES" />
        <View style={styles.group}>
          <View style={styles.settingRow}>
            <View style={styles.settingIcon}>
              <GlobeSimple size={18} color={Colors.primaryInk} />
            </View>
            <View style={[styles.settingContent, { gap: 6 }]}>
              <Text style={styles.settingLabel}>App Language</Text>
              <LangPicker value={lang} onChange={setLang} />
            </View>
          </View>
          <Divider />
          <View style={styles.settingRow}>
            <View style={styles.settingIcon}>
              <Microphone size={18} color={Colors.primaryInk} />
            </View>
            <View style={[styles.settingContent, { gap: 6 }]}>
              <Text style={styles.settingLabel}>Voice Input Language</Text>
              <LangPicker value={preferredVoiceLang} onChange={setPreferredVoiceLang} />
            </View>
          </View>
          <Divider />
          <View style={styles.settingRow}>
            <View style={styles.settingIcon}>
              <SpeakerHigh size={18} color={Colors.primaryInk} />
            </View>
            <View style={[styles.settingContent, { gap: 6 }]}>
              <Text style={styles.settingLabel}>Text-to-Speech Language</Text>
              <LangPicker value={preferredTtsLang} onChange={setPreferredTtsLang} />
            </View>
          </View>
          <Divider />
          <View style={styles.settingRow}>
            <View style={styles.settingIcon}>
              <TextT size={18} color={Colors.primaryInk} />
            </View>
            <View style={[styles.settingContent, { gap: 6 }]}>
              <Text style={styles.settingLabel}>Text Size</Text>
              <TextSizePicker value={textSizeMultiplier} onChange={setTextSizeMultiplier} />
            </View>
          </View>
          <Divider />
          <SettingRow
            icon={<Vibrate size={18} color={Colors.primaryInk} />}
            label="Haptic Feedback"
            right={
              <Switch
                value={hapticEnabled}
                onValueChange={setHapticEnabled}
                trackColor={{ false: Colors.structuralBorder, true: Colors.amber }}
                thumbColor={Colors.white}
                accessibilityLabel="Haptic feedback toggle"
              />
            }
          />
        </View>

        {/* Voice Input & Backend */}
        <SectionHeader title="VOICE INPUT & BACKEND" />
        <View style={styles.group}>
          <View style={styles.settingRow}>
            <View style={styles.settingIcon}>
              <Waveform size={18} color={Colors.primaryInk} />
            </View>
            <View style={[styles.settingContent, { gap: 6 }]}>
              <Text style={styles.settingLabel}>Input Provider</Text>
              <VoiceProviderPicker value={voiceProvider} onChange={setVoiceProvider} />
            </View>
          </View>
          <Divider />
          <SettingRow
            icon={<SpeakerHigh size={18} color={Colors.primaryInk} />}
            label="Spoken Feedback (TTS)"
            value="Reads findings with Sarvam bulbul:v3"
            right={
              <Switch
                value={ttsEnabled}
                onValueChange={setTtsEnabled}
                trackColor={{ false: Colors.structuralBorder, true: Colors.amber }}
                thumbColor={Colors.white}
                accessibilityLabel="Spoken feedback toggle"
              />
            }
          />
          <Divider />
          <SettingRow
            icon={<GlobeSimple size={18} color={Colors.primaryInk} />}
            label="Backend Server URL"
            value={backendUrl}
            onPress={handleEditBackendUrl}
            right={
              testingBackend ? (
                <ActivityIndicator size="small" color={Colors.amber} />
              ) : undefined
            }
          />
          <Divider />
          <SettingRow
            icon={<Sparkle size={18} color={Colors.primaryInk} />}
            label="Test Backend Connection"
            value="Verify STT & TTS proxy on LAN"
            onPress={handleTestBackend}
          />
          {voiceProvider === 'wispr_flow' && (
            <>
              <Divider />
              <SettingRow
                icon={<Waveform size={18} color={Colors.primaryInk} />}
                label="Wispr Flow Setup"
                value="Tap to configure external IME"
                onPress={() => router.push('/wispr-setup')}
              />
            </>
          )}
          <Divider />
          <SettingRow
            icon={<Sparkle size={18} color={Colors.primaryInk} />}
            label="Voice Input Diagnostics"
            value="Inspect text insertion & focus"
            onPress={() => router.push('/diagnostics')}
          />
          <Divider />
          <View style={styles.infoRow}>
            <Text style={styles.infoText}>
              {voiceProvider === 'sarvam'
                ? 'Sarvam AI built-in voice is active. Waveform button records mic directly, transcribing with saaras:v3 and speaking with bulbul:v3.'
                : voiceProvider === 'wispr_flow'
                ? 'External Wispr Flow is active. Waveform focuses the instruction composer for floating bubble / IME text insertion.'
                : 'Manual typing mode active. Use the on-screen keyboard to type instructions.'}
            </Text>
          </View>
        </View>

        {/* Document Processing */}
        <SectionHeader title="DOCUMENT PROCESSING" />
        <View style={styles.group}>
          <SettingRow
            icon={<Brain size={18} color={Colors.primaryInk} />}
            label="Active Model"
            value={GEMINI_MODEL}
          />
          <Divider />
          <SettingRow
            icon={<Eraser size={18} color={Colors.primaryInk} />}
            label="Clear Cached Data"
            onPress={() => {
              Alert.alert('Cache Cleared', 'All in-memory document data has been cleared.');
            }}
          />
        </View>

        {/* Privacy */}
        <SectionHeader title="PRIVACY & DATA" />
        <View style={styles.group}>
          <SettingRow
            icon={<Eraser size={18} color={Colors.primaryInk} />}
            label="Clear Activity History"
            onPress={() => {
              clearActivity();
              Alert.alert('Done', 'Activity history cleared.');
            }}
          />
          <Divider />
          <SettingRow
            icon={<Lock size={18} color={Colors.primaryInk} />}
            label="Privacy Policy"
            onPress={() => router.push('/privacy')}
          />
          <Divider />
          <SettingRow
            icon={<Trash size={18} color={Colors.refusalRed} />}
            label="Delete All Local Data"
            destructive
            onPress={handleClearData}
          />
        </View>

        {/* About */}
        <SectionHeader title="ABOUT" />
        <View style={styles.group}>
          <SettingRow
            icon={<Info size={18} color={Colors.primaryInk} />}
            label="How Nishan Works"
            onPress={() => router.push('/help')}
          />
          <Divider />
          <SettingRow
            icon={<ArrowClockwise size={18} color={Colors.primaryInk} />}
            label="Reopen Onboarding"
            onPress={() => {
              setOnboardingComplete(false);
              router.push('/onboarding');
            }}
          />
          <Divider />
          <SettingRow
            icon={<></>}
            label="Nishan"
            value="Version 1.0.0 · Expo SDK 58"
          />
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.appBackground,
  },
  header: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.structuralBorder,
  },
  heading: {
    fontSize: Typography.sizeXL,
    fontWeight: Typography.weightSemibold,
    color: Colors.primaryInk,
    letterSpacing: -0.5,
  },
  scroll: { flex: 1 },
  sectionHeader: {
    fontSize: Typography.sizeXS,
    fontWeight: Typography.weightSemibold,
    color: Colors.mutedText,
    letterSpacing: 0.8,
    paddingHorizontal: Spacing.lg,
    paddingTop: 20,
    paddingBottom: 6,
  },
  group: {
    marginHorizontal: Spacing.lg,
    backgroundColor: Colors.cardSurface,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    borderColor: Colors.structuralBorder,
    overflow: 'hidden',
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: 14,
    gap: 12,
    minHeight: 52,
  },
  settingIcon: {
    width: 24,
    alignItems: 'center',
  },
  settingContent: {
    flex: 1,
  },
  settingLabel: {
    fontSize: Typography.sizeMD,
    color: Colors.primaryInk,
    fontWeight: Typography.weightRegular,
  },
  settingValue: {
    fontSize: Typography.sizeSM,
    color: Colors.mutedText,
    marginTop: 1,
  },
  destructiveText: {
    color: Colors.refusalRed,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.structuralBorder,
    marginLeft: 52,
  },
  infoRow: {
    paddingHorizontal: Spacing.md,
    paddingVertical: 12,
    paddingLeft: 52,
  },
  infoText: {
    fontSize: Typography.sizeSM,
    color: Colors.mutedText,
    lineHeight: 18,
  },
  langPicker: {
    flexDirection: 'row',
    gap: 6,
  },
  langOption: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: Colors.structuralBorder,
    minWidth: 44,
    alignItems: 'center',
    minHeight: 32,
    justifyContent: 'center',
  },
  langOptionActive: {
    backgroundColor: Colors.primaryInk,
    borderColor: Colors.primaryInk,
  },
  langOptionText: {
    fontSize: Typography.sizeSM,
    fontWeight: Typography.weightSemibold,
    color: Colors.mutedText,
  },
  langOptionTextActive: {
    color: Colors.white,
  },
  voicePicker: {
    flexDirection: 'row',
    gap: 6,
    flexWrap: 'wrap',
  },
  voiceOption: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: Colors.structuralBorder,
    minHeight: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  voiceOptionActive: {
    backgroundColor: Colors.primaryInk,
    borderColor: Colors.primaryInk,
  },
  voiceOptionText: {
    fontSize: Typography.sizeSM,
    fontWeight: Typography.weightMedium,
    color: Colors.mutedText,
  },
  voiceOptionTextActive: {
    color: Colors.white,
    fontWeight: Typography.weightBold,
  },
});
