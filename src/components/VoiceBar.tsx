// VoiceBar
// Persistent bottom voice instruction bar with:
// - Tap to focus input (Wispr Flow workflow)
// - Press-and-hold for in-app speech recognition
// - Visual listening indicator

import React, { useState, useRef, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  Platform,
} from 'react-native';
import { Colors, Typography, Spacing, BorderRadius, Sizing } from '../theme/tokens';
import { WaveformButton } from './WaveformButton';
import { getLocale } from '../locales';
import { AppLang } from '../store/appStore';

interface Props {
  lang?: string;
  onCommand: (text: string) => void;
  disabled?: boolean;
}

type VoiceState = 'idle' | 'focused' | 'listening' | 'processing';

export const VoiceBar: React.FC<Props> = ({
  lang = 'en-IN',
  onCommand,
  disabled = false,
}) => {
  const [voiceState, setVoiceState] = useState<VoiceState>('idle');
  const [inputText, setInputText] = useState('');
  const inputRef = useRef<any>(null);

  const loc = getLocale((lang as AppLang) || 'en-IN');

  const handleInputFocus = () => {
    setVoiceState('focused');
  };

  const handleInputBlur = () => {
    if (voiceState === 'focused') setVoiceState('idle');
  };

  const handleSubmit = useCallback(() => {
    const text = inputText.trim();
    if (text.length > 0) {
      setVoiceState('processing');
      onCommand(text);
      // Preserve input text — do not clear
      setVoiceState('idle');
    }
  }, [inputText, onCommand]);

  const handleWaveformPress = useCallback(() => {
    if (disabled) return;
    if (inputText.trim().length > 0) {
      handleSubmit();
    } else {
      inputRef.current?.focus();
    }
  }, [disabled, inputText, handleSubmit]);

  const getPlaceholder = () => {
    return 'Tap to dictate with Wispr Flow...';
  };

  const getStateLabel = () => {
    switch (voiceState) {
      case 'listening':
        return loc.ui.listening ?? 'Listening...';
      case 'processing':
        return loc.ui.processing ?? 'Processing...';
      case 'focused':
        return loc.ui.tapToSpeak ?? 'Type or dictate your command';
      default:
        return loc.t('dictateWithFlow') ?? 'Dictate with Wispr Flow or type below';
    }
  };

  return (
    <View style={styles.container}>
      {/* State Label */}
      <Text style={styles.stateLabel} accessibilityLiveRegion="polite">
        {getStateLabel()}
      </Text>

      {/* Input Row */}
      <View style={styles.inputRow}>
        <TextInput
          ref={inputRef}
          style={[
            styles.input,
            voiceState === 'focused' && styles.inputFocused,
            disabled && styles.inputDisabled,
          ]}
          value={inputText}
          onChangeText={setInputText}
          onFocus={handleInputFocus}
          onBlur={handleInputBlur}
          onSubmitEditing={handleSubmit}
          placeholder={getPlaceholder()}
          placeholderTextColor={Colors.secondaryText}
          returnKeyType="go"
          editable={!disabled}
          accessibilityLabel="Wispr Flow command input"
          accessibilityHint="Tap to dictate with Wispr Flow or type your command"
          multiline={false}
        />

        {/* Submit button (when text is entered) */}
        {inputText.length > 0 && (
          <TouchableOpacity
            style={styles.submitBtn}
            onPress={handleSubmit}
            accessibilityRole="button"
            accessibilityLabel="Submit command"
          >
            <Text style={styles.submitBtnText}>Run</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* WaveformButton for Wispr Flow dictation */}
      <View style={styles.waveformContainer}>
        <WaveformButton
          onPress={handleWaveformPress}
          isListening={voiceState === 'listening'}
          isProcessing={voiceState === 'processing'}
          label={loc.t('dictateWithFlow') ?? 'Dictate with Flow'}
          disabled={disabled}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: Colors.cardSurface,
    borderTopWidth: Sizing.borderThin,
    borderTopColor: Colors.structuralBorder,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    paddingBottom: Platform.OS === 'ios' ? Spacing.xxl : Spacing.lg,
    gap: Spacing.sm,
  },
  stateLabel: {
    fontSize: Typography.sizeSM,
    color: Colors.secondaryText,
    textAlign: 'center',
    fontWeight: '500',
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  input: {
    flex: 1,
    height: 48,
    backgroundColor: Colors.appBackground,
    borderWidth: Sizing.borderThin,
    borderColor: Colors.structuralBorder,
    borderRadius: BorderRadius.sm,
    paddingHorizontal: Spacing.md,
    fontSize: Typography.sizeMD,
    color: Colors.primaryInk,
  },
  inputFocused: {
    borderColor: Colors.amber,
  },
  inputDisabled: {
    opacity: 0.5,
  },
  submitBtn: {
    height: 48,
    paddingHorizontal: Spacing.md,
    backgroundColor: Colors.primaryInk,
    borderRadius: BorderRadius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitBtnText: {
    color: Colors.cardSurface,
    fontSize: Typography.sizeSM,
    fontWeight: Typography.weightBold,
  },
  waveformContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: Spacing.xs,
  },
});
