// app/scanner.tsx - Camera scanner route
import React from 'react';
import { View, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { CameraScanner } from '../src/components/CameraScanner';
import { useAppStore } from '../src/store/appStore';

export default function ScannerRoute() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { lang, loadCapturedDocument } = useAppStore();

  const handleCapture = (uri: string) => {
    loadCapturedDocument(uri);
    router.replace('/viewer');
  };

  const handleClose = () => {
    router.back();
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
      <CameraScanner
        onCapture={handleCapture}
        onClose={handleClose}
        lang={lang}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
});
