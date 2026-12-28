import { Pressable, StyleSheet, Text, View } from 'react-native';

import { STATS_COLORS, COLORS, TYPE } from '@/constants/theme';
import { RADIUS, SPACE } from '@/constants/layout';
import { STATISTICS_SIZES } from '@/constants/sizes';
import { weekdayLetter, weekdayLong } from '@/lib/format/date';
import type { SevenDayStripProps } from './types';

// The last 7 days, a circle on each day with a workout. Tap one to see only that day.
export function SevenDayStrip({ days, lit, onDay }: SevenDayStripProps) {
  return (
    <View style={styles.days}>
      {days.map(({ date, trained }, i) => (
        <Pressable
          key={date.getTime()}
          style={styles.day}
          disabled={!trained}
          onPress={() => onDay(date)}
          accessibilityRole={trained ? 'button' : 'text'}
          accessibilityState={{ selected: lit[i] }}
          accessibilityLabel={`${weekdayLong(date)} ${date.getDate()}, ${trained ? 'trained' : 'no workout'}`}>
          <Text style={styles.letter}>{weekdayLetter(date)}</Text>
          <View style={[styles.circle, trained && styles.trained, lit[i] && styles.lit]}>
            <Text style={[styles.number, trained && styles.numberOn]} maxFontSizeMultiplier={1.4}>
              {date.getDate()}
            </Text>
          </View>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  days: {
    marginTop: SPACE.lg,
    flexDirection: 'row',
  },
  day: {
    flex: 1,
    alignItems: 'center',
    gap: SPACE.xs,
  },
  letter: {
    ...TYPE.caption,
    color: STATS_COLORS.quiet,
  },
  circle: {
    width: STATISTICS_SIZES.day,
    height: STATISTICS_SIZES.day,
    borderRadius: RADIUS.round,
    alignItems: 'center',
    justifyContent: 'center',
  },
  trained: {
    backgroundColor: STATS_COLORS.chip,
  },
  lit: {
    backgroundColor: COLORS.primary,
  },
  number: {
    ...TYPE.body,
    color: STATS_COLORS.quiet,
  },
  numberOn: {
    color: COLORS.text,
  },
});
