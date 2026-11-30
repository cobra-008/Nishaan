// app/permission.tsx - Permission recovery screen

import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Linking,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useRouter, useLocalSearchParams } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { Camera, Microphone, Image as GalleryIcon } from 'phosphor-react-native';
import { Colors, Typography, Spacing, BorderRadius, Sizing } from '../src/theme/tokens';
import { useAppStore } from '../src/store/appStore';

export default function PermissionScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { type } = useLocalSearchParams<{ type?: string }>();
  const { lang, loadCapturedDocument } = useAppStore();

  const str = (en: string, hi: string, ta: string) =>
    lang === 'hi-IN' ? hi : lang === 'ta-IN' ? ta : en;

  const permType = type ?? 'camera';

  const titleText =
    permType === 'camera'
      ? str('Camera Access Needed', 'Camera Access Chahiye', 'Camera அணுகல் தேவை')
      : permType === 'mic'
      ? str('Microphone Access Needed', 'Microphone Access Chahiye', 'Mic அணுகல் தேவை')
      : str('Gallery Access Needed', 'Gallery Access Chahiye', 'Gallery அணுகல் தேவை');

  const bodyText =
    permType === 'camera'
      ? str(
          'Nishan needs camera access to scan your paper documents. Your photos are processed ephemerally and never stored.',
          'Nishan ko aapke paper documents scan karne ke liye camera access chahiye. Aapki photos ephemeral taur par process hoti hain aur kabhi store nahi hoti.',
          'Nishan-ku ungal kagitha documents scan seiya camera access thevai. Ungal photos thatkaalikamaaga process aagum matrum eppodhumae store aagaadhu.'
        )
      : str(
          'Nishan needs this permission to work correctly. You can grant it in Settings.',
          'Nishan ko sahi kaam karne ke liye yeh permission chahiye. Aap ise Settings mein de sakte hain.',
          'Nishan sari seyala idu permission thevai. Neengal idhai Settings-il kodukkalaam.'
        );

  const handleOpenSettings = () => {
    Linking.openSettings();
  };

  const handleGalleryFallback = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({ quality: 0.9 });
    if (!result.canceled && result.assets[0]) {
      loadCapturedDocument(result.assets[0].uri);
      router.replace('/viewer');
    }
  };

  const handleTypeCommand = () => {
    router.replace('/viewer');
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
      <StatusBar style="dark" />

      <View style={styles.topNav}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Text style={styles.backText}>{str('Back', 'Wapas', 'Piragu')}</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.content}>
        <View style={styles.iconContainer}>
          {permType === 'camera' ? (
            <Camera size={36} color={Colors.primaryInk} weight="regular" />
          ) : permType === 'mic' ? (
            <Microphone size={36} color={Colors.primaryInk} weight="regular" />
          ) : (
            <GalleryIcon size={36} color={Colors.primaryInk} weight="regular" />
          )}
        </View>

        <Text style={styles.title}>{titleText}</Text>
        <Text style={styles.body}>{bodyText}</Text>

        <View style={styles.actions}>
          <TouchableOpacity
            style={styles.settingsBtn}
            onPress={handleOpenSettings}
            accessibilityRole="button"
          >
            <Text style={styles.settingsBtnText}>
              {str('Open Settings', 'Settings Kholein', 'Settings Thirakkavum')}
            </Text>
          </TouchableOpacity>

          {permType === 'camera' && (
            <TouchableOpacity
              style={styles.altBtn}
              onPress={handleGalleryFallback}
              accessibilityRole="button"
            >
              <Text style={styles.altBtnText}>
                {str('Upload from Gallery', 'Gallery se Upload Karein', 'Gallery-il Irundhu Upload Seiyungal')}
              </Text>
            </TouchableOpacity>
          )}

          {permType === 'mic' && (
            <TouchableOpacity
              style={styles.altBtn}
              onPress={handleTypeCommand}
              accessibilityRole="button"
            >
              <Text style={styles.altBtnText}>
                {str('Type Command Instead', 'Command Type Karein', 'Command Type Seiyungal')}
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.appBackground },
  topNav: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.structuralBorder,
  },
  backBtn: { minHeight: Sizing.touchTarget, justifyContent: 'center' },
  backText: {
    fontFamily: Typography.fontPrimary,
    fontSize: Typography.sizeMD,
    color: Colors.secondaryText,
    fontWeight: '500',
  },
  content: {
    flex: 1,
    paddingHorizontal: Spacing.lg,
    justifyContent: 'center',
    alignItems: 'center',
  },
  iconContainer: {
    width: 64,
    height: 64,
    borderRadius: BorderRadius.sm,
    borderWidth: 1,
    borderColor: Colors.structuralBorder,
    backgroundColor: Colors.confirmationBar,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.lg,
  },
  title: {
    fontFamily: Typography.fontPrimary,
    fontSize: Typography.size2XL,
    fontWeight: Typography.weightBold,
    color: Colors.primaryInk,
    textAlign: 'center',
    marginBottom: Spacing.md,
  },
  body: {
    fontFamily: Typography.fontPrimary,
    fontSize: Typography.sizeMD,
    color: Colors.secondaryText,
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: Spacing.xxl,
    maxWidth: 340,
  },
  actions: { width: '100%', gap: Spacing.md },
  settingsBtn: {
    height: Sizing.touchTarget,
    backgroundColor: Colors.primaryInk,
    borderRadius: BorderRadius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  settingsBtnText: {
    fontFamily: Typography.fontPrimary,
    fontSize: Typography.sizeMD,
    fontWeight: Typography.weightSemibold,
    color: Colors.cardSurface,
  },
  altBtn: {
    height: Sizing.touchTarget,
    backgroundColor: Colors.cardSurface,
    borderWidth: Sizing.borderThin,
    borderColor: Colors.structuralBorder,
    borderRadius: BorderRadius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  altBtnText: {
    fontFamily: Typography.fontPrimary,
    fontSize: Typography.sizeMD,
    fontWeight: Typography.weightMedium,
    color: Colors.primaryInk,
  },
});
