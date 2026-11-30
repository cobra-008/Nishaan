// Nishan Sample Document Picker Modal
// Allows quick testing with Kaveri Blood Report, Sri Balaji Hospital Bill, and Official Notice

import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Modal, ScrollView } from 'react-native';
import { X, CaretRight } from 'phosphor-react-native';
import { Colors, Typography, Spacing, BorderRadius } from '../theme/tokens';
import { ALL_SAMPLES, SampleDocument } from '../data/sampleDocuments';

interface SamplePickerModalProps {
  visible: boolean;
  onClose: () => void;
  onSelectSample: (sample: SampleDocument) => void;
}

export const SamplePickerModal: React.FC<SamplePickerModalProps> = ({
  visible,
  onClose,
  onSelectSample,
}) => {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.sheet}>
          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.title}>Try Sample Documents</Text>
            <TouchableOpacity
              style={styles.closeButton}
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel="Close sample picker"
            >
              <X size={22} color={Colors.primaryInk} weight="regular" />
            </TouchableOpacity>
          </View>

          <Text style={styles.subtitle}>
            Select a verified sample document to test voice queries and evidence-linked highlighting:
          </Text>

          {/* Sample Cards */}
          <ScrollView contentContainerStyle={styles.list}>
            {ALL_SAMPLES.map((sample) => (
              <TouchableOpacity
                key={sample.id}
                style={styles.sampleCard}
                onPress={() => {
                  onSelectSample(sample);
                  onClose();
                }}
                accessibilityRole="button"
                accessibilityLabel={`Select ${sample.title}`}
              >
                <View style={styles.cardContent}>
                  <Text style={styles.cardTitle}>{sample.title}</Text>
                  <Text style={styles.cardSubtitle}>{sample.subtitle}</Text>
                  <View style={styles.badgeRow}>
                    <View style={styles.badge}>
                      <Text style={styles.badgeText}>
                        {sample.type === 'blood_report'
                          ? `${sample.labRows.length} Lab Rows`
                          : sample.type === 'hospital_bill'
                          ? `${sample.billingRows.length} Bill Items`
                          : `${sample.allRows.length} Notice Items`}
                      </Text>
                    </View>
                    <View style={[styles.badge, styles.fictionalBadge]}>
                      <Text style={styles.fictionalBadgeText}>FICTIONAL</Text>
                    </View>
                  </View>
                </View>
                <CaretRight size={20} color={Colors.secondaryText} weight="bold" />
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 26, 54, 0.42)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: Colors.appBackground,
    borderTopLeftRadius: BorderRadius.sm,
    borderTopRightRadius: BorderRadius.sm,
    borderTopWidth: 1,
    borderColor: Colors.structuralBorder,
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.xxl,
    paddingHorizontal: Spacing.lg,
    maxHeight: '80%',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.sm,
  },
  title: {
    fontFamily: Typography.fontPrimary,
    fontSize: Typography.sizeXL,
    fontWeight: '700',
    color: Colors.primaryInk,
  },
  closeButton: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.structuralBorder,
    borderRadius: BorderRadius.sm,
    backgroundColor: Colors.cardSurface,
  },
  subtitle: {
    fontFamily: Typography.fontPrimary,
    fontSize: Typography.sizeMD,
    color: Colors.secondaryText,
    marginBottom: Spacing.lg,
    lineHeight: 22,
  },
  list: {
    gap: Spacing.md,
  },
  sampleCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.cardSurface,
    borderColor: Colors.structuralBorder,
    borderWidth: 1,
    borderRadius: BorderRadius.sm,
    padding: Spacing.md,
    minHeight: 64,
  },
  cardContent: {
    flex: 1,
    marginRight: Spacing.md,
  },
  cardTitle: {
    fontFamily: Typography.fontPrimary,
    fontSize: Typography.sizeLG,
    fontWeight: '600',
    color: Colors.primaryInk,
    marginBottom: 4,
  },
  cardSubtitle: {
    fontFamily: Typography.fontPrimary,
    fontSize: Typography.sizeMD,
    color: Colors.secondaryText,
    marginBottom: Spacing.xs,
  },
  badgeRow: {
    flexDirection: 'row',
    gap: Spacing.xs,
  },
  badge: {
    backgroundColor: Colors.confirmationBar,
    borderRadius: BorderRadius.sm,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderWidth: 1,
    borderColor: Colors.structuralBorder,
  },
  badgeText: {
    fontFamily: Typography.fontMono,
    fontSize: Typography.sizeXS,
    fontWeight: '600',
    color: Colors.primaryInk,
  },
  fictionalBadge: {
    backgroundColor: Colors.amberTint,
    borderColor: Colors.amber,
  },
  fictionalBadgeText: {
    fontFamily: Typography.fontMono,
    fontSize: Typography.sizeXS,
    fontWeight: '700',
    color: Colors.amber,
    letterSpacing: 0.5,
  },
});
