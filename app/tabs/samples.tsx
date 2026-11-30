// Nishan 2.0 — Samples Library Tab
// Three clearly labeled FICTIONAL samples (Apex blood, Priya bill, Anna notice).
// Tapping a sample loads it via loadSampleDocument() and navigates to viewer.

import React from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  StyleSheet,
  Platform,
} from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowRight, Heartbeat, Receipt, FileText } from 'phosphor-react-native';
import { Colors, Typography, Spacing, BorderRadius, Sizing } from '../../src/theme/tokens';
import { useAppStore } from '../../src/store/appStore';
import { getLocale } from '../../src/locales';
import { SAMPLE_APEX_BLOOD, SAMPLE_PRIYA_BILL, SAMPLE_ANNA_NOTICE, SampleDocument } from '../../src/data/sampleDocuments';

interface SampleCardProps {
  doc: SampleDocument;
  badgeLabel: string;
  badgeColor: string;
  badgeBg: string;
  icon: React.ReactNode;
  exampleCommand: string;
  ctaText?: string;
  fictionalText?: string;
  onPress: () => void;
}

function SampleCard({ doc, badgeLabel, badgeColor, badgeBg, icon, exampleCommand, ctaText = 'Try Sample', fictionalText = 'FICTIONAL SAMPLE', onPress }: SampleCardProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Try sample: ${doc.title}`}
      style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
    >
      {/* Category badge + icon */}
      <View style={styles.cardHeader}>
        <View style={[styles.badge, { backgroundColor: badgeBg }]}>
          {icon}
          <Text style={[styles.badgeText, { color: badgeColor }]}>{badgeLabel}</Text>
        </View>
        <Text style={styles.fictionalLabel}>{fictionalText}</Text>
      </View>

      {/* Title & subtitle */}
      <Text style={styles.cardTitle}>{doc.title}</Text>
      <Text style={styles.cardSubtitle}>{doc.subtitle}</Text>

      {/* Example voice command */}
      <View style={styles.commandBox}>
        <Text style={styles.commandLabel}>TRY SAYING</Text>
        <Text style={styles.commandText}>"{exampleCommand}"</Text>
      </View>

      {/* CTA */}
      <View style={styles.ctaRow}>
        <Text style={styles.ctaText}>{ctaText}</Text>
        <ArrowRight size={16} color={Colors.primaryInk} weight="bold" />
      </View>
    </Pressable>
  );
}

export default function SamplesScreen() {
  const insets = useSafeAreaInsets();
  const lang = useAppStore((s) => s.lang);
  const loadSampleDocument = useAppStore((s) => s.loadSampleDocument);
  const { t } = getLocale(lang);

  function handleSample(doc: SampleDocument) {
    loadSampleDocument(doc);
    router.push('/viewer');
  }

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.heading}>{t('samplesTitle') ?? 'Try Nishan.'}</Text>
        <Text style={styles.subheading}>
          {t('samplesSubtitle') ?? 'Explore what your documents can tell you.'}
        </Text>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: 24 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Blood report */}
        <SampleCard
          doc={SAMPLE_APEX_BLOOD}
          badgeLabel="Blood Report"
          badgeColor={Colors.refusalRed}
          badgeBg={Colors.refusalRedLight}
          icon={<Heartbeat size={13} color={Colors.refusalRed} weight="fill" />}
          exampleCommand="Show values outside the reference range"
          ctaText={t('samplesTry') ?? 'Try Sample'}
          fictionalText={t('samplesFictionalLabel') ?? 'FICTIONAL SAMPLE'}
          onPress={() => handleSample(SAMPLE_APEX_BLOOD)}
        />

        {/* Hospital bill */}
        <SampleCard
          doc={SAMPLE_PRIYA_BILL}
          badgeLabel="Hospital Bill"
          badgeColor={Colors.primaryInk}
          badgeBg={Colors.confirmationBar}
          icon={<Receipt size={13} color={Colors.primaryInk} weight="fill" />}
          exampleCommand="Mark charges above 1500 rupees"
          ctaText={t('samplesTry') ?? 'Try Sample'}
          fictionalText={t('samplesFictionalLabel') ?? 'FICTIONAL SAMPLE'}
          onPress={() => handleSample(SAMPLE_PRIYA_BILL)}
        />

        {/* Official notice */}
        <SampleCard
          doc={SAMPLE_ANNA_NOTICE}
          badgeLabel="Official Notice"
          badgeColor={Colors.mutedText}
          badgeBg={Colors.secondarySurface}
          icon={<FileText size={13} color={Colors.mutedText} weight="fill" />}
          exampleCommand="Highlight the registration deadline"
          ctaText={t('samplesTry') ?? 'Try Sample'}
          fictionalText={t('samplesFictionalLabel') ?? 'FICTIONAL SAMPLE'}
          onPress={() => handleSample(SAMPLE_ANNA_NOTICE)}
        />

        {/* Privacy note */}
        <Text style={styles.privacyNote}>
          All sample data is entirely fictional. No real patient or financial information is shown.
        </Text>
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
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.structuralBorder,
    backgroundColor: Colors.appBackground,
  },
  heading: {
    fontSize: Typography.sizeXL,
    fontWeight: Typography.weightSemibold,
    color: Colors.primaryInk,
    letterSpacing: -0.5,
  },
  subheading: {
    fontSize: Typography.sizeSM,
    color: Colors.mutedText,
    marginTop: 4,
    lineHeight: 18,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    gap: Spacing.md,
  },
  card: {
    backgroundColor: Colors.cardSurface,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    borderColor: Colors.structuralBorder,
    padding: Spacing.md,
    gap: Spacing.sm,
  },
  cardPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.985 }],
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: BorderRadius.sm,
  },
  badgeText: {
    fontSize: Typography.sizeXS,
    fontWeight: Typography.weightSemibold,
    letterSpacing: 0.3,
  },
  fictionalLabel: {
    fontSize: Typography.sizeXS,
    color: Colors.mutedText,
    letterSpacing: 0.5,
    fontWeight: Typography.weightMedium,
  },
  cardTitle: {
    fontSize: Typography.sizeLG,
    fontWeight: Typography.weightSemibold,
    color: Colors.primaryInk,
    letterSpacing: -0.3,
  },
  cardSubtitle: {
    fontSize: Typography.sizeSM,
    color: Colors.secondaryText,
    lineHeight: 18,
  },
  commandBox: {
    backgroundColor: Colors.amberTint,
    borderRadius: BorderRadius.md,
    padding: Spacing.sm,
    gap: 2,
  },
  commandLabel: {
    fontSize: Typography.sizeXS,
    color: Colors.amber,
    fontWeight: Typography.weightSemibold,
    letterSpacing: 0.5,
  },
  commandText: {
    fontSize: Typography.sizeSM,
    color: Colors.primaryInk,
    fontStyle: 'italic',
    lineHeight: 18,
  },
  ctaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingTop: Spacing.xs,
  },
  ctaText: {
    fontSize: Typography.sizeSM,
    fontWeight: Typography.weightSemibold,
    color: Colors.primaryInk,
  },
  privacyNote: {
    fontSize: Typography.sizeXS,
    color: Colors.mutedText,
    textAlign: 'center',
    lineHeight: 16,
    paddingHorizontal: Spacing.md,
    marginTop: Spacing.sm,
  },
});
