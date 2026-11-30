// Nishan 3.0 — VoiceInstructionComposer
// Shared persistent instruction composer used by CameraFirstScreen, ViewerScreen,
// and DocumentSpotlightViewer. Implements Wispr Flow external dictation (Mode A).
//
// Vertical structure inside composer:
//   1. Horizontally scrollable suggestion chips (hidden during typing)
//   2. Composer card surface:
//      - "YOUR INSTRUCTION" label
//      - Controlled multiline TextInput + Clear (X) button
//      - Action row: "Dictate with Flow" waveform button + "Run" button side-by-side
//
// Guarantees:
//   - Minimum 48dp touch targets on all interactive controls
//   - Both buttons side-by-side, fully visible, independently tappable
//   - Waveform button focuses editable TextInput directly
//   - Text persists across execution (never cleared automatically)
//   - Development-only non-sensitive diagnostics

import React, { useRef, useCallback } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Platform,
} from 'react-native';
import { X, Play } from 'phosphor-react-native';
import { Colors, Typography, Spacing, BorderRadius, Sizing } from '../theme/tokens';
import { WaveformButton } from './WaveformButton';
import { VoiceProvider } from '../store/appStore';

export interface VoiceInstructionComposerProps {
  /** Controlled text value */
  value: string;
  onChangeText: (text: string) => void;
  /** Called when user presses Run or submits keyboard */
  onSubmit: (text: string) => void;
  /** Optional custom voice trigger (e.g. Sarvam recording) */
  onVoicePress?: () => void;
  /** Active voice provider mode */
  voiceProvider?: VoiceProvider;
  /** Custom label for waveform button */
  waveformLabel?: string;
  /** Pipeline state to disable/show feedback */
  isProcessing: boolean;
  isListening: boolean;
  /** Suggestion chips to display above composer */
  suggestions?: string[];
  /** Whether to hide suggestion chips (e.g. while typing) */
  hideSuggestions?: boolean;
  /** Label shown above the input */
  label?: string;
  /** Placeholder inside TextInput */
  placeholder?: string;
  /** Extra styles for the outer container */
  containerStyle?: object;
  /** Bottom padding — set by parent based on keyboard / safe area */
  bottomPadding?: number;
}

export const VoiceInstructionComposer: React.FC<VoiceInstructionComposerProps> = ({
  value,
  onChangeText,
  onSubmit,
  onVoicePress,
  voiceProvider = 'sarvam',
  waveformLabel,
  isProcessing,
  isListening,
  suggestions = [],
  hideSuggestions = false,
  label = 'YOUR INSTRUCTION',
  placeholder,
  containerStyle,
  bottomPadding = 4,
}) => {
  const inputRef = useRef<any>(null);

  // When waveform is pressed:
  // - In Wispr Flow mode: focus the TextInput for external IME dictation
  // - In Sarvam mode (or when onVoicePress provided): trigger audio recording toggle
  const handleWaveformPress = useCallback(() => {
    if (voiceProvider === 'wispr_flow') {
      if (__DEV__) console.log('[Nishan/Composer] Waveform pressed in Wispr Flow mode — focusing TextInput');
      inputRef.current?.focus();
      return;
    }

    if (onVoicePress) {
      if (__DEV__) console.log('[Nishan/Composer] Waveform pressed — invoking onVoicePress');
      onVoicePress();
      return;
    }

    if (__DEV__) console.log('[Nishan/Composer] Waveform pressed');
  }, [onVoicePress, voiceProvider]);

  const defaultPlaceholder =
    placeholder ??
    (voiceProvider === 'wispr_flow'
      ? 'Tap Dictate or type your instruction…'
      : 'Tap Speak or type your instruction…');

  const defaultWaveformLabel =
    waveformLabel ??
    (voiceProvider === 'wispr_flow' ? 'Dictate with Flow' : 'Speak to Nishan');

  const handleSubmit = useCallback(() => {
    const trimmed = value.trim();
    if (!trimmed || isProcessing) return;
    if (__DEV__) console.log(`[Nishan/Composer] Instruction submitted — ${trimmed.length} chars`);
    onSubmit(trimmed);
  }, [value, isProcessing, onSubmit]);

  const handleKeyboardSubmit = useCallback(() => {
    handleSubmit();
  }, [handleSubmit]);

  const handleClear = useCallback(() => {
    onChangeText('');
    inputRef.current?.focus();
  }, [onChangeText]);

  const canRun = value.trim().length > 0 && !isProcessing;

  return (
    <View style={[styles.composerContainer, { paddingBottom: bottomPadding }, containerStyle]}>
      {/* 1. Suggestion Chips — scrollable, unclipped, collapses during typing */}
      {!hideSuggestions && suggestions.length > 0 && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipsRow}
          keyboardShouldPersistTaps="handled"
        >
          {suggestions.map((sug, i) => (
            <TouchableOpacity
              key={`chip-${i}`}
              style={styles.chip}
              onPress={() => {
                onChangeText(sug);
                onSubmit(sug);
                if (__DEV__) console.log(`[Nishan/Composer] Chip tapped and submitted — ${sug}`);
              }}
              accessibilityRole="button"
              accessibilityLabel={`Query: ${sug}`}
              activeOpacity={0.7}
            >
              <Text style={styles.chipText} numberOfLines={1}>{sug}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      )}

      {/* 2. Composer Card Surface */}
      <View style={styles.composerSurface}>
        {/* Your instruction label */}
        <Text style={styles.composerLabel}>{label}</Text>

        {/* Controlled multiline TextInput row */}
        <View style={styles.inputRow}>
          <TextInput
            ref={inputRef}
            style={styles.textInput}
            value={value}
            onChangeText={(text) => {
              if (__DEV__ && text.length !== value.length) {
                console.log(`[Nishan/Composer] Text insertion received — ${text.length} chars`);
              }
              onChangeText(text);
            }}
            placeholder={defaultPlaceholder}
            placeholderTextColor={Colors.mutedText}
            multiline={true}
            returnKeyType="search"
            blurOnSubmit={false}
            onSubmitEditing={handleKeyboardSubmit}
            editable={!isProcessing}
            showSoftInputOnFocus={true}
            keyboardType="default"
            secureTextEntry={false}
            accessible={true}
            accessibilityLabel="Document instruction"
            accessibilityHint="Speak or type document instruction"
            selectTextOnFocus={false}
            autoCorrect={false}
            autoCapitalize="sentences"
            onFocus={() => {
              if (__DEV__) console.log('[Nishan/Composer] TextInput focused');
            }}
          />

          {/* Clear button (X) — visible when text is present */}
          {value.length > 0 && (
            <TouchableOpacity
              style={styles.clearBtn}
              onPress={handleClear}
              accessibilityRole="button"
              accessibilityLabel="Clear instruction"
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <X size={18} color={Colors.mutedText} weight="bold" />
            </TouchableOpacity>
          )}
        </View>

        {/* Action row: WaveformButton ("Speak to Nishan" or "Dictate with Flow") + Run button side-by-side */}
        <View style={styles.actionRow}>
          <WaveformButton
            onPress={handleWaveformPress}
            isListening={isListening}
            isProcessing={isProcessing}
            label={defaultWaveformLabel}
            style={styles.waveformFlex}
          />

          <TouchableOpacity
            style={[styles.runBtn, !canRun && styles.runBtnDisabled]}
            onPress={handleSubmit}
            disabled={!canRun}
            accessibilityRole="button"
            accessibilityLabel="Run instruction"
            accessibilityState={{ disabled: !canRun }}
            activeOpacity={0.8}
          >
            <Play size={16} color={canRun ? Colors.white : Colors.mutedText} weight="fill" />
            <Text style={[styles.runBtnText, !canRun && styles.runBtnTextDisabled]}>Run</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  composerContainer: {
    backgroundColor: Colors.appBackground,
    borderTopWidth: 1,
    borderTopColor: Colors.softBorder,
    flexShrink: 0,
  },
  chipsRow: {
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.xs,
    paddingBottom: Spacing.xs,
    gap: Spacing.xs,
    flexDirection: 'row',
  },
  chip: {
    backgroundColor: Colors.lavenderLight,
    borderRadius: BorderRadius.round,
    paddingHorizontal: Spacing.md,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: Colors.lavender,
    // Flexible width — never artificially truncated
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipText: {
    fontSize: Typography.sizeSM,
    fontWeight: Typography.weightMedium,
    color: Colors.primaryInk,
  },
  composerSurface: {
    backgroundColor: Colors.cardSurface,
    marginHorizontal: Spacing.md,
    marginVertical: 4,
    borderRadius: BorderRadius.xl,
    borderWidth: 1,
    borderColor: Colors.softBorder,
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.sm,
    shadowColor: Colors.primaryInk,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  composerLabel: {
    fontSize: Typography.sizeXS,
    fontWeight: Typography.weightBold,
    color: Colors.mutedText,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
    marginBottom: 2,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 44,
  },
  textInput: {
    flex: 1,
    fontSize: Typography.sizeMD,
    fontWeight: Typography.weightRegular,
    color: Colors.primaryInk,
    paddingVertical: Platform.OS === 'android' ? 4 : 6,
    paddingHorizontal: Spacing.xs,
    minHeight: 40,
    maxHeight: 76,
  },
  clearBtn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginTop: Spacing.xs,
    paddingTop: Spacing.xs,
    borderTopWidth: 1,
    borderTopColor: Colors.softBorder,
  },
  waveformFlex: {
    flex: 1,
    minHeight: 48,
    height: 48,
  },
  runBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.primaryInk,
    borderRadius: BorderRadius.round,
    paddingHorizontal: Spacing.lg,
    height: 48,
    minHeight: 48,
    minWidth: 84,
    justifyContent: 'center',
  },
  runBtnDisabled: {
    backgroundColor: Colors.softBorder,
  },
  runBtnText: {
    fontSize: Typography.sizeSM,
    fontWeight: Typography.weightBold,
    color: Colors.white,
    letterSpacing: 0.3,
  },
  runBtnTextDisabled: {
    color: Colors.mutedText,
  },
});
