// PrivacySettingsScreen
// Data and Privacy information screen accessible from top-right Settings icon.

import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useRouter } from 'expo-router';
import { X, ShieldCheck } from 'phosphor-react-native';
import { Colors, Typography, Spacing, BorderRadius, Sizing } from '../theme/tokens';
import { useAppStore } from '../store/appStore';

export default function PrivacySettingsScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { lang } = useAppStore();

  const str = (en: string, hi: string, ta: string) =>
    lang === 'hi-IN' ? hi : lang === 'ta-IN' ? ta : en;

  const sections = [
    {
      title: str('Ephemeral Processing', 'Temporary Processing', 'Thatkaalikamaana Process'),
      body: str(
        'Your document image is processed only while the app is open and is never stored on our servers or in the cloud. When you close the app, all document data is cleared from memory immediately.',
        'Aapka document image sirf app khule rehne tak process hota hai, kabhi hamare servers ya cloud par save nahi hota. App band karte hi sab document data memory se clear ho jaata hai.',
        'Ungal document image app thiranda nilaiyil mattum process aagiradu, engal servers alladu cloud-il eppodhumae save aagaadhu. App moodi viddaal ellaa document data-vum nenaivil irundhu udan azhikkapadum.'
      ),
    },
    {
      title: str('Voice and Document Separation', 'Voice aur Document Alag Hai', 'Kulal matrum Document Thanimai'),
      body: str(
        'Your voice command is converted to text on-device (or via your keyboard) and is never sent to or mixed with your document content. The two data streams are strictly isolated from each other.',
        'Aapki awaaz device par hi text mein badalti hai (ya keyboard ke zariye) aur kabhi document content se mix nahi hoti. Dono data streams strictly alag rakhe jaate hain.',
        'Ungal kulal device-ilae text-aaga maarrukiradhu (alladu keyboard vazhi) matrum eppodhumae document content-il anuppapadaadhu alladu kadaiadaadhu. Irandu data streams oruvarotrudan kattupaadaaga thanimaiyaaga vaikkapadukiradhu.'
      ),
    },
    {
      title: str('Zero Background Retention', 'Background Mein Kuch Nahi Bachta', 'Background Thakkal Illai'),
      body: str(
        'Nothing is retained in the background. No document images, no OCR text, no voice recordings, and no command history are stored anywhere. Every session is completely fresh.',
        'Background mein kuch bhi retain nahi hota. Koi document image, OCR text, voice recording, ya command history kahi bhi store nahi hoti. Har session bilkul fresh hota hai.',
        'Ennuvumae background-il thakka vaikkapapadaadhu. Eantha document images, OCR text, kulal padivu, alladu command varalaru eduvum eengum store aagaadhu. Oru session muzhuvathum pudhithaaga irukkiradhu.'
      ),
    },
    {
      title: str('Share Feature - Device Only', 'Share Feature - Sirf Device Par', 'Share Feature - Device Mattum'),
      body: str(
        'The "Share Annotated Image" feature generates an image file on your device only, containing the visible spotlight overlay and evidence annotations. This file is never uploaded anywhere. You control where you share it.',
        '"Share Annotated Image" feature sirf aapke device par image file banata hai, jismein spotlight overlay aur evidence annotations dikhte hain. Yeh file kabhi bhi upload nahi hoti. Aap control karte ho ki ise kahan share karna hai.',
        '"Share Annotated Image" feature ungal device-il mattum image file urudhuvaakkiradhu, idhil spotlight overlay matrum evidence annotations theriyum. Idhai eduthaalum eppodhumae upload aagaadhu. Engu share seivadhu endru neengal control seikireeargal.'
      ),
    },
    {
      title: str('No Account Required', 'Koi Account Zaroorat Nahi', 'Eantha Account Thevai Illai'),
      body: str(
        'Nishan does not require any account, login, or personal information to function. You are anonymous by design.',
        'Nishan kaam karne ke liye kisi account, login, ya personal information ki zaroorat nahi hai. Design ke hisaab se aap anonymous hain.',
        'Nishan-ku iyal seya eantha account, login, alladu thanipaatta thakaval thevai illai. Vadivamaippaal neengal anaamikaraagha irukkiereergal.'
      ),
    },
  ];

  return (
    <View style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
      <StatusBar style="dark" />

      {/* Top Nav */}
      <View style={styles.topNav}>
        <Text style={styles.screenTitle}>
          {str('Data and Privacy', 'Data aur Privacy', 'Data matrum Privacy')}
        </Text>
        <TouchableOpacity
          style={styles.closeBtn}
          onPress={() => router.back()}
          accessibilityRole="button"
          accessibilityLabel="Close privacy screen"
        >
          <X size={22} color={Colors.primaryInk} weight="regular" />
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.badgeContainer}>
            <ShieldCheck size={28} color={Colors.primaryInk} weight="regular" />
          </View>
          <Text style={styles.headerTitle}>
            {str(
              'How Nishan handles your data',
              'Nishan aapka data kaise handle karta hai',
              'Nishan ungal data-ai eppadi handle seikiradhu'
            )}
          </Text>
          <Text style={styles.headerSub}>
            {str(
              'Nishan is built on a strict privacy-first principle: your documents and voice are yours alone.',
              'Nishan strict privacy-first principle par bana hai: aapke documents aur awaaz sirf aapke hain.',
              'Nishan oru kathuvaana privacy-first kanippin meel kattapaddu irukkiradhu: ungal documents matrum kulal ungalukkae sondham.'
            )}
          </Text>
        </View>

        {/* Sections */}
        {sections.map((section, i) => (
          <View key={i} style={styles.section}>
            <Text style={styles.sectionTitle}>{section.title}</Text>
            <Text style={styles.sectionBody}>{section.body}</Text>
          </View>
        ))}

        {/* Version info */}
        <View style={styles.footer}>
          <Text style={styles.footerText}>Nishan v1.0</Text>
          <Text style={styles.footerText}>
            {str(
              'No data leaves your device without your explicit action.',
              'Aapki explicit action ke bina koi data device se bahar nahi jaata.',
              'Ungal thanipaatta seyalai thavirtha eantha data-vum ungal device-ai vitthu veliye sellaadhu.'
            )}
          </Text>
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
  topNav: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: Colors.structuralBorder,
    backgroundColor: Colors.appBackground,
  },
  screenTitle: {
    fontFamily: Typography.fontPrimary,
    fontSize: Typography.sizeLG,
    fontWeight: Typography.weightBold,
    color: Colors.primaryInk,
  },
  closeBtn: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: BorderRadius.sm,
    borderWidth: 1,
    borderColor: Colors.structuralBorder,
    backgroundColor: Colors.cardSurface,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    padding: Spacing.lg,
    paddingBottom: Spacing.xxxl,
  },
  header: {
    marginBottom: Spacing.xl,
  },
  badgeContainer: {
    width: 48,
    height: 48,
    borderRadius: BorderRadius.sm,
    backgroundColor: Colors.confirmationBar,
    borderWidth: 1,
    borderColor: Colors.structuralBorder,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.md,
  },
  headerTitle: {
    fontFamily: Typography.fontPrimary,
    fontSize: Typography.size2XL,
    fontWeight: Typography.weightBold,
    color: Colors.primaryInk,
    marginBottom: Spacing.sm,
  },
  headerSub: {
    fontFamily: Typography.fontPrimary,
    fontSize: Typography.sizeMD,
    color: Colors.secondaryText,
    lineHeight: 24,
  },
  section: {
    backgroundColor: Colors.cardSurface,
    borderWidth: 1,
    borderColor: Colors.structuralBorder,
    borderRadius: BorderRadius.sm,
    padding: Spacing.lg,
    marginBottom: Spacing.md,
  },
  sectionTitle: {
    fontFamily: Typography.fontPrimary,
    fontSize: Typography.sizeLG,
    fontWeight: Typography.weightBold,
    color: Colors.primaryInk,
    marginBottom: Spacing.sm,
  },
  sectionBody: {
    fontFamily: Typography.fontPrimary,
    fontSize: Typography.sizeMD,
    color: Colors.secondaryText,
    lineHeight: 24,
  },
  footer: {
    marginTop: Spacing.xl,
    paddingTop: Spacing.lg,
    borderTopWidth: 1,
    borderTopColor: Colors.structuralBorder,
    alignItems: 'center',
    gap: Spacing.xs,
  },
  footerText: {
    fontFamily: Typography.fontPrimary,
    fontSize: Typography.sizeSM,
    color: Colors.secondaryText,
    textAlign: 'center',
  },
});
