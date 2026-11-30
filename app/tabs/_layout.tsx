// Nishan 3.0 — Bottom Tab Navigator
// Floating black rounded capsule navigation in normal physical layout flow.
// Rendered via tabBar prop in its own reserved layout region below screens — zero overlap!

import React from 'react';
import { Tabs } from 'expo-router';
import { FloatingNavTabBar } from '../../src/components/FloatingTabBar';
import { useAppStore } from '../../src/store/appStore';
import { getLocale } from '../../src/locales';

export default function TabsLayout() {
  const lang = useAppStore((s) => s.lang);
  const { t } = getLocale(lang);

  return (
    <Tabs
      tabBar={(props) => <FloatingNavTabBar {...props} />}
      screenOptions={{
        headerShown: false,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: t('tabScan') ?? 'Scan',
        }}
      />
      <Tabs.Screen
        name="samples"
        options={{
          title: t('tabSamples') ?? 'Samples',
        }}
      />
      <Tabs.Screen
        name="activity"
        options={{
          title: t('tabActivity') ?? 'Activity',
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: t('tabSettings') ?? 'Settings',
        }}
      />
    </Tabs>
  );
}
