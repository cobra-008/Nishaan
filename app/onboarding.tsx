// Nishan 2.0 — Onboarding (3 steps)
// Shown on first launch. Covers Camera, Microphone, and Eye (view highlights) permissions.

import React, { useState } from 'react';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  Dimensions,
} from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Camera, Microphone, Eye } from 'phosphor-react-native';
import { Colors, Typography, Spacing, BorderRadius } from '../src/theme/tokens';
import { useAppStore } from '../src/store/appStore';

const { width: SCREEN_W } = Dimensions.get('window');

const STEPS = [
  {
    icon: Camera,
    title: 'Point. Capture.',
    body: 'Aim your camera at any printed document — blood reports, hospital bills, official notices. Nishan reads every row accurately.',
    hint: 'Camera access is required for live scanning.',
  },
  {
    icon: Microphone,
    title: 'Speak naturally.',
    body: 'Say "Show values outside the reference range" or "Mark charges above ₹1500". Nishan understands English, Hindi, and Tamil — naturally.',
    hint: 'Microphone access is used only while you speak.',
  },
  {
    icon: Eye,
    title: 'See clearly.',
    body: 'Matching rows light up with precise amber highlights — right on the printed document. Tap any highlight to inspect it in detail.',
    hint: 'All processing is on-device. Nothing is uploaded.',
  },
];

export default function OnboardingScreen() {
  const insets = useSafeAreaInsets();
  const [step, setStep] = useState(0);
  const setOnboardingComplete = useAppStore((s) => s.setOnboardingComplete);

  function finish() {
    setOnboardingComplete(true);
    router.replace('/tabs');
  }

  const current = STEPS[step];
  const Icon = current.icon;
  const isLast = step === STEPS.length - 1;

  return (
    <View style={[styles.root, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
      {/* Skip */}
      <Pressable
        onPress={finish}
        style={styles.skipBtn}
        accessibilityRole="button"
        accessibilityLabel="Skip onboarding"
        hitSlop={12}
      >
        <Text style={styles.skipText}>Skip</Text>
      </Pressable>

      {/* Content */}
      <View style={styles.content}>
        {/* Icon */}
        <View style={styles.iconWrap}>
          <Icon size={56} color={Colors.amber} weight="thin" />
        </View>

        {/* Step indicators */}
        <View style={styles.dots}>
          {STEPS.map((_, i) => (
            <View
              key={i}
              style={[styles.dot, i === step && styles.dotActive]}
              accessibilityElementsHidden
            />
          ))}
        </View>

        {/* Text */}
        <Text style={styles.title}>{current.title}</Text>
        <Text style={styles.body}>{current.body}</Text>
        <Text style={styles.hint}>{current.hint}</Text>
      </View>

      {/* Navigation */}
      <View style={styles.nav}>
        {step > 0 && (
          <Pressable
            onPress={() => setStep(step - 1)}
            style={({ pressed }) => [styles.navBtn, styles.navBtnSecondary, pressed && { opacity: 0.7 }]}
            accessibilityRole="button"
            accessibilityLabel="Back"
          >
            <Text style={styles.navBtnSecondaryText}>Back</Text>
          </Pressable>
        )}
        <Pressable
          onPress={() => (isLast ? finish() : setStep(step + 1))}
          style={({ pressed }) => [styles.navBtn, styles.navBtnPrimary, pressed && { opacity: 0.85 }]}
          accessibilityRole="button"
          accessibilityLabel={isLast ? 'Get Started' : 'Next'}
        >
          <Text style={styles.navBtnPrimaryText}>{isLast ? 'Get Started' : 'Next'}</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.appBackground,
  },
  skipBtn: {
    alignSelf: 'flex-end',
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    minHeight: 48,
    justifyContent: 'center',
  },
  skipText: {
    fontSize: Typography.sizeSM,
    color: Colors.mutedText,
    fontWeight: Typography.weightMedium,
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.xl,
    gap: Spacing.md,
  },
  iconWrap: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: Colors.amberTint,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.sm,
  },
  dots: {
    flexDirection: 'row',
    gap: 8,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.structuralBorder,
  },
  dotActive: {
    backgroundColor: Colors.amber,
    width: 20,
  },
  title: {
    fontSize: Typography.size2XL,
    fontWeight: Typography.weightSemibold,
    color: Colors.primaryInk,
    letterSpacing: -0.5,
    textAlign: 'center',
  },
  body: {
    fontSize: Typography.sizeMD,
    color: Colors.secondaryText,
    textAlign: 'center',
    lineHeight: 24,
  },
  hint: {
    fontSize: Typography.sizeSM,
    color: Colors.mutedText,
    textAlign: 'center',
    lineHeight: 18,
  },
  nav: {
    flexDirection: 'row',
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.lg,
    gap: 12,
    justifyContent: 'flex-end',
  },
  navBtn: {
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: BorderRadius.round,
    minHeight: 52,
    minWidth: 100,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navBtnPrimary: {
    backgroundColor: Colors.primaryInk,
  },
  navBtnSecondary: {
    borderWidth: 1,
    borderColor: Colors.structuralBorder,
  },
  navBtnPrimaryText: {
    fontSize: Typography.sizeMD,
    fontWeight: Typography.weightSemibold,
    color: Colors.white,
  },
  navBtnSecondaryText: {
    fontSize: Typography.sizeMD,
    fontWeight: Typography.weightMedium,
    color: Colors.primaryInk,
  },
});
