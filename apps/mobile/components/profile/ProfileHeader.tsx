import { memo, useMemo } from 'react';
import { StyleSheet, Text } from 'react-native';

import { RoundedSheet } from '@/components/ui/RoundedSheet';
import { LAYOUT, SPACE } from '@/constants/layout';
import { PROFILE_TAB_SIZES as S } from '@/constants/sizes';
import { COLORS, FONTS, FONT_SIZES, LINE_HEIGHTS, TYPE } from '@/constants/theme';
import { profileLine } from '@/lib/profile';
import { recapMonth } from '@/lib/recap/month';
import { streakWeeks, totalHours } from '@/lib/stats/profileCharts';
import { ProfileChart } from './ProfileChart';
import { ProfileLinks } from './ProfileLinks';
import { ProfilePhoto } from './ProfilePhoto';
import type { ProfileHeaderProps } from './types';

// Everything above the workouts: the photo, and over it the sheet with the name, the links and the chart.
// Memoized with stable props, so scrolling the list doesn't redraw it.
export const ProfileHeader = memo(function ProfileHeader({ profile, now, width, photoHeight, scrollY, covered, onPhoto }: ProfileHeaderProps) {
  const { sessions, name } = profile;
  const line = useMemo(
    () => profileLine(sessions.length, totalHours(sessions), streakWeeks(sessions, new Date(now))),
    [sessions, now]
  );
  const recap = useMemo(() => recapMonth(sessions.map((s) => s.startTime), new Date(now)), [sessions, now]);
  return (
    <>
      <ProfilePhoto name={name} width={width} height={photoHeight} scrollY={scrollY} recap={recap} onPhoto={onPhoto} />
      <RoundedSheet scrollY={scrollY} covered={covered} style={styles.sheet}>
        <Text style={styles.name} numberOfLines={1} maxFontSizeMultiplier={1.3} accessibilityRole="header">
          {name}
        </Text>
        {line !== '' && <Text style={styles.line}>{line}</Text>}
        <ProfileLinks />
        <ProfileChart sessions={sessions} now={now} />
        <Text style={styles.workouts}>Workouts</Text>
      </RoundedSheet>
    </>
  );
});

const styles = StyleSheet.create({
  sheet: {
    marginTop: -S.corner,
    paddingTop: S.nameTop,
    paddingHorizontal: LAYOUT.screenMargin,
  },
  name: {
    fontFamily: FONTS.semibold,
    fontSize: FONT_SIZES.name,
    letterSpacing: -0.03 * FONT_SIZES.name,
    color: COLORS.text,
  },
  line: {
    ...TYPE.body,
    lineHeight: LINE_HEIGHTS.normal,
    marginTop: SPACE.xs,
    color: COLORS.textSecondary,
  },
  workouts: {
    ...TYPE.titleSemibold,
    marginTop: SPACE.xl,
    marginBottom: SPACE.md,
  },
});
