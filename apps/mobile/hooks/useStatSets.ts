import { useCallback, useState } from 'react';
import { AppState } from 'react-native';
import { useFocusEffect } from 'expo-router';

import { getStatSets } from '@/db/stats/statSets';
import { effortWeights } from '@/lib/training/effort';
import type { StatSet } from '@/types/stats';

// Every logged set, for the Statistics pages. Read again when the app comes back: Android
// doesn't reopen the page, so "now" would stay on the day it was first opened.
export function useStatSets(): { sets: StatSet[]; weights: number[]; now: Date } | null {
  const [loaded, setLoaded] = useState<{ sets: StatSet[]; weights: number[]; now: Date } | null>(null);
  useFocusEffect(
    useCallback(() => {
      const load = () =>
        getStatSets()
          .then((sets) => setLoaded({ sets, weights: effortWeights(sets), now: new Date() }))
          .catch((e) => console.warn('[statistics] load failed', e));
      load();
      const sub = AppState.addEventListener('change', (state) => state === 'active' && load());
      return () => sub.remove();
    }, [])
  );
  return loaded;
}
