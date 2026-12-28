import { Image, StyleSheet, View } from 'react-native';

import { Caps, EASE, FROM_LEFT, Move, STAGE_WIDTH, useStage } from '@/components/after-workout/Stage';
import { poster as shared } from '@/components/after-workout/styles';
import { Shade } from '@/components/ui/Shade';
import { POSTER_COLORS as C } from '@/constants/theme';
import { fitSize } from '@/lib/afterWorkout/text';
import { monthName } from '@/lib/recap/text';
import { mediaUri } from '@/lib/workoutMedia';
import { EDGE, HEAD, recap } from './styles';
import type { RecapPageProps } from './types';

const SETTLE = { from: { transform: [{ scale: 1.12 }] }, to: { transform: [{ scale: 1 }] } };

// The month's newest gym photo, and its day.
export function GymPhoto({ page: { file, startTime } }: RecapPageProps<'photo'>) {
  const { top, bottom } = useStage();
  const day = new Date(startTime);
  const name = monthName({ year: day.getFullYear(), month: day.getMonth() }).toUpperCase();
  const size = fitSize(name, STAGE_WIDTH - 2 * EDGE, 91);
  return (
    <View style={[shared.fill, { backgroundColor: C.ink }]}>
      <Move by={SETTLE} ms={4000} ease={EASE.out} style={StyleSheet.absoluteFill}>
        <Image source={{ uri: mediaUri(file) }} style={StyleSheet.absoluteFill} resizeMode="cover" />
      </Move>
      <Shade from="top" width={STAGE_WIDTH} height={top + HEAD + 20} style={styles.top} />
      <Shade from="bottom" width={STAGE_WIDTH} height={bottom + 240} style={styles.bottom} />
      <Move by={FROM_LEFT} ms={500} delay={500} style={[recap.at, styles.date, { bottom: bottom + EDGE + 8 }]}>
        <Caps size={size} color={C.paper}>
          {name}
        </Caps>
        <Caps size={size} color={C.paper}>
          {String(day.getDate())}
        </Caps>
      </Move>
    </View>
  );
}

const styles = StyleSheet.create({
  top: {
    position: 'absolute',
    top: 0,
  },
  bottom: {
    position: 'absolute',
    bottom: 0,
  },
  date: {
    gap: 14,
  },
});
