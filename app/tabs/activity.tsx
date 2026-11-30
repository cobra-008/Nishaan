// Nishan 2.0 — Activity Tab
// Shows the last 50 documents scanned/loaded with source badge, date, and delete.
// Empty state: icon + CTA to scan or try a sample.

import React from 'react';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  FlatList,
} from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Camera, BookOpen, Image, X, ArrowRight, ClockCounterClockwise } from 'phosphor-react-native';
import { Colors, Typography, Spacing, BorderRadius, Sizing } from '../../src/theme/tokens';
import { useAppStore, ActivityItem } from '../../src/store/appStore';
import { getLocale } from '../../src/locales';

function formatDate(ts: number): string {
  const d = new Date(ts);
  const now = new Date();
  const diffMs = now.getTime() - d.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHrs = Math.floor(diffMins / 60);
  if (diffHrs < 24) return `${diffHrs}h ago`;
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

function SourceBadge({ source }: { source: ActivityItem['source'] }) {
  const configs = {
    camera: { icon: <Camera size={11} color={Colors.primaryInk} />, label: 'Camera', bg: Colors.confirmationBar },
    gallery: { icon: <Image size={11} color={Colors.mutedText} />, label: 'Gallery', bg: Colors.secondarySurface },
    sample: { icon: <BookOpen size={11} color={Colors.amber} />, label: 'Sample', bg: Colors.amberTint },
  };
  const cfg = configs[source];
  return (
    <View style={[styles.sourceBadge, { backgroundColor: cfg.bg }]}>
      {cfg.icon}
      <Text style={styles.sourceBadgeText}>{cfg.label}</Text>
    </View>
  );
}

function ActivityRow({ item, onRemove }: { item: ActivityItem; onRemove: () => void }) {
  return (
    <View style={styles.row}>
      <View style={styles.rowLeft}>
        <SourceBadge source={item.source} />
        <Text style={styles.rowTitle} numberOfLines={1}>{item.title}</Text>
        {item.subtitle ? (
          <Text style={styles.rowSubtitle} numberOfLines={1}>{item.subtitle}</Text>
        ) : null}
        <Text style={styles.rowDate}>{formatDate(item.timestamp)}</Text>
      </View>
      <Pressable
        onPress={onRemove}
        accessibilityRole="button"
        accessibilityLabel="Remove activity item"
        hitSlop={12}
        style={({ pressed }) => [styles.removeBtn, pressed && { opacity: 0.5 }]}
      >
        <X size={16} color={Colors.mutedText} weight="bold" />
      </Pressable>
    </View>
  );
}

function EmptyState() {
  return (
    <View style={styles.emptyRoot}>
      <ClockCounterClockwise size={48} color={Colors.structuralBorder} weight="thin" />
      <Text style={styles.emptyTitle}>No saved documents yet</Text>
      <Text style={styles.emptyBody}>
        Documents you scan, upload, or load from samples will appear here.
      </Text>
      <View style={styles.emptyActions}>
        <Pressable
          onPress={() => router.navigate('/tabs')}
          accessibilityRole="button"
          style={({ pressed }) => [styles.emptyBtn, styles.emptyBtnPrimary, pressed && { opacity: 0.8 }]}
        >
          <Camera size={16} color={Colors.white} />
          <Text style={styles.emptyBtnTextPrimary}>Start Scanning</Text>
        </Pressable>
        <Pressable
          onPress={() => router.navigate('/tabs/samples')}
          accessibilityRole="button"
          style={({ pressed }) => [styles.emptyBtn, pressed && { opacity: 0.8 }]}
        >
          <Text style={styles.emptyBtnTextSecondary}>Try a sample</Text>
          <ArrowRight size={14} color={Colors.primaryInk} />
        </Pressable>
      </View>
    </View>
  );
}

export default function ActivityScreen() {
  const insets = useSafeAreaInsets();
  const lang = useAppStore((s) => s.lang);
  const activityItems = useAppStore((s) => s.activityItems);
  const removeActivityItem = useAppStore((s) => s.removeActivityItem);
  const clearActivity = useAppStore((s) => s.clearActivity);
  const { t } = getLocale(lang);

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.heading}>{t('activityTitle') ?? 'Activity'}</Text>
        {activityItems.length > 0 && (
          <Pressable
            onPress={clearActivity}
            accessibilityRole="button"
            accessibilityLabel="Clear all activity"
            hitSlop={8}
          >
            <Text style={styles.clearAll}>{t('summaryClearAll') ?? 'Clear All'}</Text>
          </Pressable>
        )}
      </View>

      {activityItems.length === 0 ? (
        <EmptyState />
      ) : (
        <FlatList
          data={activityItems}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <ActivityRow
              item={item}
              onRemove={() => removeActivityItem(item.id)}
            />
          )}
          contentContainerStyle={{ paddingBottom: 24, paddingTop: 8 }}
          ItemSeparatorComponent={() => <View style={styles.separator} />}
        />
      )}

      {activityItems.length > 0 && (
        <View style={[styles.privacyBar, { paddingBottom: insets.bottom + 8 }]}>
          <Text style={styles.privacyNote}>
            All document data is processed on-device and never uploaded. Activity is local only.
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.appBackground,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.structuralBorder,
  },
  heading: {
    fontSize: Typography.sizeXL,
    fontWeight: Typography.weightSemibold,
    color: Colors.primaryInk,
    letterSpacing: -0.5,
  },
  clearAll: {
    fontSize: Typography.sizeSM,
    color: Colors.refusalRed,
    fontWeight: Typography.weightMedium,
    minWidth: 48,
    textAlign: 'right',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    gap: 12,
    backgroundColor: Colors.appBackground,
    minHeight: 48,
  },
  rowLeft: {
    flex: 1,
    gap: 3,
  },
  rowTitle: {
    fontSize: Typography.sizeMD,
    fontWeight: Typography.weightMedium,
    color: Colors.primaryInk,
  },
  rowSubtitle: {
    fontSize: Typography.sizeSM,
    color: Colors.secondaryText,
  },
  rowDate: {
    fontSize: Typography.sizeXS,
    color: Colors.mutedText,
  },
  sourceBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    alignSelf: 'flex-start',
  },
  sourceBadgeText: {
    fontSize: 10,
    fontWeight: '600',
    color: Colors.primaryInk,
    letterSpacing: 0.3,
  },
  removeBtn: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  separator: {
    height: 1,
    backgroundColor: Colors.structuralBorder,
    marginLeft: Spacing.lg,
  },
  privacyBar: {
    paddingHorizontal: Spacing.lg,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: Colors.structuralBorder,
    backgroundColor: Colors.appBackground,
  },
  privacyNote: {
    fontSize: Typography.sizeXS,
    color: Colors.mutedText,
    textAlign: 'center',
    lineHeight: 16,
  },
  emptyRoot: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.xl,
    gap: Spacing.sm,
  },
  emptyTitle: {
    fontSize: Typography.sizeLG,
    fontWeight: Typography.weightSemibold,
    color: Colors.primaryInk,
    textAlign: 'center',
  },
  emptyBody: {
    fontSize: Typography.sizeSM,
    color: Colors.mutedText,
    textAlign: 'center',
    lineHeight: 20,
  },
  emptyActions: {
    marginTop: Spacing.sm,
    gap: 10,
    alignItems: 'center',
  },
  emptyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: Colors.structuralBorder,
    minHeight: 48,
    minWidth: 48,
  },
  emptyBtnPrimary: {
    backgroundColor: Colors.primaryInk,
    borderColor: Colors.primaryInk,
  },
  emptyBtnTextPrimary: {
    fontSize: Typography.sizeMD,
    fontWeight: Typography.weightSemibold,
    color: Colors.white,
  },
  emptyBtnTextSecondary: {
    fontSize: Typography.sizeSM,
    fontWeight: Typography.weightMedium,
    color: Colors.primaryInk,
  },
});
