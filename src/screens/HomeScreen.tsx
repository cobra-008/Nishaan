// HomeScreen - Secondary Landing / Mode Selector
// Offers fallback actions: Live Camera, Upload Image, and 3 Sample Documents

import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import {
  Camera,
  Image as GalleryIcon,
  GearSix,
  CaretRight,
} from 'phosphor-react-native';

import { Colors, Typography, Spacing, BorderRadius, Sizing } from '../theme/tokens';
import { useAppStore, AppLang } from '../store/appStore';
import {
  SAMPLE_BLOOD_REPORT,
  SAMPLE_HOSPITAL_BILL,
  SAMPLE_OFFICIAL_NOTICE,
} from '../data/sampleDocuments';

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { lang, setLang, loadSampleDocument, loadCapturedDocument } = useAppStore();

  const str = (en: string, hi: string, ta: string) =>
    lang === 'hi-IN' ? hi : lang === 'ta-IN' ? ta : en;

  const handleScanPaper = () => {
    router.replace('/');
  };

  const handleUploadImage = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      router.push('/permission?type=gallery');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.9,
      allowsEditing: false,
    });
    if (!result.canceled && result.assets[0]) {
      loadCapturedDocument(result.assets[0].uri);
      router.push('/viewer');
    }
  };

  const handleTrySample = (type: 'blood' | 'bill' | 'notice') => {
    const doc =
      type === 'blood'
        ? SAMPLE_BLOOD_REPORT
        : type === 'bill'
        ? SAMPLE_HOSPITAL_BILL
        : SAMPLE_OFFICIAL_NOTICE;
    loadSampleDocument(doc);
    router.push('/viewer');
  };

  const LANGS: Array<{ code: AppLang; label: string }> = [
    { code: 'en-IN', label: 'EN' },
    { code: 'hi-IN', label: 'HI' },
    { code: 'ta-IN', label: 'TA' },
  ];

  return (
    <View style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
      <StatusBar style="dark" />

      {/* Top Bar */}
      <View style={styles.topBar}>
        <Text style={styles.appName}>Nishan</Text>
        <View style={styles.topBarRight}>
          {/* Language Switcher */}
          <View style={styles.langSwitcher}>
            {LANGS.map((l) => (
              <TouchableOpacity
                key={l.code}
                style={[styles.langChip, lang === l.code && styles.langChipActive]}
                onPress={() => setLang(l.code)}
                accessibilityRole="button"
                accessibilityLabel={`Switch to ${l.label} language`}
              >
                <Text style={[styles.langChipText, lang === l.code && styles.langChipTextActive]}>
                  {l.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Settings */}
          <TouchableOpacity
            style={styles.settingsBtn}
            onPress={() => router.push('/privacy')}
            accessibilityRole="button"
            accessibilityLabel="Settings and Privacy"
          >
            <GearSix size={22} color={Colors.primaryInk} weight="regular" />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {/* Hero Tagline */}
        <View style={styles.hero}>
          <Text style={styles.tagline}>
            {str('Understand your documents.', 'Apne documents ko samjhein.', 'Ungal documents-ai purindhu kollungal.')}
          </Text>
          <Text style={styles.heroSub}>
            {str(
              'Speak a command. See what matters, highlighted.',
              'Command bolein. Zaroori cheez highlight hokar dikhegi.',
              'Command pesungal. Mukkiyamanavai highlight aagidum.'
            )}
          </Text>
        </View>

        {/* Primary Actions */}
        <View style={styles.primaryActions}>
          <TouchableOpacity
            style={styles.primaryBtn}
            onPress={handleScanPaper}
            accessibilityRole="button"
            accessibilityLabel={str('Live Camera Scanner', 'Live Camera', 'Live Camera')}
          >
            <View style={styles.primaryBtnIcon}>
              <Camera size={26} color={Colors.primaryInk} weight="regular" />
            </View>
            <View style={styles.primaryBtnText}>
              <Text style={styles.primaryBtnLabel}>
                {str('Live Camera AR', 'Live Camera AR', 'Live Camera AR')}
              </Text>
              <Text style={styles.primaryBtnDesc}>
                {str(
                  'Point camera at paper and ask questions',
                  'Camera ko document par point karein aur puchein',
                  'Camera-ai document-il kaatti kelvigal kelungal'
                )}
              </Text>
            </View>
            <CaretRight size={20} color={Colors.secondaryText} weight="bold" />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.primaryBtn}
            onPress={handleUploadImage}
            accessibilityRole="button"
            accessibilityLabel={str('Upload Image', 'Image Upload Karein', 'Image Upload Seiyungal')}
          >
            <View style={styles.primaryBtnIcon}>
              <GalleryIcon size={26} color={Colors.primaryInk} weight="regular" />
            </View>
            <View style={styles.primaryBtnText}>
              <Text style={styles.primaryBtnLabel}>
                {str('Upload Image', 'Image Upload Karein', 'Image Upload Seiyungal')}
              </Text>
              <Text style={styles.primaryBtnDesc}>
                {str(
                  'Choose from gallery or WhatsApp',
                  'Gallery ya WhatsApp se chunein',
                  'Gallery ya WhatsApp-il irundhu therthedukka'
                )}
              </Text>
            </View>
            <CaretRight size={20} color={Colors.secondaryText} weight="bold" />
          </TouchableOpacity>
        </View>

        {/* Sample Documents Section */}
        <View style={styles.samplesSection}>
          <Text style={styles.samplesHeading}>
            {str('Or try verified sample documents:', 'Ya verified sample documents dekhein:', 'Alladu verified sample documents paarkkavum:')}
          </Text>

          <TouchableOpacity
            style={styles.sampleCard}
            onPress={() => handleTrySample('blood')}
            accessibilityRole="button"
          >
            <View style={styles.sampleContent}>
              <Text style={styles.sampleTitle}>Kaveri Diagnostics</Text>
              <Text style={styles.sampleDesc}>Blood Report - Comprehensive Panel (10 tests)</Text>
            </View>
            <CaretRight size={18} color={Colors.secondaryText} weight="bold" />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.sampleCard}
            onPress={() => handleTrySample('bill')}
            accessibilityRole="button"
          >
            <View style={styles.sampleContent}>
              <Text style={styles.sampleTitle}>Sri Balaji Multispeciality Hospital</Text>
              <Text style={styles.sampleDesc}>Patient Bill - OPD Visit (8 line items)</Text>
            </View>
            <CaretRight size={18} color={Colors.secondaryText} weight="bold" />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.sampleCard}
            onPress={() => handleTrySample('notice')}
            accessibilityRole="button"
          >
            <View style={styles.sampleContent}>
              <Text style={styles.sampleTitle}>Municipal Corporation</Text>
              <Text style={styles.sampleDesc}>Official Property Tax Demand Notice (7 items)</Text>
            </View>
            <CaretRight size={18} color={Colors.secondaryText} weight="bold" />
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.appBackground,
  },
  topBar: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: Colors.structuralBorder,
    backgroundColor: Colors.appBackground,
  },
  appName: {
    fontSize: Typography.sizeXL,
    fontWeight: Typography.weightBold,
    color: Colors.primaryInk,
    fontFamily: Typography.fontPrimary,
  },
  topBarRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  langSwitcher: {
    flexDirection: 'row',
    borderWidth: 1,
    borderColor: Colors.structuralBorder,
    borderRadius: BorderRadius.sm,
    backgroundColor: Colors.confirmationBar,
    overflow: 'hidden',
  },
  langChip: {
    paddingHorizontal: 8,
    paddingVertical: 6,
    minHeight: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  langChipActive: {
    backgroundColor: Colors.primaryInk,
  },
  langChipText: {
    fontSize: Typography.sizeXS,
    fontWeight: Typography.weightMedium,
    color: Colors.primaryInk,
    fontFamily: Typography.fontMono,
  },
  langChipTextActive: {
    color: Colors.cardSurface,
  },
  settingsBtn: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: BorderRadius.sm,
    borderWidth: 1,
    borderColor: Colors.structuralBorder,
    backgroundColor: Colors.cardSurface,
  },
  content: {
    padding: Spacing.lg,
    paddingBottom: Spacing.xxxl,
  },
  hero: {
    paddingVertical: Spacing.lg,
    marginBottom: Spacing.md,
  },
  tagline: {
    fontSize: Typography.size2XL,
    fontWeight: Typography.weightBold,
    color: Colors.primaryInk,
    fontFamily: Typography.fontPrimary,
    lineHeight: 34,
    marginBottom: Spacing.xs,
  },
  heroSub: {
    fontSize: Typography.sizeMD,
    color: Colors.secondaryText,
    fontFamily: Typography.fontPrimary,
    lineHeight: 24,
  },
  primaryActions: {
    gap: Spacing.md,
    marginBottom: Spacing.xxl,
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.structuralBorder,
    borderRadius: BorderRadius.sm,
    backgroundColor: Colors.cardSurface,
    minHeight: 76,
  },
  primaryBtnIcon: {
    width: 48,
    height: 48,
    borderRadius: BorderRadius.sm,
    backgroundColor: Colors.confirmationBar,
    borderWidth: 1,
    borderColor: Colors.structuralBorder,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Spacing.md,
  },
  primaryBtnText: {
    flex: 1,
    marginRight: Spacing.sm,
  },
  primaryBtnLabel: {
    fontSize: Typography.sizeLG,
    fontWeight: Typography.weightBold,
    color: Colors.primaryInk,
    fontFamily: Typography.fontPrimary,
    marginBottom: 2,
  },
  primaryBtnDesc: {
    fontSize: Typography.sizeSM,
    color: Colors.secondaryText,
    fontFamily: Typography.fontPrimary,
  },
  samplesSection: {
    borderTopWidth: 1,
    borderTopColor: Colors.structuralBorder,
    paddingTop: Spacing.lg,
    gap: Spacing.md,
  },
  samplesHeading: {
    fontSize: Typography.sizeMD,
    fontWeight: Typography.weightMedium,
    color: Colors.secondaryText,
    fontFamily: Typography.fontPrimary,
    marginBottom: Spacing.xs,
  },
  sampleCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.structuralBorder,
    borderRadius: BorderRadius.sm,
    backgroundColor: Colors.cardSurface,
    minHeight: 56,
  },
  sampleContent: {
    flex: 1,
    marginRight: Spacing.sm,
  },
  sampleTitle: {
    fontSize: Typography.sizeMD,
    fontWeight: Typography.weightSemibold,
    color: Colors.primaryInk,
    fontFamily: Typography.fontPrimary,
    marginBottom: 2,
  },
  sampleDesc: {
    fontSize: Typography.sizeSM,
    color: Colors.secondaryText,
    fontFamily: Typography.fontPrimary,
  },
});
