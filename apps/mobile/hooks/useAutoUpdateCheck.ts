import { useEffect } from 'react';
import { AppState } from 'react-native';

import { STARTUP_DELAYS } from '@/constants/motion';
import { getAutoCheck, getLastCheck } from '@/db/updatePrefs';
import { needsOnboarding } from '@/db/onboarding/onboarding';
import { shouldCheckNow } from '@/lib/updates/schedule';
import { getActiveWorkout } from '@/stores/activeWorkoutStore';
import { checkForUpdate, getUpdateState } from '@/stores/updateStore';

// The daily look for a newer version (the rules are in shouldCheckNow).
async function checkIfDue() {
  const phase = getUpdateState().phase;
  if (__DEV__ || phase !== 'idle') return; // cheap tests first: no database reads
  const [autoOn, lastCheckMs, workout, onboarding] = await Promise.all([
    getAutoCheck(),
    getLastCheck(),
    getActiveWorkout(),
    needsOnboarding(),
  ]);
  const context = { dev: __DEV__, phase, autoOn, lastCheckMs, now: Date.now(), workoutActive: workout !== null, onboarding };
  if (shouldCheckNow(context)) await checkForUpdate();
}

// Runs a few seconds after the app opens (so Home loads first) and each time it comes back.
export function useAutoUpdateCheck(): void {
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const soon = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        checkIfDue().catch((e) => console.warn('[updates] automatic check failed', e));
      }, STARTUP_DELAYS.updateCheckMs);
    };
    soon();
    const sub = AppState.addEventListener('change', (state) => state === 'active' && soon());
    return () => {
      clearTimeout(timer);
      sub.remove();
    };
  }, []);
}
