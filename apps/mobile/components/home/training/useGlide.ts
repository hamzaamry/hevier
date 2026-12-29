import { useEffect, useMemo, useRef, useState } from 'react';
import { PixelRatio } from 'react-native';
import Animated, {
  Easing,
  scrollTo,
  useAnimatedReaction,
  useAnimatedRef,
  useAnimatedScrollHandler,
  useDerivedValue,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnUI } from 'react-native-worklets';

import { TRAINING_MOTION as M } from '@/constants/motion';
import { runOut, useWoken } from '@/hooks/useRest';
import type { Places } from '@/types/training';
import { between, mix, placeOf } from './glide';
import type { Glide } from './types';

const DENSITY = PixelRatio.get();

interface Target {
  places: Places;
  scrollTo: number; // in dp, as `scale` makes it
  scale: number;
  step: string; // the next set: a new one is a step forward
  from: string; // the rows the line's tip is between
  to: string;
  rest: { endsAt: number; total: number } | null;
  finished: boolean;
}

// Moves the page to where it should be: one spring for every row, the line and the scroll, from
// wherever they are. The line's tip runs down the gap while a rest lasts.
export function useGlide({ places, scrollTo: page, scale, step, from: tipFrom, to: tipTo, rest, finished }: Target) {
  const still = useReducedMotion();
  const woken = useWoken();
  const from = useSharedValue(places);
  const to = useSharedValue(places);
  const t = useSharedValue(1);
  const glide = useMemo<Glide>(() => ({ from, to, t }), [from, to, t]);

  const path = useSharedValue({ from: tipFrom, to: tipTo });
  const run = useSharedValue(rest ? 0 : 1); // of the tip, along its path
  const tipOff = useSharedValue(0); // how far the tip was from its new path: gone when the glide is
  // By whole pixels: a rest moves it 3 of them a second, not worth 60 pictures.
  const tip = useDerivedValue(() => {
    const { from: a, to: b } = path.get();
    const y = mix(placeOf(glide, a).y, placeOf(glide, b).y, run.get()) + tipOff.get() * (1 - t.get());
    return Math.round(y * scale * DENSITY) / DENSITY / scale;
  });

  const late = useSharedValue(1); // the rest and the line under the set, after a step

  const list = useAnimatedRef<Animated.ScrollView>();
  const [startsAt] = useState({ x: 0, y: page });
  const offset = useSharedValue(page);
  const cam = useSharedValue<{ from: number; to: number } | null>(null);
  const onScroll = useAnimatedScrollHandler((e) => {
    offset.set(e.contentOffset.y);
  });
  useAnimatedReaction(
    () => t.get(),
    (now) => {
      const c = cam.get();
      if (c) scrollTo(list, 0, mix(c.from, c.to, now), false);
    }
  );
  // A finger on the list stops the page from moving it, until the next step.
  const follows = useRef(true);
  const onDrag = () => {
    follows.current = false;
    cam.set(null);
  };

  const follow = () => {
    follows.current = true;
  };

  const shown = useRef(step);
  const endsAt = rest?.endsAt ?? null;
  const total = rest?.total ?? 1;
  useEffect(() => {
    const moved = shown.current !== step;
    shown.current = step;
    if (moved) follows.current = true;
    scheduleOnUI(
      (target: number | null) => {
        'worklet';
        const [a, b, k] = [from.get(), to.get(), t.get()];
        const now: Places = {};
        for (const id in places) now[id] = b[id] ? between(a[id] ?? b[id], b[id], k) : places[id];
        if (moved) {
          for (const id of ['rest', 'under']) now[id] = { ...now[id], y: places[id].y };
          late.set(0);
          late.set(withDelay(M.restAtMs, withTiming(1, { duration: M.restMs })));
        }
        if (moved) run.set(0);
        tipOff.set(tip.get() - mix(now[tipFrom].y, now[tipTo].y, moved ? 0 : run.get()));
        cam.set(target === null ? null : { from: offset.get(), to: target });
        from.set(now);
        to.set(places);
        path.set({ from: tipFrom, to: tipTo });
        t.set(0);
        t.set(withSpring(1, M.glide));

        if (finished) {
          if (moved) run.set(withTiming(1, { duration: M.finishLineMs, easing: Easing.inOut(Easing.quad) }));
        } else if (endsAt === null) {
          run.set(withSpring(1, M.glide));
        } else if (!still) {
          run.set(runOut(endsAt, total));
        }
      },
      follows.current ? page : null
    );
  }, [places, page, scale, step, tipFrom, tipTo, endsAt, total, finished, still, woken, from, to, t, path, run, tip, tipOff, late, cam, offset]);

  return { glide, tip, late, list, startsAt, onScroll, onDrag, follow };
}
