import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';

import { CLOCK_TICKS, REST_MOTION as M } from '@/constants/motion';
import { secondsUntil } from '@/lib/date';
import { clock } from '@/lib/format/duration';
import { tap } from '@/lib/prFeedback';

// The countdown of a rest, for Log Workout's rest bar and Home.

// Whole seconds left, turning over in step with the end, so 3, 2, 1 lead into the chime.
export function useSecondsLeft(endsAt: number, total: number) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const ms = endsAt - Date.now();
    if (ms <= 0) return;
    const t = setTimeout(() => setNow(Date.now()), (ms % 1000) + CLOCK_TICKS.untilSlackMs);
    return () => clearTimeout(t);
  }, [endsAt, now]);
  return Math.min(total, secondsUntil(endsAt, now));
}

// "1:15", then "5" to "1", then "Go".
export const restTime = (seconds: number, go: boolean) => (go ? 'Go' : seconds <= M.countFrom ? String(seconds) : clock(seconds).replace(/^0/, ''));

// 5, 4, 3, 2, 1, Go: each lands with a bump, the last three in the hand too (Go has the chime's own buzz).
export function useCountBump(left: number, go: boolean, on: boolean) {
  const still = useReducedMotion();
  const bump = useSharedValue(1);
  const last = on && (go || left <= M.countFrom);
  useEffect(() => {
    if (!last) return;
    if (!still) bump.set(withSequence(withTiming(M.bump, { duration: M.bumpMs }), withSpring(1, M.settle)));
    if (!go && left > 0 && left <= M.buzzFrom) tap();
  }, [last, go, left, still, bump]);
  return useAnimatedStyle(() => ({ transform: [{ scale: bump.get() }] }));
}

// The part of a rest that is over: glides to where it should be, then on to 1 at the end.
export function runOut(endsAt: number, total: number) {
  'worklet';
  const ms = Math.max(0, endsAt - Date.now());
  const glide = Math.min(M.glideMs, ms);
  return withSequence(
    withTiming(1 - (ms - glide) / 1000 / total, { duration: glide }),
    withTiming(1, { duration: ms - glide, easing: Easing.linear })
  );
}

// Android draws nothing behind another app: this goes up when it comes back, to start from the right place again.
export function useWoken() {
  const [woken, setWoken] = useState(0);
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => s === 'active' && setWoken((n) => n + 1));
    return () => sub.remove();
  }, []);
  return woken;
}
