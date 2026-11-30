// app/index.tsx — Nishan 2.0 entry gate
// First-time users → /onboarding; returning users → /tabs (CameraFirstScreen + bottom tabs).

import { useEffect } from 'react';
import { router } from 'expo-router';
import { useAppStore } from '../src/store/appStore';

export default function IndexEntry() {
  const onboardingComplete = useAppStore((s) => s.onboardingComplete);

  useEffect(() => {
    if (!onboardingComplete) {
      router.replace('/onboarding');
    } else {
      router.replace('/tabs');
    }
  }, [onboardingComplete]);

  return null;
}
