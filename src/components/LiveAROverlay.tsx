// Nishan 3.0 — Live Camera AR Overlay
// Renders SVG spotlight dim mask, crisp amber highlight borders, and gutter-positioned numbered badges.
//
// BADGES: Positioned in left gutter OUTSIDE the highlight box — never obscuring medical values.
// If gutter space is insufficient, omit the number badge and use border only.

import React from 'react';
import { View, StyleSheet, TouchableOpacity, Text } from 'react-native';
import Svg, { Defs, Mask, Rect } from 'react-native-svg';
import { FindingVerdict, NormalizedBBox } from '../engine/validator';
import { Colors, Typography } from '../theme/tokens';
import { Matrix3x3, FrameStability } from '../vision/types';
import { projectBBox } from '../vision/homography';

interface LiveAROverlayProps {
  findings?: FindingVerdict[];
  homographyMatrix?: Matrix3x3 | null;
  overlayEnabled: boolean;
  stabilityStatus: FrameStability;
  activeFindingIndex: number | null;
  onSelectFinding: (finding: FindingVerdict, index: number) => void;
  viewWidth: number;
  viewHeight: number;
}

export const LiveAROverlay: React.FC<LiveAROverlayProps> = ({
  findings = [],
  homographyMatrix,
  overlayEnabled,
  stabilityStatus,
  activeFindingIndex,
  onSelectFinding,
  viewWidth,
  viewHeight,
}) => {
  if (viewWidth <= 0 || viewHeight <= 0) return null;

  const drawFindings = findings.filter(
    (f) => f.type === 'draw' && f.bbox && f.bbox.w > 0 && f.bbox.h > 0
  );

  // Hide highlights when alignment is lost (anti-drift protection)
  const isAligned = stabilityStatus !== 'unstable';
  const hasHighlights = overlayEnabled && isAligned && drawFindings.length > 0;

  // Compute pixel boxes, applying homography when available
  const pixelBoxes = drawFindings.map((finding) => {
    let bbox: NormalizedBBox = finding.bbox;
    if (homographyMatrix) {
      bbox = projectBBox(finding.bbox, homographyMatrix);
    }
    const x = Math.max(0, bbox.x * viewWidth);
    const y = Math.max(0, bbox.y * viewHeight);
    const w = Math.max(24, Math.min(viewWidth - x, bbox.w * viewWidth));
    const h = Math.max(14, Math.min(viewHeight - y, bbox.h * viewHeight));
    return { finding, x, y, w, h };
  });

  // De-overlap: sort by y, prevent adjacent box overflow
  const sortedBoxes = [...pixelBoxes].sort((a, b) => a.y - b.y);
  for (let i = 0; i < sortedBoxes.length - 1; i++) {
    const curr = sortedBoxes[i];
    const next = sortedBoxes[i + 1];
    const horizontalOverlap = curr.x < next.x + next.w && curr.x + curr.w > next.x;
    if (horizontalOverlap && curr.y + curr.h > next.y - 1) {
      curr.h = Math.max(10, next.y - curr.y - 1);
    }
  }

  // Badge gutter: 28px to the left of the highlight box
  const BADGE_SIZE = 22;
  const GUTTER = 30;

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
      {/* SVG Dim Mask + Amber Borders */}
      {hasHighlights && (
        <Svg
          width={viewWidth}
          height={viewHeight}
          style={StyleSheet.absoluteFill}
          pointerEvents="none"
        >
          <Defs>
            <Mask id="spotlightMask">
              <Rect x="0" y="0" width={viewWidth} height={viewHeight} fill="#FFFFFF" />
              {pixelBoxes.map((box, idx) => (
                <Rect
                  key={`hole-${idx}`}
                  x={box.x}
                  y={box.y}
                  width={box.w}
                  height={box.h}
                  rx={3}
                  ry={3}
                  fill="#000000"
                />
              ))}
            </Mask>
          </Defs>

          {/* Dark mask outside matched regions */}
          <Rect
            x="0" y="0"
            width={viewWidth} height={viewHeight}
            fill={Colors.spotlightMask}
            mask="url(#spotlightMask)"
          />

          {/* Crisp amber highlight borders */}
          {pixelBoxes.map((box, idx) => (
            <Rect
              key={`border-${idx}`}
              x={box.x}
              y={box.y}
              width={box.w}
              height={box.h}
              rx={3}
              ry={3}
              fill="transparent"
              stroke={Colors.amber}
              strokeWidth={idx === activeFindingIndex ? 2.5 : 1.5}
            />
          ))}
        </Svg>
      )}

      {/* Touch targets + Gutter badges */}
      {hasHighlights &&
        pixelBoxes.map((box, idx) => {
          const tagNumber = box.finding.tagIndex ?? idx + 1;
          const isActive = idx === activeFindingIndex;
          // Badge sits in gutter to the LEFT of the highlighted row
          const badgeX = Math.max(2, box.x - GUTTER);
          const badgeY = box.y + (box.h - BADGE_SIZE) / 2;
          const hasGutter = box.x >= GUTTER + 2;

          return (
            <React.Fragment key={`find-${idx}`}>
              {/* Transparent touch target over entire highlight row */}
              <TouchableOpacity
                hitSlop={{ top: 4, bottom: 4, left: 4, right: 4 }}
                style={[
                  styles.highlightTouchArea,
                  {
                    left: box.x,
                    top: box.y,
                    width: box.w,
                    height: Math.max(box.h, 48),
                  },
                ]}
                activeOpacity={0.6}
                onPress={() => onSelectFinding(box.finding, idx)}
              />
              {/* Gutter badge — only when there's space; never overlays the value */}
              {hasGutter && (
                <View
                  pointerEvents="none"
                  style={[
                    styles.badge,
                    isActive && styles.badgeActive,
                    { left: badgeX, top: badgeY, width: BADGE_SIZE, height: BADGE_SIZE, borderRadius: BADGE_SIZE / 2 },
                  ]}
                >
                  <Text style={styles.badgeText}>{tagNumber}</Text>
                </View>
              )}
            </React.Fragment>
          );
        })}

      {/* Corner alignment guides (shown when no active highlights) */}
      {!hasHighlights && (
        <View style={styles.alignmentGuideContainer} pointerEvents="none">
          <View style={[styles.cornerGuide, styles.cornerTL]} />
          <View style={[styles.cornerGuide, styles.cornerTR]} />
          <View style={[styles.cornerGuide, styles.cornerBL]} />
          <View style={[styles.cornerGuide, styles.cornerBR]} />
        </View>
      )}

      {/* Anti-drift warning */}
      {stabilityStatus === 'unstable' && hasHighlights && (
        <View style={styles.stabilityWarning} pointerEvents="none">
          <Text style={styles.stabilityWarningText}>Hold phone steady to realign</Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  highlightTouchArea: {
    position: 'absolute',
    zIndex: 60,
  },
  badge: {
    position: 'absolute',
    backgroundColor: Colors.amber,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: Colors.primaryInk,
    zIndex: 61,
  },
  badgeActive: {
    backgroundColor: Colors.primaryInk,
    borderColor: Colors.amber,
  },
  badgeText: {
    fontFamily: Typography.fontMono,
    fontSize: 11,
    fontWeight: '800',
    color: Colors.white,
    textAlign: 'center',
  },
  alignmentGuideContainer: {
    ...StyleSheet.absoluteFill,
    marginHorizontal: '8%',
    marginVertical: '12%',
  },
  cornerGuide: {
    position: 'absolute',
    width: 28,
    height: 28,
    borderColor: Colors.amber,
  },
  cornerTL: { top: 0, left: 0, borderTopWidth: 2, borderLeftWidth: 2 },
  cornerTR: { top: 0, right: 0, borderTopWidth: 2, borderRightWidth: 2 },
  cornerBL: { bottom: 0, left: 0, borderBottomWidth: 2, borderLeftWidth: 2 },
  cornerBR: { bottom: 0, right: 0, borderBottomWidth: 2, borderRightWidth: 2 },
  stabilityWarning: {
    position: 'absolute',
    top: 68,
    alignSelf: 'center',
    backgroundColor: Colors.confirmationBar,
    borderColor: Colors.amber,
    borderWidth: 1,
    borderRadius: 4,
    paddingHorizontal: 16,
    paddingVertical: 8,
    zIndex: 90,
  },
  stabilityWarningText: {
    fontFamily: Typography.fontPrimary,
    fontSize: 14,
    fontWeight: '600',
    color: Colors.primaryInk,
  },
});
