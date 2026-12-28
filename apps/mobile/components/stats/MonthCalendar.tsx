import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Flame } from '@/components/workout/Flame';
import { COLORS, LINE_HEIGHTS, STATS_COLORS, TYPE } from '@/constants/theme';
import { RADIUS, SPACE } from '@/constants/layout';
import { STATISTICS_SIZES } from '@/constants/sizes';
import { WEEKDAY_NAMES } from '@/constants/time';
import { monthWeeks } from '@/lib/calendar';
import { weekdayLong } from '@/lib/format/date';
import { durationLabel } from '@/lib/format/feed';
import { plural } from '@/lib/format/text';
import { volumeLabel } from '@/lib/format/weight';
import { useAppUnit } from '@/stores/weightUnits';
import { STATS_STYLES } from './styles';
import type { MonthCalendarProps } from './types';

// The month's days, a flame on those with a record. Tap one to read it.
export function MonthCalendar({ year, month, days }: MonthCalendarProps) {
  const unit = useAppUnit();
  const trained = [...days.keys()].sort((a, b) => b - a);
  const [day, setDay] = useState(trained.find((d) => days.get(d)!.records > 0) ?? trained[0]);
  const picked = days.get(day) ?? days.get(trained[0])!;
  const facts = [
    picked.records > 0 && `${picked.records} ${plural(picked.records, 'record')}`,
    picked.volumeKg > 0 ? `${volumeLabel(picked.volumeKg, unit)} lifted` : durationLabel(picked.seconds),
  ].filter(Boolean);
  return (
    <View>
      <Text style={[STATS_STYLES.title, styles.title]} accessibilityRole="header">
        Your days
      </Text>
      <View style={styles.week} importantForAccessibility="no-hide-descendants">
        {WEEKDAY_NAMES.map((name) => (
          <Text key={name} style={styles.weekday}>
            {name[0]}
          </Text>
        ))}
      </View>
      {monthWeeks(year, month).map((week, w) => (
        <View key={w} style={styles.week}>
          {week.map((date, i) => {
            const d = date?.getDate() ?? 0;
            const done = days.get(d);
            if (!done) {
              return (
                <View key={i} style={styles.cell} importantForAccessibility="no-hide-descendants">
                  <Text style={styles.rest} maxFontSizeMultiplier={1.4}>
                    {d || ''}
                  </Text>
                </View>
              );
            }
            return (
              <Pressable
                key={i}
                style={styles.cell}
                onPress={() => setDay(d)}
                accessibilityRole="button"
                accessibilityState={{ selected: d === day }}
                accessibilityLabel={`${weekdayLong(date!)} ${d}, ${done.titles.join(', ')}${done.records ? `, ${done.records} ${plural(done.records, 'record')}` : ''}`}>
                <View style={styles.day}>
                  <Text style={TYPE.callout} maxFontSizeMultiplier={1.4}>
                    {d}
                  </Text>
                  {d === day && <View style={styles.ring} />}
                  {done.records > 0 && (
                    <View style={styles.flame}>
                      <Flame size={STATISTICS_SIZES.flame} onBlue />
                    </View>
                  )}
                </View>
              </Pressable>
            );
          })}
        </View>
      ))}
      <Text style={styles.what} accessibilityLiveRegion="polite">
        <Text style={styles.date}>
          {weekdayLong(new Date(year, month, day))} {day}
        </Text>
        , {picked.titles.join(', ')}
      </Text>
      <Text style={styles.facts}>{facts.join(', ')}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  title: {
    marginBottom: SPACE.md,
  },
  week: {
    flexDirection: 'row',
  },
  weekday: {
    flex: 1,
    textAlign: 'center',
    ...TYPE.caption,
    color: COLORS.textSecondary,
  },
  cell: {
    flex: 1,
    height: STATISTICS_SIZES.day + SPACE.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rest: {
    ...TYPE.callout,
    color: STATS_COLORS.day,
  },
  day: {
    width: STATISTICS_SIZES.day,
    height: STATISTICS_SIZES.day,
    borderRadius: RADIUS.round,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
  },
  ring: {
    position: 'absolute',
    left: -SPACE.xs,
    right: -SPACE.xs,
    top: -SPACE.xs,
    bottom: -SPACE.xs,
    borderWidth: SPACE.xxs,
    borderRadius: RADIUS.round,
    borderColor: COLORS.text,
  },
  flame: {
    position: 'absolute',
    right: -SPACE.sm,
    top: -SPACE.xs,
  },
  what: {
    marginTop: SPACE.md,
    ...TYPE.body,
    lineHeight: LINE_HEIGHTS.normal,
  },
  date: {
    ...TYPE.bodySemibold,
  },
  facts: {
    ...TYPE.callout,
    lineHeight: LINE_HEIGHTS.normal,
    color: COLORS.textSecondary,
  },
});
