import { useCallback, useEffect, useState } from 'react';
import { getLinkingURL } from 'expo-linking';
import { useReducedMotion } from 'react-native-reanimated';

import { LAUNCH_MOTION } from '@/constants/motion';
import { STORAGE_KEYS } from '@/constants/storage';
import { getString, setString } from '@/db/appState/appState';
import { getWorkoutCards } from '@/db/feed/cards';
import { loadOpener } from '@/db/home/opener';
import { needsOnboarding } from '@/db/onboarding/onboarding';
import { dayKey, startOfWeek } from '@/lib/date';
import { markLaunchPlayed } from '@/lib/home/opening';
import { getActiveWorkout } from '@/stores/activeWorkoutStore';
import type { Launch } from '@/types/launch';

let asked = false; // Android can rebuild the screen of an app that never closed: no second launch

// The launch animation of this start: undefined while deciding, null for none.
export function useLaunch(): { launch: Launch | null | undefined; endLaunch: () => void } {
  const still = useReducedMotion();
  const [launch, setLaunch] = useState<Launch | null | undefined>(asked || still ? null : undefined);
  useEffect(() => {
    if (asked) return;
    asked = true;
    if (still) return;
    void decide().then((next) => {
      if (next) {
        markLaunchPlayed();
        setString(STORAGE_KEYS.launchDay, dayKey(next.now)).catch((e) => console.warn('[launch] day not saved', e));
      }
      setLaunch(next);
    });
  }, [still]);
  const endLaunch = useCallback(() => setLaunch(null), []);
  return { launch, endLaunch };
}

async function decide(): Promise<Launch | null> {
  const late = new Promise<null>((resolve) => setTimeout(() => resolve(null), LAUNCH_MOTION.readMaxMs));
  try {
    return await Promise.race([read(), late]);
  } catch (e) {
    console.warn('[launch] skipped', e);
    return null;
  }
}

// It lands on Home's START, so only when Home is what opens, with nothing over it.
async function read(): Promise<Launch | null> {
  const url = getLinkingURL();
  if (url && !/^hevier:\/*$/.test(url)) return null;
  const [running, questions] = await Promise.all([getActiveWorkout(), needsOnboarding()]);
  if (running || questions) return null;
  const now = new Date();
  const [opener, workouts, lastDay] = await Promise.all([loadOpener(now), getWorkoutCards(), getString(STORAGE_KEYS.launchDay)]);
  const week = startOfWeek(now).getTime();
  return {
    opener,
    bluePlates: workouts.filter((w) => Date.parse(w.startTime) >= week).length,
    quick: lastDay === dayKey(now),
    now,
  };
}
