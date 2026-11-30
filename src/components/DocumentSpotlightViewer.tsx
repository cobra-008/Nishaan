// DocumentSpotlightViewer
// Renders the document image with SVG cutout spotlight mask,
// amber highlight boxes, numbered tags, zoom controls, and tap-to-inspect.

import React, { useState, useCallback, useRef } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  Text,
  Dimensions,
  ScrollView,
  Image,
  Platform,
} from 'react-native';
import { Eye, Camera } from 'phosphor-react-native';
import Svg, { Defs, Mask, Rect, Path } from 'react-native-svg';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
} from 'react-native-reanimated';
import { GestureDetector, Gesture } from 'react-native-gesture-handler';
import { Colors, Typography, Spacing, BorderRadius, Sizing } from '../theme/tokens';
import { FindingVerdict, NormalizedBBox } from '../engine/validator';
import { SampleDocumentPage } from './SampleDocumentPage';
import { PageNavigator } from './PageNavigator';
import { DetectedDocType } from '../store/appStore';

interface Props {
  imageUri: string | null;
  imageWidth: number;
  imageHeight: number;
  findings: FindingVerdict[];
  overlayEnabled: boolean;
  onToggleOverlay: () => void;
  onTapFinding: (finding: FindingVerdict) => void;
  onScanNew: () => void;
  activeFindingIndex?: number | null;
  docType?: DetectedDocType | null;
  currentPage?: number;
  totalPages?: number;
  onPageChange?: (page: number) => void;
}

const { width: SCREEN_W } = Dimensions.get('window');
const TRAY_PADDING = Spacing.xl;
const VIEWER_WIDTH = SCREEN_W - TRAY_PADDING * 2;

const ZOOM_LEVELS = [1.0, 1.4, 2.0] as const;

export const DocumentSpotlightViewer: React.FC<Props> = ({
  imageUri,
  imageWidth,
  imageHeight,
  findings,
  overlayEnabled,
  onToggleOverlay,
  onTapFinding,
  onScanNew,
  activeFindingIndex,
  docType,
  currentPage,
  totalPages,
  onPageChange,
}) => {
  const [zoomIndex, setZoomIndex] = useState(0);

  // Reanimated shared values for smooth pinch-to-zoom & pan
  const scale = useSharedValue(1);
  const savedScale = useSharedValue(1);
  const translateX = useSharedValue(0);
  const savedTranslateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const savedTranslateY = useSharedValue(0);

  // Base rendered dimensions
  const aspectRatio = (imageHeight && imageWidth && imageWidth > 0) ? imageHeight / imageWidth : 1.414;
  const renderedW = VIEWER_WIDTH;
  const renderedH = renderedW * aspectRatio;

  const drawFindings = findings.filter(
    (f) => f.type === 'draw' && (!currentPage || !f.page || f.page === currentPage)
  );

  const handleZoomToggle = useCallback(() => {
    const nextIndex = (zoomIndex + 1) % ZOOM_LEVELS.length;
    setZoomIndex(nextIndex);
    const nextZoom = ZOOM_LEVELS[nextIndex];
    scale.value = withTiming(nextZoom, { duration: 250 });
    savedScale.value = nextZoom;
    if (nextZoom === 1.0) {
      translateX.value = withTiming(0, { duration: 250 });
      savedTranslateX.value = 0;
      translateY.value = withTiming(0, { duration: 250 });
      savedTranslateY.value = 0;
    }
  }, [zoomIndex]);

  // Gestures: Pinch & Pan
  const pinchGesture = Gesture.Pinch()
    .onUpdate((e) => {
      scale.value = Math.max(1, Math.min(savedScale.value * e.scale, 4));
    })
    .onEnd(() => {
      savedScale.value = scale.value;
    });

  const panGesture = Gesture.Pan()
    .onUpdate((e) => {
      if (scale.value > 1) {
        translateX.value = savedTranslateX.value + e.translationX;
        translateY.value = savedTranslateY.value + e.translationY;
      }
    })
    .onEnd(() => {
      savedTranslateX.value = translateX.value;
      savedTranslateY.value = translateY.value;
    });

  const doubleTapGesture = Gesture.Tap()
    .numberOfTaps(2)
    .onEnd(() => {
      if (scale.value > 1.2) {
        scale.value = withTiming(1, { duration: 200 });
        savedScale.value = 1;
        translateX.value = withTiming(0, { duration: 200 });
        savedTranslateX.value = 0;
        translateY.value = withTiming(0, { duration: 200 });
        savedTranslateY.value = 0;
      } else {
        scale.value = withTiming(1.8, { duration: 200 });
        savedScale.value = 1.8;
      }
    });

  const combinedGesture = Gesture.Simultaneous(pinchGesture, panGesture, doubleTapGesture);

  const animatedContainerStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: translateX.value },
      { translateY: translateY.value },
      { scale: scale.value },
    ],
  }));

  // Convert normalized bbox to pixel coords in rendered image
  const toPixels = (bbox: NormalizedBBox) => ({
    left: bbox.x * renderedW,
    top: bbox.y * renderedH,
    width: bbox.w * renderedW,
    height: bbox.h * renderedH,
  });

  return (
    <View style={styles.tray}>
      {/* Multipage Page Navigator */}
      {totalPages && totalPages > 1 ? (
        <PageNavigator
          currentPage={currentPage || 1}
          totalPages={totalPages}
          onPageChange={onPageChange || (() => {})}
        />
      ) : null}

      {/* Viewer Controls */}
      <View style={styles.controls}>
        <TouchableOpacity
          style={styles.controlBtn}
          onPress={onToggleOverlay}
          accessibilityRole="button"
          accessibilityLabel={overlayEnabled ? 'Turn overlay off' : 'Turn overlay on'}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Eye size={18} color={overlayEnabled ? Colors.primaryInk : Colors.secondaryText} weight="regular" />
          <Text style={styles.controlBtnText}>
            {overlayEnabled ? 'Overlay On' : 'Overlay Off'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.controlBtn}
          onPress={handleZoomToggle}
          accessibilityRole="button"
          accessibilityLabel={`Zoom ${ZOOM_LEVELS[zoomIndex]}x. Tap to cycle.`}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Text style={styles.controlBtnText}>{ZOOM_LEVELS[zoomIndex]}x</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.controlBtn, styles.scanNewBtn]}
          onPress={onScanNew}
          accessibilityRole="button"
          accessibilityLabel="Scan new document"
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Camera size={18} color={Colors.primaryInk} weight="regular" />
          <Text style={styles.scanNewText}>Scan New</Text>
        </TouchableOpacity>
      </View>

      {/* Document Area with Pinch/Pan Gesture Support */}
      <View style={styles.scrollArea}>
        <GestureDetector gesture={combinedGesture}>
          <Animated.View style={[styles.documentContainer, { width: renderedW, height: renderedH }, animatedContainerStyle]}>
            {/* Document Image or Deterministic Realistic Sample Document */}
            {imageUri && !imageUri.startsWith('sample://') ? (
              <Image
                source={{ uri: imageUri }}
                style={[styles.documentImage, { width: renderedW, height: renderedH }]}
                resizeMode="contain"
              />
            ) : (
              <SampleDocumentPage
                width={renderedW}
                height={renderedH}
                docType={docType ?? 'blood_report'}
                sampleId={imageUri}
              />
            )}

            {/* SVG Spotlight Mask */}
            {overlayEnabled && drawFindings.length > 0 && (
              <SpotlightMask
                width={renderedW}
                height={renderedH}
                findings={drawFindings}
                toPixels={toPixels}
              />
            )}

            {/* Amber Highlight Boxes and Numbered Tags */}
            {drawFindings.map((finding) => {
              if (!finding.bbox) return null;
              const px = toPixels(finding.bbox);
              const isActive = activeFindingIndex === finding.tagIndex;

              return (
                <TouchableOpacity
                  key={`highlight-${finding.rowIndex}`}
                  style={[
                    styles.highlightBox,
                    {
                      left: px.left,
                      top: px.top,
                      width: px.width,
                      height: px.height,
                      borderColor: isActive ? Colors.amber : Colors.amber,
                      borderWidth: isActive ? 3 : 2,
                    },
                  ]}
                  onPress={() => onTapFinding(finding)}
                  accessibilityRole="button"
                  accessibilityLabel={`Finding ${finding.tagIndex}: ${finding.label}`}
                >
                  {/* Numbered Tag */}
                  <View style={styles.numberTag}>
                    <Text style={styles.numberTagText}>{finding.tagIndex}</Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </Animated.View>
        </GestureDetector>
      </View>
    </View>
  );
};

// ---- SVG Cutout Spotlight Mask ----
// Renders a dark overlay OUTSIDE matched regions, leaving them bright
const SpotlightMask: React.FC<{
  width: number;
  height: number;
  findings: FindingVerdict[];
  toPixels: (bbox: NormalizedBBox) => { left: number; top: number; width: number; height: number };
}> = ({ width, height, findings, toPixels }) => {
  // Build SVG path: full rect minus each cutout
  // Using even-odd fill rule to create "holes"
  const fullRect = `M 0 0 L ${width} 0 L ${width} ${height} L 0 ${height} Z`;

  const cutouts = findings
    .filter(f => f.bbox)
    .map(f => {
      const px = toPixels(f.bbox!);
      const l = px.left - 2;
      const t = px.top - 2;
      const r = l + px.width + 4;
      const b = t + px.height + 4;
      return `M ${l} ${t} L ${r} ${t} L ${r} ${b} L ${l} ${b} Z`;
    })
    .join(' ');

  return (
    <Svg
      width={width}
      height={height}
      style={StyleSheet.absoluteFill}
      pointerEvents="none"
    >
      <Path
        d={`${fullRect} ${cutouts}`}
        fill={Colors.spotlightMask}
        fillRule="evenodd"
      />
    </Svg>
  );
};

// ---- Sample Document Visual Placeholder ----
// Renders a styled fake document when no real image is loaded
const SampleDocumentPlaceholder: React.FC<{
  width: number;
  height: number;
  docType: 'blood_report' | 'hospital_bill';
}> = ({ width, height, docType }) => {
  const rows = docType === 'blood_report'
    ? [
        { name: 'Hemoglobin', val: '13.8 g/dL', range: '13.0-17.0', normal: true },
        { name: 'Fasting Glucose', val: '126 mg/dL', range: '70-100', normal: false },
        { name: 'HbA1c', val: '6.8 %', range: '4.0-5.6', normal: false },
        { name: 'Creatinine', val: '0.9 mg/dL', range: '0.7-1.3', normal: true },
        { name: 'Total Cholesterol', val: '182 mg/dL', range: '<200', normal: true },
        { name: 'TSH', val: '2.4 mIU/L', range: '0.4-4.0', normal: true },
        { name: 'Urea', val: '28 mg/dL', range: '15-45', normal: true },
        { name: 'Bilirubin Total', val: '0.7 mg/dL', range: '0.2-1.2', normal: true },
        { name: 'SGPT / ALT', val: '---', range: '7-56', normal: true, smudged: true },
        { name: 'RBC Count', val: '5.1 m/uL', range: '4.5-5.9', normal: true },
      ]
    : [
        { name: 'Consultation Fee', val: 'Rs 500', range: '', normal: true },
        { name: 'Blood Test Panel', val: 'Rs 1,800', range: '', normal: false },
        { name: 'ECG', val: 'Rs 350', range: '', normal: true },
        { name: 'X-Ray Chest', val: 'Rs 1,200', range: '', normal: true },
        { name: 'Ultrasound Abdomen', val: 'Rs 2,500', range: '', normal: false },
        { name: 'Medicines', val: 'Rs 875', range: '', normal: true },
        { name: 'Consultation Fee', val: 'Rs 500', range: '', normal: false, duplicate: true },
        { name: 'Room Charges (1 day)', val: 'Rs 3,200', range: '', normal: false },
      ];

  const headerText = docType === 'blood_report'
    ? 'KAVERI DIAGNOSTICS'
    : 'SRI BALAJI MULTISPECIALITY HOSPITAL';
  const subText = docType === 'blood_report'
    ? 'Comprehensive Blood Panel Report'
    : 'Patient Bill - OPD Visit';

  return (
    <View style={[styles.placeholder, { width, height, backgroundColor: Colors.cardSurface }]}>
      {/* Header */}
      <View style={styles.placeholderHeader}>
        <Text style={[styles.placeholderTitle, { fontSize: width * 0.045 }]}>
          {headerText}
        </Text>
        <Text style={[styles.placeholderSubtitle, { fontSize: width * 0.028 }]}>
          {subText}
        </Text>
        <View style={[styles.placeholderDivider, { borderColor: Colors.structuralBorder }]} />
        <View style={styles.placeholderColHeaders}>
          {docType === 'blood_report' ? (
            <>
              <Text style={[styles.colHeader, { flex: 3, fontSize: width * 0.025 }]}>TEST NAME</Text>
              <Text style={[styles.colHeader, { flex: 2, fontSize: width * 0.025 }]}>VALUE</Text>
              <Text style={[styles.colHeader, { flex: 2, fontSize: width * 0.025 }]}>UNIT</Text>
              <Text style={[styles.colHeader, { flex: 2, fontSize: width * 0.025 }]}>RANGE</Text>
            </>
          ) : (
            <>
              <Text style={[styles.colHeader, { flex: 4, fontSize: width * 0.025 }]}>DESCRIPTION</Text>
              <Text style={[styles.colHeader, { flex: 1, fontSize: width * 0.025 }]}>QTY</Text>
              <Text style={[styles.colHeader, { flex: 2, fontSize: width * 0.025 }]}>AMOUNT</Text>
            </>
          )}
        </View>
      </View>

      {/* Rows */}
      {rows.map((row: any, i: number) => (
        <View
          key={i}
          style={[
            styles.placeholderRow,
            {
              borderBottomColor: Colors.structuralBorder,
              backgroundColor: row.smudged
                ? '#E8E4DC'
                : row.duplicate
                ? Colors.amberLight
                : 'transparent',
              opacity: row.smudged ? 0.5 : 1,
            },
          ]}
        >
          <Text style={[styles.rowName, { flex: docType === 'blood_report' ? 3 : 4, fontSize: width * 0.026 }]}>
            {row.name}
          </Text>
          {docType === 'blood_report' ? (
            <>
              <Text style={[styles.rowValue, {
                flex: 2, fontSize: width * 0.026,
                color: !row.normal ? Colors.refusalRed : Colors.primaryInk,
                fontFamily: 'monospace',
              }]}>
                {row.smudged ? '- - -' : row.val.split(' ')[0]}
              </Text>
              <Text style={[styles.rowValue, { flex: 2, fontSize: width * 0.026 }]}>
                {row.smudged ? '' : row.val.split(' ')[1] ?? ''}
              </Text>
              <Text style={[styles.rowRange, { flex: 2, fontSize: width * 0.026 }]}>
                {row.range}
              </Text>
            </>
          ) : (
            <>
              <Text style={[styles.rowValue, { flex: 1, fontSize: width * 0.026 }]}>1</Text>
              <Text style={[styles.rowValue, {
                flex: 2, fontSize: width * 0.026,
                color: !row.normal ? Colors.refusalRed : Colors.primaryInk,
                fontFamily: 'monospace',
              }]}>
                {row.val}
              </Text>
            </>
          )}
        </View>
      ))}

      {/* Footer */}
      <View style={styles.placeholderFooter}>
        <Text style={[styles.placeholderFooterText, { fontSize: width * 0.022 }]}>
          Sample document for demonstration. All values are fictional.
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  tray: {
    flex: 1,
    backgroundColor: Colors.documentTray,
    paddingHorizontal: TRAY_PADDING,
    paddingVertical: Spacing.lg,
  },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  controlBtn: {
    minHeight: Sizing.touchTarget,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    borderWidth: Sizing.borderThin,
    borderColor: Colors.structuralBorder,
    borderRadius: BorderRadius.sm,
    backgroundColor: Colors.cardSurface,
    justifyContent: 'center',
    alignItems: 'center',
  },
  controlBtnText: {
    fontSize: Typography.sizeSM,
    color: Colors.primaryInk,
    fontWeight: Typography.weightMedium,
  },
  scanNewBtn: {
    marginLeft: 'auto',
    backgroundColor: Colors.primaryInk,
    borderColor: Colors.primaryInk,
  },
  scanNewText: {
    fontSize: Typography.sizeSM,
    color: Colors.cardSurface,
    fontWeight: Typography.weightMedium,
  },
  scrollArea: {
    flex: 1,
  },
  documentContainer: {
    position: 'relative',
    overflow: 'hidden',
    borderRadius: BorderRadius.sm,
    borderWidth: Sizing.borderThin,
    borderColor: Colors.structuralBorder,
  },
  documentImage: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
  highlightBox: {
    position: 'absolute',
    borderRadius: 2,
  },
  numberTag: {
    position: 'absolute',
    top: -12,
    right: -1,
    width: Sizing.tagBadge,
    height: Sizing.tagBadge,
    borderRadius: BorderRadius.round,
    backgroundColor: Colors.amber,
    justifyContent: 'center',
    alignItems: 'center',
  },
  numberTagText: {
    fontSize: 11,
    fontWeight: Typography.weightBold,
    color: Colors.primaryInk,
    fontFamily: 'monospace',
  },

  // Placeholder styles
  placeholder: {
    padding: Spacing.lg,
  },
  placeholderHeader: {
    marginBottom: Spacing.md,
  },
  placeholderTitle: {
    fontWeight: Typography.weightBold,
    color: Colors.primaryInk,
    letterSpacing: 1,
    marginBottom: Spacing.xs,
  },
  placeholderSubtitle: {
    color: Colors.secondaryText,
    marginBottom: Spacing.sm,
  },
  placeholderDivider: {
    borderBottomWidth: 1,
    marginBottom: Spacing.sm,
  },
  placeholderColHeaders: {
    flexDirection: 'row',
    paddingBottom: Spacing.xs,
    borderBottomWidth: 1,
    borderBottomColor: Colors.structuralBorder,
  },
  colHeader: {
    fontWeight: Typography.weightSemibold,
    color: Colors.secondaryText,
    letterSpacing: 0.5,
  },
  placeholderRow: {
    flexDirection: 'row',
    paddingVertical: Spacing.xs + 2,
    borderBottomWidth: 1,
  },
  rowName: {
    color: Colors.primaryInk,
    flexWrap: 'wrap',
  },
  rowValue: {
    color: Colors.primaryInk,
  },
  rowRange: {
    color: Colors.secondaryText,
    fontFamily: 'monospace',
  },
  placeholderFooter: {
    marginTop: Spacing.md,
    paddingTop: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: Colors.structuralBorder,
  },
  placeholderFooterText: {
    color: Colors.secondaryText,
    textAlign: 'center',
  },
});
