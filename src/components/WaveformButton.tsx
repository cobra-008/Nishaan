// Nishan 3.0 — WaveformButton
// Premium black pill with animated waveform bars and "Dictate with Flow" label.
// Primary Wispr Flow dictation trigger inside VoiceInstructionComposer.
//
// Minimum 48dp touch target, flexible width, full label visible without truncation.
// Bars animate when isListening=true; resting state otherwise.
// Amber ring appears when active.

import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Pressable,
  StyleSheet,
  Text,
  View,
  ViewStyle,
  AccessibilityState,
} from 'react-native';
import { Colors, Typography, BorderRadius } from '../theme/tokens';

export interface WaveformButtonProps {
  onPress: () => void;
  isListening: boolean;
  isProcessing: boolean;
  label?: string;
  style?: ViewStyle;
  disabled?: boolean;
}

const NUM_BARS = 5;
const BAR_HEIGHTS = [14, 22, 28, 22, 14]; // resting heights (px)
const BAR_WIDTH = 3;
const BAR_GAP = 4;

export function WaveformButton({
  onPress,
  isListening,
  isProcessing,
  label = 'Speak to Nishan',
  style,
  disabled = false,
}: WaveformButtonProps) {
  const anims = useRef(BAR_HEIGHTS.map((h) => new Animated.Value(h))).current;
  const loopRef = useRef<Animated.CompositeAnimation | null>(null);

  useEffect(() => {
    if (isListening) {
      const makeLoop = () =>
        Animated.loop(
          Animated.stagger(
            60,
            anims.map((anim, i) => {
              const peak = BAR_HEIGHTS[i] * 1.5;
              return Animated.sequence([
                Animated.timing(anim, {
                  toValue: peak,
                  duration: 280,
                  useNativeDriver: false,
                }),
                Animated.timing(anim, {
                  toValue: BAR_HEIGHTS[i],
                  duration: 280,
                  useNativeDriver: false,
                }),
              ]);
            })
          )
        );
      loopRef.current = makeLoop();
      loopRef.current.start();
    } else {
      loopRef.current?.stop();
      loopRef.current = null;
      anims.forEach((anim, i) => {
        Animated.spring(anim, {
          toValue: BAR_HEIGHTS[i],
          useNativeDriver: false,
          speed: 20,
          bounciness: 4,
        }).start();
      });
    }
    return () => {
      loopRef.current?.stop();
    };
  }, [isListening]);

  const isActive = isListening || isProcessing;
  const accessibilityState: AccessibilityState = {
    busy: isProcessing,
    selected: isListening,
    disabled: disabled,
  };

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={
        isListening
          ? 'Tap to stop recording and process'
          : isProcessing
          ? 'Transcribing audio, please wait'
          : 'Tap to speak to Nishan'
      }
      accessibilityState={accessibilityState}
      style={({ pressed }) => [
        styles.pill,
        isActive && styles.pillActive,
        pressed && styles.pillPressed,
        disabled && styles.pillDisabled,
        style,
      ]}
    >
      {/* Waveform bars */}
      <View style={styles.barsRow} accessibilityElementsHidden>
        {anims.map((anim, i) => (
          <Animated.View
            key={i}
            style={[
              styles.bar,
              { height: isActive ? anim : BAR_HEIGHTS[i] },
              isActive && styles.barActive,
            ]}
          />
        ))}
      </View>

      {/* Label */}
      <Text
        style={[styles.label, isActive && styles.labelActive]}
        numberOfLines={1}
        ellipsizeMode="tail"
        accessibilityElementsHidden
      >
        {isProcessing ? 'Transcribing…' : isListening ? 'Listening… (Tap to Stop)' : label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pill: {
    minHeight: 48,
    height: 48,
    borderRadius: BorderRadius.round,
    backgroundColor: '#11131B',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 14,
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  pillActive: {
    borderColor: Colors.amber,
  },
  pillPressed: {
    opacity: 0.85,
  },
  pillDisabled: {
    opacity: 0.4,
  },
  barsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: BAR_GAP,
  },
  bar: {
    width: BAR_WIDTH,
    borderRadius: 1.5,
    backgroundColor: Colors.white,
    opacity: 0.7,
  },
  barActive: {
    opacity: 1,
    backgroundColor: Colors.amber,
  },
  label: {
    color: Colors.white,
    fontSize: Typography.sizeSM,
    fontWeight: Typography.weightMedium,
    letterSpacing: 0.2,
    flexShrink: 1,
  },
  labelActive: {
    color: Colors.amber,
  },
});
