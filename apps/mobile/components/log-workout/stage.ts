import { useEffect } from 'react';
import { Easing, makeMutable, useSharedValue, withTiming } from 'react-native-reanimated';
import { SET_TABLE_SIZES, SIZES } from '@/constants/sizes';
import { SPACE } from '@/constants/layout';

// What a show moves around itself: Log Workout's page and the rows next to the set. Only one plays at a time.
export const page = { x: makeMutable(0), y: makeMutable(0), scale: makeMutable(1), opacity: makeMutable(1) };
export const knock = makeMutable(0); // dp the nearest rows are pushed away

function calm() {
  page.x.set(0);
  page.y.set(0);
  page.scale.set(1);
  page.opacity.set(1);
  knock.set(0);
}

// Milliseconds since the show appeared, up to `ms`.
export function useShowClock(ms: number) {
  const clock = useSharedValue(0);
  useEffect(() => {
    clock.set(withTiming(ms, { duration: ms, easing: Easing.linear }));
  }, [clock, ms]);
  return clock;
}

// Puts everything back when the show leaves. Called after the show's own reactions, so none runs once more behind it.
export function useCalm() {
  useEffect(() => calm, []);
}

// The middle of a set row's boxes, in dp from its top.
export const ROW_MIDDLE = SPACE.xs + SET_TABLE_SIZES.inputTop + SIZES.inputHeight / 2;
