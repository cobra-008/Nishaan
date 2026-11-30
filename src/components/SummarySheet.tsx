// SummarySheet
// Bottom sheet listing all findings, refuse items, and actions:
// Listen (TTS), Reset Highlights, Share Annotated Image

import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Platform,
} from 'react-native';
import {
  CaretRight,
  SpeakerHigh,
  ArrowCounterClockwise,
  ShareNetwork,
  X,
} from 'phosphor-react-native';
import { Colors, Typography, Spacing, BorderRadius, Sizing } from '../theme/tokens';
import { ValidationResult, FindingVerdict } from '../engine/validator';

interface Props {
  result: ValidationResult;
  lang?: string;
  onListen: () => void;
  onReset: () => void;
  onShare: () => void;
  onDismiss: () => void;
  onFindingPress: (finding: FindingVerdict) => void;
  documentTitle?: string;
}

export const SummarySheet: React.FC<Props> = ({
  result,
  lang = 'en-IN',
  onListen,
  onReset,
  onShare,
  onDismiss,
  onFindingPress,
  documentTitle,
}) => {
  const draws = result.findings.filter((f) => f.type === 'draw');
  const refuses = result.findings.filter((f) => f.type === 'refuse');

  const str = (en: string, hi: string, ta: string) =>
    lang === 'hi-IN' ? hi : lang === 'ta-IN' ? ta : en;

  return (
    <View style={styles.sheet}>
      {/* Handle */}
      <View style={styles.handle} />

      {/* Title Row */}
      <View style={styles.titleRow}>
        <Text style={styles.sheetTitle}>
          {str('Findings', 'Findings', 'Kandupidiththavai')}
        </Text>
        {documentTitle && (
          <Text style={styles.docTitle} numberOfLines={1}>
            {documentTitle}
          </Text>
        )}
        <TouchableOpacity
          onPress={onDismiss}
          style={styles.dismissBtn}
          accessibilityRole="button"
          accessibilityLabel="Close summary"
        >
          <X size={20} color={Colors.primaryInk} weight="regular" />
        </TouchableOpacity>
      </View>

      <View style={styles.divider} />

      {/* Findings List */}
      <ScrollView style={styles.scrollArea} showsVerticalScrollIndicator={false}>
        {draws.length === 0 && refuses.length === 0 && (
          <View style={styles.emptyState}>
            <Text style={styles.emptyText}>
              {str(
                'No matching lines found',
                'Koi matching line nahi mili',
                'Paduththu paarkka enna-um illai'
              )}
            </Text>
          </View>
        )}

        {draws.length > 0 && (
          <>
            <Text style={styles.sectionLabel}>
              {str('Flagged', 'Flagged Items', 'Kandupidiththavai')} ({draws.length})
            </Text>
            {draws.map((finding) => (
              <TouchableOpacity
                key={`draw-${finding.rowIndex}`}
                style={styles.findingRow}
                onPress={() => onFindingPress(finding)}
                accessibilityRole="button"
                accessibilityLabel={`Finding ${finding.tagIndex}: ${finding.label}`}
              >
                <View style={styles.findingTag}>
                  <Text style={styles.findingTagText}>{finding.tagIndex}</Text>
                </View>
                <View style={styles.findingContent}>
                  <Text style={styles.findingLabel} numberOfLines={1}>
                    {finding.label ?? ''}
                  </Text>
                  <Text style={styles.findingValue} numberOfLines={1}>
                    {finding.value ?? ''}
                  </Text>
                  {finding.reason && (
                    <Text style={styles.findingReason} numberOfLines={2}>
                      {finding.reason}
                    </Text>
                  )}
                </View>
                <CaretRight size={18} color={Colors.secondaryText} weight="bold" />
              </TouchableOpacity>
            ))}
          </>
        )}

        {refuses.length > 0 && (
          <>
            <Text
              style={[
                styles.sectionLabel,
                { color: Colors.refusalRed, marginTop: Spacing.lg },
              ]}
            >
              {str('Could not read', 'Jo padha nahi ja saka', 'Padikka mudiyaadha Rows')} (
              {refuses.length})
            </Text>
            {refuses.map((finding) => (
              <View key={`refuse-${finding.rowIndex}`} style={styles.refuseRow}>
                <View style={styles.refuseIndicator} />
                <Text style={styles.refuseText}>{finding.refusalMessage ?? ''}</Text>
              </View>
            ))}
          </>
        )}

        <View style={{ height: Spacing.xxl }} />
      </ScrollView>

      {/* Action Buttons */}
      <View style={styles.actions}>
        <TouchableOpacity
          style={styles.actionBtn}
          onPress={onListen}
          accessibilityRole="button"
          accessibilityLabel={str('Listen to summary', 'Summary suno', 'Summary ketka')}
        >
          <SpeakerHigh size={18} color={Colors.primaryInk} weight="regular" />
          <Text style={styles.actionBtnText}>
            {str('Listen', 'Suno', 'Ketka')}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.actionBtn}
          onPress={onReset}
          accessibilityRole="button"
          accessibilityLabel={str('Reset highlights', 'Highlights hatao', 'Highlights neekkungal')}
        >
          <ArrowCounterClockwise size={18} color={Colors.primaryInk} weight="regular" />
          <Text style={styles.actionBtnText}>
            {str('Reset', 'Reset', 'Meesett')}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.actionBtn, styles.shareBtn]}
          onPress={onShare}
          accessibilityRole="button"
          accessibilityLabel={str(
            'Share annotated image',
            'Annotated image share karein',
            'Annotated image share seiyungal'
          )}
        >
          <ShareNetwork size={18} color={Colors.cardSurface} weight="regular" />
          <Text style={styles.shareBtnText}>
            {str('Share', 'Share Karein', 'Share Seiyungal')}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  sheet: {
    backgroundColor: Colors.cardSurface,
    borderTopWidth: Sizing.borderThin,
    borderTopColor: Colors.structuralBorder,
    borderTopLeftRadius: BorderRadius.sm,
    borderTopRightRadius: BorderRadius.sm,
    maxHeight: '75%',
    paddingHorizontal: Spacing.lg,
    paddingBottom: Platform.OS === 'ios' ? Spacing.xxl : Spacing.lg,
  },
  handle: {
    width: 40,
    height: 4,
    backgroundColor: Colors.structuralBorder,
    borderRadius: BorderRadius.round,
    alignSelf: 'center',
    marginVertical: Spacing.md,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  sheetTitle: {
    fontSize: Typography.sizeLG,
    fontWeight: Typography.weightBold,
    color: Colors.primaryInk,
    fontFamily: Typography.fontPrimary,
  },
  docTitle: {
    flex: 1,
    fontSize: Typography.sizeMD,
    color: Colors.secondaryText,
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
    marginBottom: Spacing.md,
  },
  scrollArea: {
    maxHeight: 320,
  },
  emptyState: {
    paddingVertical: Spacing.xxl,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: Typography.sizeMD,
    color: Colors.secondaryText,
    fontFamily: Typography.fontPrimary,
  },
  sectionLabel: {
    fontSize: Typography.sizeSM,
    fontWeight: Typography.weightSemibold,
    color: Colors.secondaryText,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: Spacing.sm,
    fontFamily: Typography.fontPrimary,
  },
  findingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.md,
    borderBottomWidth: Sizing.borderThin,
    borderBottomColor: Colors.structuralBorder,
    minHeight: 56,
  },
  findingTag: {
    width: Sizing.tagBadge,
    height: Sizing.tagBadge,
    borderRadius: BorderRadius.sm,
    backgroundColor: Colors.amber,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Spacing.md,
  },
  findingTagText: {
    fontSize: Typography.sizeXS,
    fontWeight: Typography.weightBold,
    color: Colors.cardSurface,
    fontFamily: Typography.fontMono,
  },
  findingContent: {
    flex: 1,
    marginRight: Spacing.sm,
  },
  findingLabel: {
    fontSize: Typography.sizeMD,
    fontWeight: Typography.weightSemibold,
    color: Colors.primaryInk,
    fontFamily: Typography.fontPrimary,
  },
  findingValue: {
    fontSize: Typography.sizeMD,
    color: Colors.primaryInk,
    fontFamily: Typography.fontMono,
    marginTop: 2,
  },
  findingReason: {
    fontSize: Typography.sizeSM,
    color: Colors.secondaryText,
    fontFamily: Typography.fontPrimary,
    marginTop: 2,
  },
  refuseRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.sm,
    gap: Spacing.sm,
  },
  refuseIndicator: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.refusalRed,
  },
  refuseText: {
    fontSize: Typography.sizeMD,
    color: Colors.refusalRed,
    fontFamily: Typography.fontPrimary,
    flex: 1,
  },
  actions: {
    flexDirection: 'row',
    gap: Spacing.sm,
    paddingTop: Spacing.md,
    borderTopWidth: Sizing.borderThin,
    borderTopColor: Colors.structuralBorder,
  },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: Sizing.touchTarget,
    borderWidth: Sizing.borderThin,
    borderColor: Colors.structuralBorder,
    borderRadius: BorderRadius.sm,
    backgroundColor: Colors.cardSurface,
  },
  actionBtnText: {
    fontSize: Typography.sizeMD,
    fontWeight: Typography.weightMedium,
    color: Colors.primaryInk,
    fontFamily: Typography.fontPrimary,
  },
  shareBtn: {
    backgroundColor: Colors.primaryInk,
    borderColor: Colors.primaryInk,
  },
  shareBtnText: {
    fontSize: Typography.sizeMD,
    fontWeight: Typography.weightSemibold,
    color: Colors.cardSurface,
    fontFamily: Typography.fontPrimary,
  },
});
