import { StyleSheet, View } from 'react-native';

import { POSTER_COLORS as C } from '@/constants/theme';
import { fitSize, textWidth } from '@/lib/afterWorkout/text';
import { kgIn } from '@/lib/format/weightUnit';
import { weightComparison } from '@/lib/training/weightComparison';
import { Caps, EASE, Move, UP, useStage } from './Stage';
import { poster as shared } from './styles';
import type { PosterProps } from './types';

// Everything ever lifted, rolling in like an odometer, and what weighs as much.

const BAND = 150;
const digits = Array.from({ length: 10 }, (_, i) => String(i));

export function Tonnage({ poster, unit }: PosterProps<'tonnage'>) {
  const { top, bottom } = useStage();
  const total = Math.round(kgIn(poster.totalKg, unit)).toLocaleString('en-US');
  const size = fitSize(total, 318, 122);
  const same = weightComparison(poster.totalKg);
  const sameText = same ? `${same.count.toLocaleString('en-US')} ${same.name.toUpperCase()}` : '';
  const chars = [...total];
  const stop = 1200 + chars.length * 220;
  return (
    <View style={[shared.fill, { backgroundColor: C.blue }]}>
      <Move by={UP} ms={450} delay={100} style={[shared.at, styles.title, { left: 18, top: top + 44 }]}>
        <Caps size={92} color={C.ink}>
          EVERY
        </Caps>
        <Caps size={92} color={C.ink}>
          {unit === 'lb' ? 'POUND' : 'KILO'}
        </Caps>
        <Caps size={92} color={C.ink}>
          EVER
        </Caps>
      </Move>
      <View style={[styles.band, { top: top + 296 }]}>
        {chars.map((c, i) =>
          c === ',' ? (
            <Caps key={i} size={size} color={C.paper}>
              ,
            </Caps>
          ) : (
            <Reel key={i} digit={Number(c)} size={size} ms={1200 + i * 220} />
          ),
        )}
      </View>
      {same && (
        <Move by={UP} ms={450} delay={300 + stop} style={[shared.at, styles.foot, { left: 18, bottom: bottom + 44 }]}>
          <Caps size={36} color={C.paper} light>
            {"THAT'S LIKE LIFTING"}
          </Caps>
          <Caps size={fitSize(sameText, 324, 76)} color={C.paper}>
            {sameText}
          </Caps>
        </Move>
      )}
    </View>
  );
}

// Rolls past every digit once, then on to its own.
function Reel({ digit, size, ms }: { digit: number; size: number; ms: number }) {
  const end = -(10 + digit) * BAND;
  const roll = { from: { transform: [{ translateY: 0 }] }, to: { transform: [{ translateY: end }] } };
  return (
    <View style={[styles.reel, { width: textWidth('0', size) }]}>
      <Move by={roll} ms={ms} delay={300} ease={EASE.out} style={{ transform: [{ translateY: end }] }}>
        {[...digits, ...digits.slice(0, digit + 1)].map((d, i) => (
          <View key={i} style={styles.digit}>
            <Caps size={size} color={C.paper}>
              {d}
            </Caps>
          </View>
        ))}
      </Move>
    </View>
  );
}

const styles = StyleSheet.create({
  title: {
    gap: 12,
  },
  band: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: BAND,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: C.ink,
  },
  reel: {
    height: BAND,
    overflow: 'hidden',
  },
  digit: {
    height: BAND,
    alignItems: 'center',
    justifyContent: 'center',
  },
  foot: {
    gap: 16,
  },
});
