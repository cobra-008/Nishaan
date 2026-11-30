// Nishan — Isolated Voice Input Diagnostics Screen
// Pure baseline screen to test Wispr Flow external dictation / text insertion
// into React Native TextInput on physical Android devices.
//
// CONTAINS ONLY:
//   - Standard native TextInput with all required Android accessibility & IME props
//   - Focus Input button (invokes inputRef.current?.focus())
//   - Real-time preview of received text
//   - Visual status indicators: Focus status, Keyboard status, Character count
//   - Clear button
//   - Clear instructions for external Wispr Flow activation
//   - NO camera, NO animations, NO suggestions, NO result cards, NO gesture overlays.

import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Keyboard,
  Platform,
  StyleSheet,
  ScrollView,
} from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ArrowLeft,
  CheckCircle,
  XCircle,
  Keyboard as KeyboardIcon,
  CursorText,
  Trash,
  Sparkle,
} from 'phosphor-react-native';
import { Colors, Typography, Spacing, BorderRadius } from '../src/theme/tokens';

const TEST_COMMANDS = [
  'Highlight only hemoglobin',
  'Show abnormal values',
  'Hemoglobin value mattum highlight pannu',
  'Sirf hemoglobin dikhao',
  'Mark charges above 1500',
];

export default function DiagnosticsScreen() {
  const insets = useSafeAreaInsets();
  const inputRef = useRef<any>(null);

  const [text, setText] = useState('');
  const [isFocused, setIsFocused] = useState(false);
  const [isKeyboardVisible, setIsKeyboardVisible] = useState(false);
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  // Monitor keyboard visibility without interference
  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    const showSub = Keyboard.addListener(showEvent, (e) => {
      setIsKeyboardVisible(true);
      setKeyboardHeight(e.endCoordinates.height);
      if (__DEV__) {
        console.log(`[Diagnostics] Keyboard OPEN (${e.endCoordinates.height}px)`);
      }
    });

    const hideSub = Keyboard.addListener(hideEvent, () => {
      setIsKeyboardVisible(false);
      setKeyboardHeight(0);
      if (__DEV__) {
        console.log('[Diagnostics] Keyboard CLOSED');
      }
    });

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  const handleFocusInput = useCallback(() => {
    if (__DEV__) {
      console.log('[Diagnostics] Requesting TextInput focus via inputRef');
    }
    inputRef.current?.focus();
  }, []);

  const handleClearText = useCallback(() => {
    setText('');
    if (__DEV__) {
      console.log('[Diagnostics] Cleared text');
    }
    inputRef.current?.focus();
  }, []);

  const isMatchedCommand = TEST_COMMANDS.some(
    (cmd) => cmd.toLowerCase() === text.trim().toLowerCase()
  );

  return (
    <View style={[styles.root, { paddingTop: insets.top, paddingBottom: Math.max(insets.bottom, 16) }]}>
      {/* Top Header */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.back()}
          accessibilityRole="button"
          accessibilityLabel="Go back"
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          style={styles.backButton}
        >
          <ArrowLeft size={22} color={Colors.primaryInk} weight="bold" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Voice Input Diagnostics</Text>
        <View style={{ width: 44 }} />
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Instructions Card */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>External Wispr Flow Test Protocol</Text>
          <Text style={styles.instructionStep}>
            1. Tap the <Text style={styles.bold}>Focus Input</Text> button below or tap the text field.
          </Text>
          <Text style={styles.instructionStep}>
            2. Verify the status indicators show <Text style={styles.bold}>FOCUSED</Text> and <Text style={styles.bold}>KEYBOARD OPEN</Text>.
          </Text>
          <Text style={styles.instructionStep}>
            3. Tap your external <Text style={styles.bold}>Wispr Flow floating bubble</Text> and speak.
          </Text>
          <Text style={styles.instructionStep}>
            4. Wispr Flow will insert transcribed text directly via Android Accessibility / IME into the field.
          </Text>
          <Text style={styles.instructionStep}>
            5. Verify the received characters appear immediately in real-time below.
          </Text>
        </View>

        {/* Status Indicators Dashboard */}
        <View style={styles.statusGrid}>
          {/* Focus Status */}
          <View style={[styles.statusBox, isFocused ? styles.statusBoxActive : styles.statusBoxInactive]}>
            <View style={styles.statusHeader}>
              <CursorText size={16} color={isFocused ? Colors.successGreen : Colors.mutedText} weight="bold" />
              <Text style={styles.statusLabel}>Focus</Text>
            </View>
            <Text style={[styles.statusValue, isFocused ? styles.statusValueActive : styles.statusValueInactive]}>
              {isFocused ? 'FOCUSED' : 'BLURRED'}
            </Text>
          </View>

          {/* Keyboard Status */}
          <View style={[styles.statusBox, isKeyboardVisible ? styles.statusBoxActive : styles.statusBoxInactive]}>
            <View style={styles.statusHeader}>
              <KeyboardIcon size={16} color={isKeyboardVisible ? Colors.successGreen : Colors.mutedText} weight="bold" />
              <Text style={styles.statusLabel}>Keyboard</Text>
            </View>
            <Text style={[styles.statusValue, isKeyboardVisible ? styles.statusValueActive : styles.statusValueInactive]}>
              {isKeyboardVisible ? `OPEN (${Math.round(keyboardHeight)}px)` : 'CLOSED'}
            </Text>
          </View>

          {/* Character Count */}
          <View style={styles.statusBox}>
            <View style={styles.statusHeader}>
              <Sparkle size={16} color={Colors.primaryInk} weight="bold" />
              <Text style={styles.statusLabel}>Count</Text>
            </View>
            <Text style={styles.statusValueCount}>
              {text.length} <Text style={styles.statusUnit}>chars</Text>
            </Text>
          </View>
        </View>

        {/* Action Controls */}
        <View style={styles.controlsRow}>
          <TouchableOpacity
            style={styles.focusButton}
            onPress={handleFocusInput}
            accessibilityRole="button"
            accessibilityLabel="Focus text input"
            activeOpacity={0.8}
          >
            <CursorText size={18} color={Colors.white} weight="bold" />
            <Text style={styles.focusButtonText}>Focus Input</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.clearButton, text.length === 0 && styles.clearButtonDisabled]}
            onPress={handleClearText}
            disabled={text.length === 0}
            accessibilityRole="button"
            accessibilityLabel="Clear text"
            activeOpacity={0.8}
          >
            <Trash size={18} color={text.length > 0 ? Colors.refusalRed : Colors.mutedText} weight="bold" />
            <Text style={[styles.clearButtonText, text.length === 0 && styles.clearButtonTextDisabled]}>
              Clear
            </Text>
          </TouchableOpacity>
        </View>

        {/* Dedicated Native TextInput */}
        <View style={styles.inputContainer}>
          <Text style={styles.inputLabel}>ACCESSIBLE NATIVE TEXT INPUT</Text>
          <TextInput
            ref={inputRef}
            style={[styles.textInput, isFocused && styles.textInputFocused]}
            value={text}
            onChangeText={(newText) => {
              setText(newText);
              if (__DEV__) {
                console.log(`[Diagnostics] Received text: "${newText}" (${newText.length} chars)`);
              }
            }}
            placeholder="Tap 'Focus Input' or tap here to begin dictation with Wispr Flow…"
            placeholderTextColor={Colors.mutedText}
            editable={true}
            multiline={true}
            showSoftInputOnFocus={true}
            keyboardType="default"
            secureTextEntry={false}
            accessible={true}
            accessibilityLabel="Document instruction"
            accessibilityHint="Wispr Flow external dictation target input"
            selectTextOnFocus={false}
            autoCorrect={false}
            autoCapitalize="sentences"
            onFocus={() => {
              setIsFocused(true);
              if (__DEV__) console.log('[Diagnostics] TextInput onFocus fired');
            }}
            onBlur={() => {
              setIsFocused(false);
              if (__DEV__) console.log('[Diagnostics] TextInput onBlur fired');
            }}
          />
        </View>

        {/* Real-Time Received Text Preview */}
        <View style={styles.previewContainer}>
          <View style={styles.previewHeader}>
            <Text style={styles.previewLabel}>REAL-TIME RECEIVED TEXT PREVIEW</Text>
            {isMatchedCommand && (
              <View style={styles.matchBadge}>
                <CheckCircle size={14} color={Colors.successGreen} weight="fill" />
                <Text style={styles.matchBadgeText}>Recognized Command</Text>
              </View>
            )}
          </View>
          <View style={styles.previewCard}>
            {text.trim().length > 0 ? (
              <Text style={styles.previewText}>{text}</Text>
            ) : (
              <Text style={styles.previewPlaceholder}>
                (Dictated text from external Wispr Flow will appear here immediately as received)
              </Text>
            )}
          </View>
        </View>

        {/* Test Commands Reference */}
        <View style={styles.referenceContainer}>
          <Text style={styles.referenceTitle}>Standard Test Commands</Text>
          {TEST_COMMANDS.map((cmd, i) => {
            const isCurrent = cmd.toLowerCase() === text.trim().toLowerCase();
            return (
              <TouchableOpacity
                key={i}
                style={[styles.testCommandChip, isCurrent && styles.testCommandChipActive]}
                onPress={() => {
                  setText(cmd);
                  inputRef.current?.focus();
                }}
                accessibilityRole="button"
                accessibilityLabel={`Insert test command: ${cmd}`}
              >
                <Text style={[styles.testCommandText, isCurrent && styles.testCommandTextActive]}>
                  {cmd}
                </Text>
                {isCurrent && <CheckCircle size={14} color={Colors.white} weight="fill" />}
              </TouchableOpacity>
            );
          })}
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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.md,
    height: 52,
    borderBottomWidth: 1,
    borderBottomColor: Colors.softBorder,
  },
  backButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: Typography.sizeLG,
    fontWeight: Typography.weightBold,
    color: Colors.primaryInk,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    padding: Spacing.md,
    gap: Spacing.md,
  },
  card: {
    backgroundColor: Colors.cardSurface,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.softBorder,
    gap: 6,
  },
  cardTitle: {
    fontSize: Typography.sizeSM,
    fontWeight: Typography.weightBold,
    color: Colors.primaryInk,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  instructionStep: {
    fontSize: Typography.sizeSM,
    color: Colors.secondaryText,
    lineHeight: 20,
  },
  bold: {
    fontWeight: Typography.weightBold,
    color: Colors.primaryInk,
  },
  statusGrid: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  statusBox: {
    flex: 1,
    backgroundColor: Colors.cardSurface,
    borderRadius: BorderRadius.md,
    padding: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.softBorder,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 64,
  },
  statusBoxActive: {
    borderColor: Colors.successGreen,
    backgroundColor: Colors.successGreenLight,
  },
  statusBoxInactive: {
    borderColor: Colors.softBorder,
    backgroundColor: Colors.cardSurface,
  },
  statusHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 2,
  },
  statusLabel: {
    fontSize: Typography.sizeXS,
    fontWeight: Typography.weightBold,
    color: Colors.mutedText,
    textTransform: 'uppercase',
  },
  statusValue: {
    fontSize: Typography.sizeXS,
    fontWeight: Typography.weightBold,
    textAlign: 'center',
  },
  statusValueActive: {
    color: Colors.successGreen,
  },
  statusValueInactive: {
    color: Colors.mutedText,
  },
  statusValueCount: {
    fontSize: Typography.sizeMD,
    fontWeight: Typography.weightBold,
    color: Colors.primaryInk,
  },
  statusUnit: {
    fontSize: Typography.sizeXS,
    fontWeight: Typography.weightRegular,
    color: Colors.secondaryText,
  },
  controlsRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  focusButton: {
    flex: 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.primaryInk,
    borderRadius: BorderRadius.round,
    height: 48,
    minHeight: 48,
  },
  focusButtonText: {
    fontSize: Typography.sizeMD,
    fontWeight: Typography.weightBold,
    color: Colors.white,
  },
  clearButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: Colors.cardSurface,
    borderRadius: BorderRadius.round,
    height: 48,
    minHeight: 48,
    borderWidth: 1,
    borderColor: Colors.softBorder,
  },
  clearButtonDisabled: {
    opacity: 0.5,
  },
  clearButtonText: {
    fontSize: Typography.sizeMD,
    fontWeight: Typography.weightBold,
    color: Colors.refusalRed,
  },
  clearButtonTextDisabled: {
    color: Colors.mutedText,
  },
  inputContainer: {
    gap: 6,
  },
  inputLabel: {
    fontSize: Typography.sizeXS,
    fontWeight: Typography.weightBold,
    color: Colors.mutedText,
    letterSpacing: 0.5,
  },
  textInput: {
    backgroundColor: Colors.cardSurface,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    borderColor: Colors.softBorder,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
    fontSize: Typography.sizeMD,
    color: Colors.primaryInk,
    minHeight: 100,
    textAlignVertical: 'top',
  },
  textInputFocused: {
    borderColor: Colors.primaryInk,
    borderWidth: 2,
  },
  previewContainer: {
    gap: 6,
  },
  previewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  previewLabel: {
    fontSize: Typography.sizeXS,
    fontWeight: Typography.weightBold,
    color: Colors.mutedText,
    letterSpacing: 0.5,
  },
  matchBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.successGreenLight,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: BorderRadius.round,
  },
  matchBadgeText: {
    fontSize: Typography.sizeXS,
    fontWeight: Typography.weightBold,
    color: Colors.successGreen,
  },
  previewCard: {
    backgroundColor: '#0F172A',
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    minHeight: 80,
    justifyContent: 'center',
  },
  previewText: {
    fontSize: Typography.sizeMD,
    fontWeight: Typography.weightMedium,
    color: Colors.white,
    lineHeight: 24,
  },
  previewPlaceholder: {
    fontSize: Typography.sizeSM,
    color: '#64748B',
    fontStyle: 'italic',
    lineHeight: 20,
  },
  referenceContainer: {
    gap: 8,
    marginTop: Spacing.xs,
  },
  referenceTitle: {
    fontSize: Typography.sizeSM,
    fontWeight: Typography.weightBold,
    color: Colors.primaryInk,
  },
  testCommandChip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.cardSurface,
    borderRadius: BorderRadius.md,
    paddingVertical: 10,
    paddingHorizontal: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.softBorder,
  },
  testCommandChipActive: {
    backgroundColor: Colors.primaryInk,
    borderColor: Colors.primaryInk,
  },
  testCommandText: {
    fontSize: Typography.sizeSM,
    fontWeight: Typography.weightMedium,
    color: Colors.primaryInk,
  },
  testCommandTextActive: {
    color: Colors.white,
    fontWeight: Typography.weightBold,
  },
});
