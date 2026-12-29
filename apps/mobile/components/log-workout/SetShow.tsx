import { useLayoutEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { EmptyRow, RecordFire, recordFireMs } from './RecordFire';
import { Strike } from './Strike';
import { Fire } from '@/components/workout/Fire';
import { boxCenter } from '@/components/set-table/columns';
import { SPACE } from '@/constants/layout';
import { WIN_MOTION } from '@/constants/motion';
import { strikePlan } from '@/lib/workout/winMotion';
import { endWin } from '@/stores/activeWorkoutStore';
import type { SetWin } from '@/types/progress';
import type { SetShowProps } from './types';

function lengthOf(win: SetWin) {
  if (win.records.length) return recordFireMs(!!win.heaviest);
  return win.gain?.climb ? strikePlan(win.gain.climb).endAt : WIN_MOTION.flareMs;
}

// What plays over the set just ticked. While its weight is up on the whole screen (`lifting`) the row waits.
export function SetShow({ win, lifting, type, set, badge, perHand, unit, onLift, inRound }: SetShowProps) {
  const row = useRef<View>(null);
  // Before the first picture, or the number would blink out of its box.
  useLayoutEffect(() => {
    if (lifting) {
      onLift(row.current);
      return () => onLift(null);
    }
    const timer = setTimeout(() => endWin(win.id), lengthOf(win));
    return () => clearTimeout(timer);
  }, [win, lifting, onLift]);

  const { gain } = win;
  return (
    <View ref={row} collapsable={false} style={StyleSheet.absoluteFill} pointerEvents="none">
      {lifting ? (
        <EmptyRow set={set} badge={badge} />
      ) : win.records.length ? (
        <RecordFire set={set} badge={badge} named={win.named} landing={!!win.heaviest} />
      ) : gain?.climb ? (
        <Strike type={type} set={set} badge={badge} perHand={perHand} unit={unit} gain={gain.label} climb={gain.climb} inRound={inRound} />
      ) : (
        gain && <Fire clip="flare" x={boxCenter(type, gain.fields[0])} y={SPACE.sm} />
      )}
    </View>
  );
}
