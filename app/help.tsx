// Nishan 2.0 — Help Screen
// How Nishan works, example commands, FAQ troubleshooting.

import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  StyleSheet,
} from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft, Camera, Microphone, Eye, CaretDown, CaretUp } from 'phosphor-react-native';
import { Colors, Typography, Spacing, BorderRadius } from '../src/theme/tokens';

const HOW_IT_WORKS = [
  { icon: Camera, title: 'Capture', body: 'Point your camera at any printed document and tap Freeze or use Wispr Flow to capture. Nishan reads every text token with high accuracy.' },
  { icon: Microphone, title: 'Instruct', body: 'Speak or type your instruction in English, Hindi, Tamil, or any mix. Nishan understands intent, not just keywords.' },
  { icon: Eye, title: 'Highlight', body: 'Matching rows light up with amber spotlights precisely on the printed document. Tap any highlight to inspect it and hear it read aloud.' },
];

const EXAMPLE_COMMANDS = [
  { lang: 'English', cmd: '"Show values outside the reference range"' },
  { lang: 'English', cmd: '"Mark charges above 2000 rupees"' },
  { lang: 'English', cmd: '"Show duplicate entries"' },
  { lang: 'English', cmd: '"Only hemoglobin value"' },
  { lang: 'English', cmd: '"Show glucose along with its reference range"' },
  { lang: 'Hindi', cmd: '"Range se bahar jo values hain mark karo"' },
  { lang: 'Tamil', cmd: '"Sugar value mattum highlight pannu"' },
  { lang: 'Hinglish', cmd: '"Sirf hemoglobin value dikhao"' },
  { lang: 'Tanglish', cmd: '"2000 rupees ku mela irukka charges highlight sei"' },
  { lang: 'English', cmd: '"Remove cholesterol from the highlights"' },
];

const FAQS = [
  {
    q: 'Nothing is highlighted after I speak.',
    a: 'Make sure your instruction matches the document type. For blood reports, say "values outside range" or test name. For bills, say "charges above X rupees". Try a Sample to see it work.',
  },
  {
    q: 'The camera is showing a black screen.',
    a: 'Camera permission may be denied. Go to Settings > Nishan and enable Camera access. On iOS, also check the camera toggle in the app settings.',
  },
  {
    q: 'Wispr Flow is not picking up my voice.',
    a: 'Tap the dictation input field first to focus it, then speak. Microphone access must be granted to Wispr Flow. Check Settings > Wispr Flow Setup.',
  },
  {
    q: 'Nishan refused my command and said "consult your doctor".',
    a: 'Nishan only highlights printed document values and cannot give medical advice. Ask about specific test names or values, not treatment or dosage.',
  },
  {
    q: 'The highlights look offset from the actual text.',
    a: 'Hold the camera steady and tap Freeze before giving an instruction. For best accuracy, hold the camera parallel to the document with even lighting.',
  },
];

function FaqItem({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = useState(false);
  return (
    <Pressable
      onPress={() => setOpen((v) => !v)}
      accessibilityRole="button"
      style={styles.faqItem}
    >
      <View style={styles.faqHeader}>
        <Text style={styles.faqQ}>{q}</Text>
        {open ? (
          <CaretUp size={14} color={Colors.mutedText} />
        ) : (
          <CaretDown size={14} color={Colors.mutedText} />
        )}
      </View>
      {open && <Text style={styles.faqA}>{a}</Text>}
    </Pressable>
  );
}

export default function HelpScreen() {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable
          onPress={() => router.back()}
          accessibilityRole="button"
          accessibilityLabel="Go back"
          hitSlop={12}
          style={styles.backBtn}
        >
          <ArrowLeft size={22} color={Colors.primaryInk} />
        </Pressable>
        <Text style={styles.heading}>How Nishan Works</Text>
        <View style={{ width: 46 }} />
      </View>

      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 32 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* How it works — 3 steps */}
        <View style={styles.stepsRow}>
          {HOW_IT_WORKS.map(({ icon: Icon, title, body }) => (
            <View key={title} style={styles.stepCard}>
              <Icon size={28} color={Colors.amber} weight="thin" />
              <Text style={styles.stepTitle}>{title}</Text>
              <Text style={styles.stepBody}>{body}</Text>
            </View>
          ))}
        </View>

        {/* Example commands */}
        <Text style={styles.sectionTitle}>Example Commands</Text>
        <View style={styles.commandList}>
          {EXAMPLE_COMMANDS.map(({ lang, cmd }, i) => (
            <View key={i} style={styles.commandRow}>
              <View style={styles.langPill}>
                <Text style={styles.langPillText}>{lang}</Text>
              </View>
              <Text style={styles.cmdText}>{cmd}</Text>
            </View>
          ))}
        </View>

        {/* FAQ */}
        <Text style={styles.sectionTitle}>Troubleshooting</Text>
        <View style={styles.faqList}>
          {FAQS.map((faq, i) => (
            <React.Fragment key={i}>
              <FaqItem q={faq.q} a={faq.a} />
              {i < FAQS.length - 1 && <View style={styles.faqDivider} />}
            </React.Fragment>
          ))}
        </View>

        {/* Quick links */}
        <Text style={styles.sectionTitle}>Quick Links</Text>
        <View style={styles.quickLinks}>
          <Pressable onPress={() => router.push('/tabs/samples')} style={styles.quickLink}>
            <Text style={styles.quickLinkText}>Try Samples →</Text>
          </Pressable>
          <Pressable onPress={() => router.push('/wispr-setup')} style={styles.quickLink}>
            <Text style={styles.quickLinkText}>Wispr Flow Setup →</Text>
          </Pressable>
          <Pressable onPress={() => router.push('/tabs/settings')} style={styles.quickLink}>
            <Text style={styles.quickLinkText}>Settings →</Text>
          </Pressable>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.appBackground },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.structuralBorder,
    minHeight: 52,
  },
  backBtn: { width: 46, height: 46, alignItems: 'center', justifyContent: 'center' },
  heading: { fontSize: Typography.sizeLG, fontWeight: Typography.weightSemibold, color: Colors.primaryInk },
  content: { paddingHorizontal: Spacing.lg, paddingTop: Spacing.md, gap: Spacing.md },
  stepsRow: { gap: Spacing.sm },
  stepCard: {
    backgroundColor: Colors.cardSurface,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    borderColor: Colors.structuralBorder,
    padding: Spacing.md,
    gap: 6,
  },
  stepTitle: { fontSize: Typography.sizeLG, fontWeight: Typography.weightSemibold, color: Colors.primaryInk },
  stepBody: { fontSize: Typography.sizeMD, color: Colors.secondaryText, lineHeight: 22 },
  sectionTitle: {
    fontSize: Typography.sizeLG,
    fontWeight: Typography.weightSemibold,
    color: Colors.primaryInk,
    marginTop: 4,
  },
  commandList: {
    backgroundColor: Colors.cardSurface,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    borderColor: Colors.structuralBorder,
    overflow: 'hidden',
  },
  commandRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    paddingHorizontal: Spacing.md,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: Colors.structuralBorder,
  },
  langPill: {
    backgroundColor: Colors.amberTint,
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
    flexShrink: 0,
    marginTop: 1,
  },
  langPillText: { fontSize: 10, fontWeight: '600', color: Colors.amber },
  cmdText: { fontSize: Typography.sizeSM, color: Colors.primaryInk, fontStyle: 'italic', flex: 1, lineHeight: 18 },
  faqList: {
    backgroundColor: Colors.cardSurface,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    borderColor: Colors.structuralBorder,
    overflow: 'hidden',
  },
  faqItem: { paddingHorizontal: Spacing.md, paddingVertical: 14, gap: 8 },
  faqHeader: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  faqQ: { fontSize: Typography.sizeMD, fontWeight: Typography.weightMedium, color: Colors.primaryInk, flex: 1 },
  faqA: { fontSize: Typography.sizeSM, color: Colors.secondaryText, lineHeight: 20 },
  faqDivider: { height: 1, backgroundColor: Colors.structuralBorder, marginLeft: Spacing.md },
  quickLinks: { gap: 4 },
  quickLink: { paddingVertical: 10, minHeight: 48, justifyContent: 'center' },
  quickLinkText: { fontSize: Typography.sizeMD, color: Colors.primaryInk, fontWeight: Typography.weightMedium },
});
