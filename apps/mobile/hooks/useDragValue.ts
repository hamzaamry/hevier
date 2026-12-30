import { useEffect, useRef } from 'react';
import * as Haptics from 'expo-haptics';
import { cancelAnimation, Easing, useDerivedValue, useReducedMotion, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN, scheduleOnUI } from 'react-native-worklets';

import { MEASURE_SCALES } from '@/constants/body';
import { BODY_MOTION as M } from '@/constants/motion';
import { valueAt, type Vertex } from '@/lib/body/line';
import { measureRange, snapMeasure, storedMeasure } from '@/lib/domain/measures';
import type { MeasureKind, MeasureUnit } from '@/types/body';

interface DragValueOptions {
  pos: SharedValue<number>;
  line: Vertex[]; // kg / cm
  kind: MeasureKind;
  unit: MeasureUnit;
  rest: number; // kg / cm, where the line has nothing
  draft?: number; // kg / cm
  tickEvery: number; // steps between two haptic ticks
  onDraft: (stored: number) => void;
}

const tick = () => {
  Haptics.selectionAsync().catch(() => {});
};

// A value that follows the timeline until a finger takes it; let go without saving, it runs back.
// In the unit shown, on the UI thread.
export function useDragValue({ pos, line, kind, unit, rest, draft, tickEvery, onDraft }: DragValueOptions) {
  const still = useReducedMotion();
  const perUnit = storedMeasure(1, unit);
  const { step } = MEASURE_SCALES[unit];
  const { min, max } = measureRange(kind, unit);

  const own = useSharedValue((draft ?? rest) / perUnit); // the finger's, or typed
  const share = useSharedValue(draft === undefined ? 0 : 1); // how much of it counts
  const shown = useDerivedValue(() => {
    const there = (valueAt(line, pos.get()) ?? rest) / perUnit;
    return there + (own.get() - there) * share.get();
  });

  const dragging = useSharedValue(false);
  const from = useSharedValue(0);
  const last = useSharedValue(0); // the step the finger is on
  const passed = useSharedValue(false); // it left the one it started on
  const fingered = useRef<number | undefined>(undefined);
  function take(steps: number) {
    fingered.current = storedMeasure(snapMeasure(steps * step, kind, unit), unit);
    onDraft(fingered.current);
  }

  useEffect(() => {
    const duration = still ? 0 : M.backMs;
    if (draft === undefined) share.set(withTiming(0, { duration }));
    else if (draft !== fingered.current) {
      // Typed, or − and +: runs there.
      fingered.current = undefined;
      const target = draft / perUnit;
      scheduleOnUI(() => {
        'worklet';
        if (dragging.get()) return; // an older draft of this same drag
        own.set(shown.get());
        share.set(1);
        own.set(withTiming(target, { duration, easing: Easing.out(Easing.quad) }));
      });
    }
  }, [draft, perUnit, still, dragging, own, share, shown]);

  const start = () => {
    'worklet';
    cancelAnimation(share);
    const now = shown.get();
    from.set(now);
    own.set(now);
    last.set(Math.round(now / step));
    passed.set(false);
    share.set(1);
    dragging.set(true);
  };
  // Every step passed is a draft. Gives the new value back: `shown` only has it on the next frame.
  const moveBy = (change: number) => {
    'worklet';
    const next = Math.min(max, Math.max(min, from.get() + change));
    own.set(next);
    const now = Math.round(next / step);
    if (now !== last.get()) {
      scheduleOnRN(take, now);
      if (Math.floor(now / tickEvery) !== Math.floor(last.get() / tickEvery)) scheduleOnRN(tick);
      last.set(now);
      passed.set(true);
    }
    return next;
  };
  const end = () => {
    'worklet';
    if (!dragging.get()) return;
    dragging.set(false);
    // Too small a pull to change anything: back on the timeline.
    if (!passed.get() && draft === undefined) {
      share.set(withTiming(0, { duration: still ? 0 : M.backMs }));
      return;
    }
    own.set(withTiming(Math.min(max, Math.max(min, Math.round(own.get() / step) * step)), { duration: still ? 0 : M.backMs, easing: Easing.out(Easing.quad) }));
  };
  return { shown, share, dragging, start, moveBy, end };
}
