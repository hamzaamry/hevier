import { useCallback, useState } from 'react';
import { AppState } from 'react-native';
import { useFocusEffect } from 'expo-router';

import { getStatSets } from '@/db/stats/statSets';
import { STATS_FRESH_MS } from '@/constants/time';
import { dayKey } from '@/lib/date';
import { effortWeights } from '@/lib/training/effort';
import type { StatSet } from '@/types/stats';

interface Loaded {
  sets: StatSet[];
  weights: number[];
  now: Date;
}

// Coming back to a page with nothing new must not redraw it, bodies and all.
const same = (was: Loaded | null, sets: StatSet[], now: Date) =>
  was?.sets === sets && dayKey(was.now) === dayKey(now) && now.getTime() - was.now.getTime() < STATS_FRESH_MS;

// Every logged set, for the Statistics pages. Read again when the app comes back: Android
// doesn't reopen the page, so "now" would stay on the day it was first opened.
export function useStatSets(): Loaded | null {
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  useFocusEffect(
    useCallback(() => {
      const load = () => {
        getStatSets()
          .then((sets) => {
            const now = new Date();
            setLoaded((was) => (same(was, sets, now) ? was : { sets, weights: effortWeights(sets), now }));
          })
          .catch((e) => console.warn('[statistics] load failed', e));
      };
      load();
      const sub = AppState.addEventListener('change', (state) => state === 'active' && load());
      return () => sub.remove();
    }, [])
  );
  return loaded;
}
