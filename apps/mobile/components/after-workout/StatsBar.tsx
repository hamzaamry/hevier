import { StyleSheet, View } from 'react-native';

import { elapsedLabel } from '@/lib/format/duration';
import { plural } from '@/lib/format/text';
import { volumeLabel } from '@/lib/format/weight';
import { Caps, useStage } from './Stage';
import type { StatsBarProps } from './types';

// The strip at the foot of a cover: volume (when there is some), time, sets.
export function StatsBar({ workout, unit, background, color, labelColor }: StatsBarProps) {
  const { bottom } = useStage();
  const sets = workout.exercises.reduce((n, e) => n + e.sets.length, 0);
  const stats = [
    ...(workout.volumeKg > 0 ? [[volumeLabel(workout.volumeKg, unit), 'VOLUME']] : []),
    [elapsedLabel(workout.durationSeconds), 'TIME'],
    [String(sets), plural(sets, 'SET', 'SETS')],
  ];
  return (
    <View style={[styles.bar, { backgroundColor: background, paddingBottom: 20 + bottom }]}>
      {stats.map(([value, label]) => (
        <View key={label} style={styles.stat}>
          <Caps size={36} color={color}>
            {value.toUpperCase()}
          </Caps>
          <Caps size={18} color={labelColor}>
            {label}
          </Caps>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingTop: 20,
    paddingHorizontal: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  stat: {
    gap: 8,
  },
});
