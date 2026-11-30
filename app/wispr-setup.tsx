// Nishan 2.0 — Wispr Flow Setup Screen
// Explains Wispr Flow integration (Mode A — external focus).
// Mode B not configured (requires approved API access).

import React from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  TextInput,
  StyleSheet,
} from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft, Waveform, CheckCircle, Info, Sparkle } from 'phosphor-react-native';
import { Colors, Typography, Spacing, BorderRadius } from '../src/theme/tokens';

const STEPS = [
  'Install Wispr Flow on your device (available on iOS and Android).',
  'Enable Wispr Flow as your keyboard or as a dictation overlay in your device Accessibility settings.',
  'Open Nishan and tap the dictation input field on the camera screen.',
  'Press your Wispr Flow trigger and speak your instruction naturally.',
  'Nishan receives the transcribed text automatically and processes your document.',
];

export default function WisprSetupScreen() {
  const insets = useSafeAreaInsets();
  const [testText, setTestText] = React.useState('');

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable
          onPress={() => router.back()}
          accessibilityRole="button"
          accessibilityLabel="Go back"
          hitSlop={12}
          style={styles.backBtn}
        >
          <ArrowLeft size={22} color={Colors.primaryInk} />
        </Pressable>
        <Text style={styles.heading}>Wispr Flow Setup</Text>
        <View style={{ width: 46 }} />
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 32 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Mode A badge */}
        <View style={styles.modeBadge}>
          <CheckCircle size={18} color={Colors.successGreen} weight="fill" />
          <Text style={styles.modeBadgeText}>External Wispr Flow (Mode A) — Active</Text>
        </View>

        {/* Intro */}
        <Text style={styles.introText}>
          Wispr Flow lets you dictate natural-language instructions directly into Nishan without typing.
          Mode A uses Wispr Flow as an external keyboard input — no special API access is needed.
        </Text>

        {/* Steps */}
        <Text style={styles.sectionTitle}>How to set up</Text>
        {STEPS.map((step, i) => (
          <View key={i} style={styles.step}>
            <View style={styles.stepNumber}>
              <Text style={styles.stepNumberText}>{i + 1}</Text>
            </View>
            <Text style={styles.stepText}>{step}</Text>
          </View>
        ))}

        {/* Test input */}
        <Text style={styles.sectionTitle}>Test your dictation</Text>
        <Text style={styles.bodyText}>
          Focus the box below and use Wispr Flow to dictate. If your words appear here, the integration
          is working correctly.
        </Text>
        <TextInput
          style={styles.testInput}
          placeholder="Tap here and dictate with Wispr Flow…"
          placeholderTextColor={Colors.mutedText}
          value={testText}
          onChangeText={setTestText}
          multiline={true}
          returnKeyType="done"
          editable={true}
          showSoftInputOnFocus={true}
          keyboardType="default"
          secureTextEntry={false}
          accessible={true}
          accessibilityLabel="Wispr Flow test input"
          accessibilityHint="Test dictation field"
          selectTextOnFocus={false}
        />
        {testText.trim().length > 0 && (
          <View style={styles.successRow}>
            <CheckCircle size={16} color={Colors.successGreen} weight="fill" />
            <Text style={styles.successText}>Wispr Flow is working!</Text>
          </View>
        )}

        {/* Diagnostics button */}
        <Pressable
          style={styles.diagBtn}
          onPress={() => router.push('/diagnostics')}
          accessibilityRole="button"
          accessibilityLabel="Open Voice Input Diagnostics"
        >
          <Sparkle size={18} color={Colors.primaryInk} weight="bold" />
          <View style={{ flex: 1 }}>
            <Text style={styles.diagBtnTitle}>Voice Input Diagnostics</Text>
            <Text style={styles.diagBtnSub}>Test isolated text insertion & inspect Android IME status</Text>
          </View>
        </Pressable>

        {/* Mode B note */}
        <View style={styles.infoBox}>
          <Info size={16} color={Colors.mutedText} />
          <Text style={styles.infoText}>
            <Text style={{ fontWeight: '600' }}>Mode B (Direct Streaming)</Text> requires approved Wispr Flow
            API access. This is not currently configured. Mode A handles all voice input for Nishan.
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.appBackground },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.structuralBorder,
    minHeight: 52,
  },
  backBtn: {
    width: 46,
    height: 46,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heading: {
    fontSize: Typography.sizeLG,
    fontWeight: Typography.weightSemibold,
    color: Colors.primaryInk,
  },
  scroll: { flex: 1 },
  scrollContent: { paddingHorizontal: Spacing.lg, paddingTop: Spacing.md, gap: Spacing.md },
  modeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.successGreenLight,
    borderRadius: BorderRadius.md,
    padding: Spacing.sm,
  },
  modeBadgeText: {
    fontSize: Typography.sizeSM,
    fontWeight: Typography.weightSemibold,
    color: Colors.successGreen,
    flex: 1,
  },
  introText: {
    fontSize: Typography.sizeMD,
    color: Colors.secondaryText,
    lineHeight: 24,
  },
  sectionTitle: {
    fontSize: Typography.sizeLG,
    fontWeight: Typography.weightSemibold,
    color: Colors.primaryInk,
    marginTop: 4,
  },
  step: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'flex-start',
  },
  stepNumber: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: Colors.primaryInk,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
    flexShrink: 0,
  },
  stepNumberText: {
    fontSize: Typography.sizeXS,
    fontWeight: Typography.weightSemibold,
    color: Colors.white,
  },
  stepText: {
    fontSize: Typography.sizeMD,
    color: Colors.secondaryText,
    lineHeight: 22,
    flex: 1,
  },
  bodyText: {
    fontSize: Typography.sizeMD,
    color: Colors.secondaryText,
    lineHeight: 22,
  },
  testInput: {
    minHeight: 80,
    borderWidth: 1,
    borderColor: Colors.structuralBorder,
    borderRadius: BorderRadius.md,
    padding: Spacing.sm,
    fontSize: Typography.sizeMD,
    color: Colors.primaryInk,
    backgroundColor: Colors.cardSurface,
    textAlignVertical: 'top',
  },
  successRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: -4,
  },
  successText: {
    fontSize: Typography.sizeSM,
    color: Colors.successGreen,
    fontWeight: Typography.weightMedium,
  },
  diagBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: Colors.cardSurface,
    borderWidth: 1,
    borderColor: Colors.softBorder,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    marginTop: 4,
  },
  diagBtnTitle: {
    fontSize: Typography.sizeSM,
    fontWeight: Typography.weightBold,
    color: Colors.primaryInk,
  },
  diagBtnSub: {
    fontSize: Typography.sizeXS,
    color: Colors.secondaryText,
    marginTop: 2,
  },
  infoBox: {
    flexDirection: 'row',
    gap: 8,
    backgroundColor: Colors.secondarySurface,
    borderRadius: BorderRadius.md,
    padding: Spacing.sm,
    alignItems: 'flex-start',
  },
  infoText: {
    fontSize: Typography.sizeSM,
    color: Colors.mutedText,
    lineHeight: 18,
    flex: 1,
  },
});
