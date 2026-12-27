import { StyleSheet, View } from 'react-native';

import { POSTER_COLORS as C } from '@/constants/theme';
import { fitSize, nameLines, recordText, textWidth } from '@/lib/afterWorkout/text';
import { thump } from '@/lib/prFeedback';
import { usePerHand } from '@/stores/perHand';
import { useWeightUnit } from '@/stores/weightUnits';
import type { LiftRecord } from '@/types/afterWorkout';
import { Caps, EASE, Move, useBeats, useStage } from './Stage';
import { poster as shared } from './styles';
import type { PosterProps } from './types';

// The workout's records, one slab per lift: each takes the whole screen, then drops into its place.

const SLABS = [
  [C.blue, C.ink],
  [C.paper, C.ink],
  [C.ink, C.paper],
];
const CUT_MS = 750;
const PAD = 16;

export function Records({ poster }: PosterProps<'records'>) {
  const { records } = poster;
  useBeats(records.map((_, i) => 50 + i * CUT_MS + 150), thump);
  return (
    <View style={[shared.fill, { backgroundColor: C.ink }]}>
      {records.map((r, i) => (
        <Slab key={r.exerciseId} record={r} index={i} count={records.length} />
      ))}
    </View>
  );
}

function Slab({ record, index, count }: { record: LiftRecord; index: number; count: number }) {
  const { h, top, bottom } = useStage();
  const unit = useWeightUnit(record.exerciseId);
  const perHand = usePerHand(record.exerciseId) === true;
  const { big, under } = recordText(record, perHand, unit);
  const [back, ink] = SLABS[index];

  // The first slab also covers the cut-out, the last one the navigation bar.
  const slot = (h - top - bottom) / count;
  const y = index === 0 ? 0 : top + slot * index;
  const inset = index === 0 ? top : 0;
  const alone = count === 1;
  const lines = nameLines(record.name);

  const bigSize = fitSize(big, alone ? 328 : 178, alone ? 300 : Math.min(230, slot));
  const bigWidth = textWidth(big, bigSize);
  const nameWidth = alone ? 328 : 328 - bigWidth - 12;
  const nameSize = Math.min(...lines.map((l) => fitSize(l, nameWidth, alone ? 84 : 50)));
  const underSize = fitSize(under, nameWidth, alone ? 50 : 33, true);

  const drop = {
    '0%': { transform: [{ translateY: h }], animationTimingFunction: EASE.out },
    '28%': { transform: [{ translateY: 0 }] },
    '62%': { transform: [{ translateY: 0 }], animationTimingFunction: EASE.inOut },
    '100%': { transform: [{ translateY: y }] },
  };
  // While it has the whole screen, its text stands in the middle.
  const settle = (h - slot) / 2;
  const middle = {
    '0%': { transform: [{ translateY: settle }] },
    '62%': { transform: [{ translateY: settle }], animationTimingFunction: EASE.inOut },
    '100%': { transform: [{ translateY: 0 }] },
  };
  const timing = { ms: CUT_MS, delay: 50 + index * CUT_MS, ease: EASE.linear };
  return (
    <Move by={drop} {...timing} style={[styles.slab, { height: h, backgroundColor: back, transform: [{ translateY: y }] }]}>
      <Move by={middle} {...timing} style={[alone ? styles.alone : styles.row, { height: slot, marginTop: inset }]}>
        <Caps size={bigSize} color={ink}>
          {big}
        </Caps>
        <View style={[styles.text, !alone && styles.right]}>
          {lines.map((l) => (
            <Caps key={l} size={nameSize} color={ink}>
              {l}
            </Caps>
          ))}
          <Caps size={underSize} color={ink} light>
            {under}
          </Caps>
        </View>
      </Move>
    </Move>
  );
}

const styles = StyleSheet.create({
  slab: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: PAD,
  },
  alone: {
    justifyContent: 'center',
    paddingHorizontal: PAD,
    gap: 28,
  },
  text: {
    gap: 8,
  },
  right: {
    alignItems: 'flex-end',
  },
});
