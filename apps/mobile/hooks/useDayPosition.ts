import { useCallback, useEffect, useMemo, useRef } from 'react';
import { Easing, useAnimatedReaction, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN, scheduleOnUI } from 'react-native-worklets';

import { BODY_MOTION as M } from '@/constants/motion';
import { nearest, placeOf, type Axis } from '@/lib/body/axis';

// REST: on a day. FOLLOW: under a finger, thrown or playing, the day shown follows. GLIDE: to a day already shown.
export const REST = 0;
export const FOLLOW = 1;
export const GLIDE = 2;

export interface DayPosition {
  pos: SharedValue<number>; // the place on the time axis everything on the page is drawn for
  mode: SharedValue<number>;
  playing: SharedValue<boolean>;
  xs: number[]; // the places of the stops
  play: () => void;
  onDay: (day: string) => void;
}

interface DayPositionOptions {
  axis: Axis;
  stops: string[];
  day: string;
  jump: number; // goes up when the day was opened from elsewhere than the timeline
  still: boolean;
  onDay: (day: string) => void;
}

export function useDayPosition({ axis, stops, day, jump, still, onDay }: DayPositionOptions): DayPosition {
  const place = placeOf(axis, day);
  const pos = useSharedValue(place);
  const mode = useSharedValue(REST);
  const playing = useSharedValue(false);
  const xs = useMemo(() => stops.map((d) => placeOf(axis, d)), [axis, stops]);

  useAnimatedReaction(
    () => (mode.get() === FOLLOW ? nearest(xs, pos.get()) : -1),
    (now, before) => {
      if (now >= 0 && now !== before) scheduleOnRN(onDay, stops[now]);
    }
  );

  // Opened from elsewhere (`jump`): it slides there. A new log changes the axis under it: it keeps its place.
  const seen = useRef({ axis, jump });
  useEffect(() => {
    const jumped = seen.current.jump !== jump;
    const redrawn = seen.current.axis !== axis;
    seen.current = { axis, jump };
    if (!jumped && !redrawn) return;
    const duration = still ? 0 : M.glideMs;
    scheduleOnUI(() => {
      'worklet';
      if (!jumped) {
        if (mode.get() === REST) pos.set(place);
        if (mode.get() !== GLIDE) return; // on its way there: goes on to the new place
      }
      mode.set(GLIDE);
      pos.set(
        withTiming(place, { duration, easing: Easing.out(Easing.cubic) }, (done) => {
          if (!done) return;
          mode.set(REST);
          scheduleOnRN(onDay, day); // a day passed just before the jump may have come in after it
        })
      );
    });
  }, [axis, jump, place, day, still, mode, pos, onDay]);

  // From the open day up to today, once.
  const play = useCallback(() => {
    if (still || xs.length < 2) return;
    const last = xs[xs.length - 1];
    const today = stops[stops.length - 1];
    mode.set(FOLLOW);
    playing.set(true);
    pos.set(
      withTiming(last, { duration: M.playMs, easing: Easing.inOut(Easing.quad) }, (done) => {
        playing.set(false);
        if (!done) return;
        mode.set(REST);
        scheduleOnRN(onDay, today);
      })
    );
  }, [still, xs, stops, mode, playing, pos, onDay]);

  return { pos, mode, playing, xs, play, onDay };
}
