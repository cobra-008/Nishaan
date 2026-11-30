// InspectionCard
// Shows full evidence detail when a highlight box is tapped.
// Displays: numbered title, exact OCR value, deterministic reason, guidance, raw OCR source.

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { X, SpeakerHigh } from 'phosphor-react-native';
import { Colors, Typography, Spacing, BorderRadius, Sizing } from '../theme/tokens';
import { FindingVerdict } from '../engine/validator';

interface Props {
  finding: FindingVerdict;
  lang?: string;
  onDismiss: () => void;
  onListen?: () => void;
}

export const InspectionCard: React.FC<Props> = ({
  finding,
  lang = 'en-IN',
  onDismiss,
  onListen,
}) => {
  if (finding.type !== 'draw') return null;

  return (
    <View style={styles.card}>
      {/* Header Row */}
      <View style={styles.header}>
        <View style={styles.tagBadge}>
          <Text style={styles.tagText}>{finding.tagIndex}</Text>
        </View>
        <Text style={styles.title} numberOfLines={1}>
          {finding.label ?? ''}
        </Text>
        <TouchableOpacity
          onPress={onDismiss}
          style={styles.dismissBtn}
          accessibilityRole="button"
          accessibilityLabel="Close inspection card"
        >
          <X size={20} color={Colors.primaryInk} weight="regular" />
        </TouchableOpacity>
      </View>

      {/* Divider */}
      <View style={styles.divider} />

      {/* Value Row */}
      <View style={styles.valueRow}>
        <Text style={styles.valueLabel}>
          {lang === 'hi-IN' ? 'Value:' : lang === 'ta-IN' ? 'Madipu:' : 'Value:'}
        </Text>
        <Text style={styles.value}>{finding.value ?? ''}</Text>
      </View>

      {/* Reason */}
      {finding.reason && (
        <View style={styles.reasonRow}>
          <Text style={styles.reasonText}>{finding.reason}</Text>
        </View>
      )}

      {/* Guidance */}
      {finding.guidance && (
        <View style={styles.guidanceRow}>
          <Text style={styles.guidanceText}>{finding.guidance}</Text>
        </View>
      )}

      {/* OCR Source */}
      {finding.ocrSource && (
        <View style={styles.sourceRow}>
          <Text style={styles.sourceLabel}>
            {lang === 'hi-IN' ? 'OCR text:' : lang === 'ta-IN' ? 'OCR text:' : 'OCR source:'}
          </Text>
          <Text style={styles.sourceText}>{finding.ocrSource}</Text>
        </View>
      )}

      {/* Actions */}
      {onListen && (
        <TouchableOpacity
          style={styles.listenBtn}
          onPress={onListen}
          accessibilityRole="button"
          accessibilityLabel="Listen to this finding"
        >
          <SpeakerHigh size={18} color={Colors.primaryInk} weight="regular" />
          <Text style={styles.listenBtnText}>
            {lang === 'hi-IN' ? 'Suno' : lang === 'ta-IN' ? 'Ketka' : 'Listen'}
          </Text>
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.cardSurface,
    borderWidth: Sizing.borderThin,
    borderColor: Colors.structuralBorder,
    borderRadius: BorderRadius.sm,
    padding: Spacing.lg,
    marginHorizontal: Spacing.lg,
    marginVertical: Spacing.sm,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  tagBadge: {
    width: Sizing.tagBadge,
    height: Sizing.tagBadge,
    borderRadius: BorderRadius.sm,
    backgroundColor: Colors.amber,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tagText: {
    fontSize: Typography.sizeXS,
    fontWeight: Typography.weightBold,
    color: Colors.cardSurface,
    fontFamily: Typography.fontMono,
  },
  title: {
    flex: 1,
    fontSize: Typography.sizeLG,
    fontWeight: Typography.weightBold,
    color: Colors.primaryInk,
    fontFamily: Typography.fontPrimary,
  },
  dismissBtn: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  divider: {
    height: 1,
    backgroundColor: Colors.structuralBorder,
    marginVertical: Spacing.sm,
  },
  valueRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  valueLabel: {
    fontSize: Typography.sizeMD,
    color: Colors.secondaryText,
    fontFamily: Typography.fontPrimary,
  },
  value: {
    fontSize: Typography.sizeXL,
    fontWeight: Typography.weightBold,
    color: Colors.primaryInk,
    fontFamily: Typography.fontMono,
  },
  reasonRow: {
    marginBottom: Spacing.sm,
  },
  reasonText: {
    fontSize: Typography.sizeMD,
    color: Colors.primaryInk,
    fontFamily: Typography.fontPrimary,
    lineHeight: 22,
  },
  guidanceRow: {
    backgroundColor: Colors.confirmationBar,
    borderRadius: BorderRadius.sm,
    padding: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  guidanceText: {
    fontSize: Typography.sizeMD,
    fontWeight: Typography.weightMedium,
    color: Colors.primaryInk,
    fontFamily: Typography.fontPrimary,
  },
  sourceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  sourceLabel: {
    fontSize: Typography.sizeSM,
    color: Colors.secondaryText,
    fontFamily: Typography.fontPrimary,
  },
  sourceText: {
    fontSize: Typography.sizeSM,
    fontFamily: Typography.fontMono,
    color: Colors.secondaryText,
    flex: 1,
  },
  listenBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: Sizing.touchTarget,
    borderWidth: Sizing.borderThin,
    borderColor: Colors.structuralBorder,
    borderRadius: BorderRadius.sm,
    backgroundColor: Colors.appBackground,
    marginTop: Spacing.xs,
  },
  listenBtnText: {
    fontSize: Typography.sizeMD,
    fontWeight: Typography.weightMedium,
    color: Colors.primaryInk,
    fontFamily: Typography.fontPrimary,
  },
});
