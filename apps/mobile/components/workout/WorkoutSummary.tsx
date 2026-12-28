import { Pressable, StyleSheet, Text, View } from 'react-native';
import { DotsThree } from 'phosphor-react-native/src/icons/DotsThree';

import { Avatar } from '@/components/ui/Avatar';
import { Stat } from '@/components/ui/Stat';
import { HIT_SLOPS, SPACE } from '@/constants/layout';
import { ICON_SIZES, WORKOUT_CARD_SIZES } from '@/constants/sizes';
import { COLORS, LINE_HEIGHTS, TYPE } from '@/constants/theme';
import { durationLabel } from '@/lib/format/feed';
import { volumeLabel } from '@/lib/format/weight';
import { useAppUnit } from '@/stores/weightUnits';
import { Medal } from './PrToast';
import type { WorkoutSummaryProps } from './types';

// Who, when, title, and Time / Volume / Records: the top of the workout page.
export function WorkoutSummary({
  workout,
  username,
  name,
  when,
  onMenu,
}: WorkoutSummaryProps) {
  const unit = useAppUnit();
  return (
    <>
      <View style={styles.top}>
        <Avatar name={name} size={WORKOUT_CARD_SIZES.avatar} />
        <View style={styles.who}>
          <Text style={styles.username} numberOfLines={1}>
            {username}
          </Text>
          <Text style={styles.when}>{when}</Text>
        </View>
        {onMenu && (
          <Pressable style={styles.menu} onPress={onMenu} hitSlop={HIT_SLOPS.lg}>
            <DotsThree size={ICON_SIZES.xxl} weight="bold" color={COLORS.text} />
          </Pressable>
        )}
      </View>

      <Text style={styles.title} numberOfLines={1}>
        {workout.title}
      </Text>

      <View style={styles.stats}>
        <Stat label="Time" value={durationLabel(workout.durationSeconds)} style={styles.timeStat} />
        <Stat label="Volume" value={volumeLabel(workout.volumeKg, unit)} style={styles.stat} />
        {workout.records > 0 && (
          <Stat label="Records" value={String(workout.records)} icon={<Medal size={ICON_SIZES.md} />} style={styles.stat} />
        )}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  top: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  who: {
    flex: 1,
    marginLeft: SPACE.md,
  },
  username: {
    ...TYPE.body,
    lineHeight: LINE_HEIGHTS.normal,
  },
  when: {
    ...TYPE.body,
    lineHeight: LINE_HEIGHTS.normal,
    color: COLORS.textSecondary,
  },
  // ⋯ centred 27 + 9 from the right edge.
  menu: {
    marginRight: SPACE.sm,
  },
  title: {
    marginTop: SPACE.md,
    ...TYPE.titleSemibold,
    lineHeight: LINE_HEIGHTS.relaxed,
  },
  stats: {
    marginTop: SPACE.sm,
    flexDirection: 'row',
  },
  // Columns at 16 / 94.5 / 176.8 from the screen edge.
  stat: {
    minWidth: WORKOUT_CARD_SIZES.statMinWidth,
  },
  timeStat: {
    minWidth: WORKOUT_CARD_SIZES.timeStatMinWidth,
  },
});
