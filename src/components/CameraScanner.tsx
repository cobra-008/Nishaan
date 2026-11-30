// CameraScanner
// Live portrait camera viewfinder with crisp amber corner-alignment guides
// for single-page A4/thermal paper framing.

import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
  Platform,
} from 'react-native';
import { X } from 'phosphor-react-native';
import { Colors, Typography, Spacing, BorderRadius, Sizing } from '../theme/tokens';

interface Props {
  onCapture: (uri: string) => void;
  onClose: () => void;
  lang?: string;
}

const { width: SCREEN_W, height: SCREEN_H } = Dimensions.get('window');

// A4 portrait aspect ratio = 1:1.414
const FRAME_W = SCREEN_W - Spacing.xxxl * 2;
const FRAME_H = FRAME_W * 1.414;
const FRAME_LEFT = (SCREEN_W - FRAME_W) / 2;
const FRAME_TOP = (SCREEN_H - FRAME_H) / 2 - Spacing.section;

const CORNER_SIZE = 32;
const CORNER_THICKNESS = 3;

export const CameraScanner: React.FC<Props> = ({ onCapture, onClose, lang = 'en-IN' }) => {
  const [isTakingPhoto, setIsTakingPhoto] = useState(false);
  const cameraRef = useRef<any>(null);

  const handleCapture = async () => {
    if (isTakingPhoto) return;
    setIsTakingPhoto(true);
    try {
      // In production: const photo = await cameraRef.current?.takePictureAsync({ quality: 0.9 });
      // For now: simulate with a placeholder URI
      await new Promise(r => setTimeout(r, 300));
      onCapture('captured://placeholder');
    } catch (e) {
      setIsTakingPhoto(false);
    }
  };

  const str = (en: string, hi: string, ta: string) =>
    lang === 'hi-IN' ? hi : lang === 'ta-IN' ? ta : en;

  return (
    <View style={styles.container}>
      {/* Camera View Background (replace with <Camera> in production) */}
      <View style={styles.cameraPlaceholder}>
        <Text style={styles.cameraPlaceholderText}>
          {str('Camera viewfinder', 'Camera yahan hoga', 'Camera inga varum')}
        </Text>
      </View>

      {/* Overlay */}
      <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
        {/* Dark overlay outside frame */}
        <View style={[styles.overlayTop, { height: FRAME_TOP }]} />
        <View style={styles.overlayMiddleRow}>
          <View style={[styles.overlaySide, { width: FRAME_LEFT }]} />
          {/* Transparent frame window */}
          <View style={{ width: FRAME_W, height: FRAME_H }} />
          <View style={[styles.overlaySide, { flex: 1 }]} />
        </View>
        <View style={[styles.overlayBottom]} />

        {/* Amber corner guides */}
        <CornerGuides top={FRAME_TOP} left={FRAME_LEFT} width={FRAME_W} height={FRAME_H} />

        {/* Instructions */}
        <View style={[styles.instructionBox, { top: FRAME_TOP + FRAME_H + Spacing.xl }]}>
          <Text style={styles.instructionText}>
            {str(
              'Align document within the guides. Hold steady.',
              'Document ko guides ke andar rakhen. Stable rakhein.',
              'Document-ai guides-ku ulle vaiyungal. Niralaaga pidiththu koḷḷungal.',
            )}
          </Text>
        </View>
      </View>

      {/* Controls */}
      <View style={styles.controls}>
        <TouchableOpacity
          style={styles.closeBtn}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="Close camera"
        >
          <X size={24} color={Colors.cardSurface} weight="regular" />
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.captureBtn, isTakingPhoto && styles.captureBtnActive]}
          onPress={handleCapture}
          disabled={isTakingPhoto}
          accessibilityRole="button"
          accessibilityLabel="Take photo of document"
        >
          <View style={styles.captureBtnInner} />
        </TouchableOpacity>

        <View style={{ width: 80 }} />
      </View>
    </View>
  );
};

// ---- Amber Corner Guides ----
const CornerGuides: React.FC<{
  top: number; left: number; width: number; height: number;
}> = ({ top, left, width, height }) => {
  const right = left + width;
  const bottom = top + height;

  const corners = [
    // Top-left
    {
      horizontal: { left, top, width: CORNER_SIZE, height: CORNER_THICKNESS },
      vertical: { left, top, width: CORNER_THICKNESS, height: CORNER_SIZE },
    },
    // Top-right
    {
      horizontal: { left: right - CORNER_SIZE, top, width: CORNER_SIZE, height: CORNER_THICKNESS },
      vertical: { left: right - CORNER_THICKNESS, top, width: CORNER_THICKNESS, height: CORNER_SIZE },
    },
    // Bottom-left
    {
      horizontal: { left, top: bottom - CORNER_THICKNESS, width: CORNER_SIZE, height: CORNER_THICKNESS },
      vertical: { left, top: bottom - CORNER_SIZE, width: CORNER_THICKNESS, height: CORNER_SIZE },
    },
    // Bottom-right
    {
      horizontal: { left: right - CORNER_SIZE, top: bottom - CORNER_THICKNESS, width: CORNER_SIZE, height: CORNER_THICKNESS },
      vertical: { left: right - CORNER_THICKNESS, top: bottom - CORNER_SIZE, width: CORNER_THICKNESS, height: CORNER_SIZE },
    },
  ];

  return (
    <>
      {corners.map((corner, i) => (
        <React.Fragment key={i}>
          <View
            style={[styles.cornerLine, corner.horizontal]}
            pointerEvents="none"
          />
          <View
            style={[styles.cornerLine, corner.vertical]}
            pointerEvents="none"
          />
        </React.Fragment>
      ))}
    </>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  cameraPlaceholder: {
    flex: 1,
    backgroundColor: '#1A1A1A',
    justifyContent: 'center',
    alignItems: 'center',
  },
  cameraPlaceholderText: {
    color: Colors.secondaryText,
    fontSize: Typography.sizeMD,
  },
  overlayTop: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    backgroundColor: Colors.spotlightMask,
  },
  overlayMiddleRow: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: FRAME_TOP,
    height: FRAME_H,
    flexDirection: 'row',
  },
  overlaySide: {
    backgroundColor: Colors.spotlightMask,
  },
  overlayBottom: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: FRAME_TOP + FRAME_H,
    bottom: 0,
    backgroundColor: Colors.spotlightMask,
  },
  cornerLine: {
    position: 'absolute',
    backgroundColor: Colors.amber,
  },
  instructionBox: {
    position: 'absolute',
    left: Spacing.xxxl,
    right: Spacing.xxxl,
    alignItems: 'center',
  },
  instructionText: {
    fontSize: Typography.sizeSM,
    color: Colors.cardSurface,
    textAlign: 'center',
    backgroundColor: 'rgba(0,0,0,0.5)',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.sm,
  },
  controls: {
    position: 'absolute',
    bottom: Platform.OS === 'ios' ? Spacing.section : Spacing.xxxl,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.xxxl,
  },
  closeBtn: {
    minWidth: 80,
    minHeight: Sizing.touchTarget,
    justifyContent: 'center',
    alignItems: 'flex-start',
  },
  closeBtnText: {
    fontSize: Typography.sizeMD,
    color: Colors.cardSurface,
    fontWeight: Typography.weightMedium,
  },
  captureBtn: {
    width: 72,
    height: 72,
    borderRadius: BorderRadius.round,
    borderWidth: 4,
    borderColor: Colors.cardSurface,
    backgroundColor: 'transparent',
    justifyContent: 'center',
    alignItems: 'center',
  },
  captureBtnActive: {
    borderColor: Colors.amber,
  },
  captureBtnInner: {
    width: 56,
    height: 56,
    borderRadius: BorderRadius.round,
    backgroundColor: Colors.cardSurface,
  },
});
