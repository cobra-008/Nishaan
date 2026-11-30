// Nishan 3.0 — FloatingNavTabBar
// Floating black rounded navigation capsule in its own reserved physical layout region.
// Implements normal flex flow: rendered BELOW the screen container, NEVER overlapping it.
//
// Features:
//   - Equal flexible width (flex: 1) for all 4 tabs: Scan, Samples, Activity, Settings
//   - Black rounded capsule (#11131B) with crisp white active-tab pill (#FFFFFF)
//   - Pure black icons/text (#11131B) on active tab; high-contrast light gray (#9CA3AF) on inactive tabs
//   - Minimum 48dp touch targets on all tabs
//   - Hides completely when keyboard opens (0 height) to maximize vertical space
//   - Safe-area bottom inset included in the reserved layout region

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Platform,
  Keyboard,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import {
  Camera,
  BookOpen,
  ClockCounterClockwise,
  GearSix,
} from 'phosphor-react-native';
import { Colors, Typography, Spacing, BorderRadius, Sizing, Shadows } from '../theme/tokens';
import { getLocale } from '../locales';
import { useAppStore } from '../store/appStore';

export interface FloatingNavTabBarProps {
  state: {
    routes: { key: string; name: string }[];
    index: number;
  };
  descriptors?: Record<string, any>;
  navigation?: any;
  navigateToTab?: (routeKey: string) => void;
  emitter?: any;
  insets?: any;
}

export function FloatingNavTabBar({
  state,
  descriptors = {},
  navigation,
  navigateToTab,
  emitter,
}: FloatingNavTabBarProps) {
  const insets = useSafeAreaInsets();
  const lang = useAppStore((s) => s.lang);
  const { t } = getLocale(lang);
  const [keyboardVisible, setKeyboardVisible] = useState(false);

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const showSub = Keyboard.addListener(showEvent, () => setKeyboardVisible(true));
    const hideSub = Keyboard.addListener(hideEvent, () => setKeyboardVisible(false));
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  // When keyboard opens, hide navigation completely so composer sits above keyboard
  if (keyboardVisible) {
    return null;
  }

  const tabIcons: Record<string, any> = {
    index: Camera,
    samples: BookOpen,
    activity: ClockCounterClockwise,
    settings: GearSix,
  };

  const tabLabels: Record<string, string> = {
    index: t('tabScan') ?? 'Scan',
    samples: t('tabSamples') ?? 'Samples',
    activity: t('tabActivity') ?? 'Activity',
    settings: t('tabSettings') ?? 'Settings',
  };

  return (
    <View style={[styles.reservedRegion, { paddingBottom: Math.max(insets.bottom, 8) }]}>
      <View style={styles.floatingCapsule}>
        {state.routes.map((route, index) => {
          const isFocused = state.index === index;
          const IconComponent = tabIcons[route.name] || Camera;
          const label = tabLabels[route.name] || route.name;

          const onPress = () => {
            if (isFocused) return;

            if (navigateToTab) {
              navigateToTab(route.key);
            } else if (navigation) {
              const event = navigation.emit({
                type: 'tabPress',
                target: route.key,
                canPreventDefault: true,
              });

              if (!event?.defaultPrevented) {
                navigation.navigate(route.name);
              }
            }
          };

          return (
            <TouchableOpacity
              key={route.key}
              onPress={onPress}
              accessibilityRole="button"
              accessibilityState={isFocused ? { selected: true } : {}}
              accessibilityLabel={label}
              style={[
                styles.tabItem,
                isFocused && styles.tabItemActive,
              ]}
              activeOpacity={0.8}
            >
              <IconComponent
                size={18}
                color={isFocused ? '#11131B' : '#9CA3AF'}
                weight={isFocused ? 'bold' : 'regular'}
              />
              <Text
                style={[
                  styles.tabLabel,
                  isFocused ? styles.tabLabelActive : styles.tabLabelInactive,
                ]}
                numberOfLines={1}
              >
                {label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

// Backward-compatible standalone FloatingTabBar component if imported elsewhere
export type TabName = 'scan' | 'samples' | 'activity' | 'settings';
export interface FloatingTabBarProps {
  activeTab: TabName;
  onTabPress: (tab: TabName) => void;
  hidden?: boolean;
  bottomInset?: number;
}

export const FloatingTabBar: React.FC<FloatingTabBarProps> = ({
  activeTab,
  onTabPress,
  hidden = false,
  bottomInset = 0,
}) => {
  if (hidden) return null;

  const TABS: { name: TabName; label: string; Icon: any }[] = [
    { name: 'scan', label: 'Scan', Icon: Camera },
    { name: 'samples', label: 'Samples', Icon: BookOpen },
    { name: 'activity', label: 'Activity', Icon: ClockCounterClockwise },
    { name: 'settings', label: 'Settings', Icon: GearSix },
  ];

  return (
    <View style={[styles.reservedRegion, { paddingBottom: Math.max(bottomInset, 8) }]}>
      <View style={styles.floatingCapsule}>
        {TABS.map((tab) => {
          const isFocused = tab.name === activeTab;
          const Icon = tab.Icon;
          return (
            <TouchableOpacity
              key={tab.name}
              onPress={() => onTabPress(tab.name)}
              accessibilityRole="button"
              accessibilityState={isFocused ? { selected: true } : {}}
              accessibilityLabel={tab.label}
              style={[styles.tabItem, isFocused && styles.tabItemActive]}
              activeOpacity={0.8}
            >
              <Icon
                size={18}
                color={isFocused ? '#11131B' : '#9CA3AF'}
                weight={isFocused ? 'bold' : 'regular'}
              />
              <Text
                style={[
                  styles.tabLabel,
                  isFocused ? styles.tabLabelActive : styles.tabLabelInactive,
                ]}
                numberOfLines={1}
              >
                {tab.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  reservedRegion: {
    backgroundColor: Colors.appBackground,
    paddingTop: 6,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    width: '100%',
  },
  floatingCapsule: {
    flexDirection: 'row',
    backgroundColor: '#11131B',
    borderRadius: 999,
    padding: 4,
    width: '100%',
    maxWidth: 440,
    alignItems: 'center',
    justifyContent: 'space-between',
    // Elevation and shadow for floating appearance
    shadowColor: '#11131B',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 8,
  },
  tabItem: {
    flex: 1, // Equal flexible width for all 4 tabs
    height: 48, // Minimum 48dp touch target
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 999,
    gap: 2,
    paddingHorizontal: 4,
    backgroundColor: 'transparent',
  },
  tabItemActive: {
    backgroundColor: '#FFFFFF', // High-contrast crisp white pill on black capsule
  },
  tabLabel: {
    fontSize: 11,
    letterSpacing: 0.2,
  },
  tabLabelActive: {
    color: '#11131B', // Pure black on white pill
    fontWeight: '700',
  },
  tabLabelInactive: {
    color: '#9CA3AF', // Clear, readable light gray on black capsule
    fontWeight: '500',
  },
});
