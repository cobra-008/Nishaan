// Nishan Page Navigator Component
// Clean, accessible multi-page navigation bar for PDF and multi-page documents

import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { CaretLeft, CaretRight } from 'phosphor-react-native';
import { Colors, Typography, Spacing, BorderRadius } from '../theme/tokens';

interface Props {
  currentPage: number;
  totalPages: number;
  onPageChange: (newPage: number) => void;
}

export const PageNavigator: React.FC<Props> = ({
  currentPage,
  totalPages,
  onPageChange,
}) => {
  if (totalPages <= 1) return null;

  const canGoBack = currentPage > 1;
  const canGoForward = currentPage < totalPages;

  return (
    <View style={styles.container}>
      <TouchableOpacity
        style={[styles.arrowButton, !canGoBack && styles.buttonDisabled]}
        onPress={() => canGoBack && onPageChange(currentPage - 1)}
        disabled={!canGoBack}
        accessibilityRole="button"
        accessibilityLabel="Previous page"
        hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
      >
        <CaretLeft
          size={18}
          color={canGoBack ? Colors.primaryInk : Colors.secondaryText}
          weight="bold"
        />
      </TouchableOpacity>

      <View style={styles.indicator}>
        <Text style={styles.indicatorText}>
          Page {currentPage} of {totalPages}
        </Text>
      </View>

      <TouchableOpacity
        style={[styles.arrowButton, !canGoForward && styles.buttonDisabled]}
        onPress={() => canGoForward && onPageChange(currentPage + 1)}
        disabled={!canGoForward}
        accessibilityRole="button"
        accessibilityLabel="Next page"
        hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
      >
        <CaretRight
          size={18}
          color={canGoForward ? Colors.primaryInk : Colors.secondaryText}
          weight="bold"
        />
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.94)',
    borderRadius: BorderRadius.round,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 3,
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.06)',
    marginVertical: Spacing.xs,
  },
  arrowButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.white,
  },
  buttonDisabled: {
    opacity: 0.4,
  },
  indicator: {
    paddingHorizontal: Spacing.md,
  },
  indicatorText: {
    fontSize: Typography.sizeSM,
    fontWeight: Typography.weightSemibold,
    color: Colors.primaryInk,
  },
});
