import { memo, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Polygon, Rect } from 'react-native-svg';
import { useRouter, type Href } from 'expo-router';
import { CaretRight } from 'phosphor-react-native/src/icons/CaretRight';

import { ExerciseThumb } from '@/components/exercises/ExerciseThumb';
import { MuscleBody } from './MuscleBody';
import { radarPoints } from './radarGeometry';
import { STATS_STYLES } from './styles';
import { weakShades } from './weakShades';
import { COLORS, LINE_HEIGHTS, STATS_COLORS, TYPE } from '@/constants/theme';
import { SPACE } from '@/constants/layout';
import { STATISTICS_LIMITS } from '@/constants/limits';
import { RADAR_MUSCLES } from '@/constants/muscles';
import { ICON_SIZES, STATISTICS_SIZES } from '@/constants/sizes';
import { PRESSED_OPACITY } from '@/constants/ui';
import { monthWeeks } from '@/lib/calendar';
import { radarScale } from '@/lib/training/distribution';
import type { MuscleGroup } from '@/types/muscles';
import type { MuscleCount, PeriodLoad, WeakSpots } from '@/types/stats';
import type { StatsLinksProps } from './types';

const SIZE = STATISTICS_SIZES.link;
const EMPTY = new Map<MuscleGroup, string>();

// The five pages behind Statistics, each with its own result and a small drawing of it.
export const StatsLinks = memo(function StatsLinks({ links }: StatsLinksProps) {
  if (!links) return null;
  const { text } = links;
  return (
    <View style={styles.links}>
      <Link href="/statistics/sets" title="Sets per muscle" result={text.sets} drawing={<Bars muscles={links.muscles} />} />
      <Link href="/statistics/distribution" title="Muscle distribution" result={text.distribution} drawing={<Web now={links.load} before={links.loadBefore} />} />
      <Link href="/statistics/weak-spots" title="Weak spots" result={text.weakSpots} drawing={<Bodies weak={links.weak} />} />
      <Link
        href="/statistics/exercises"
        title="Main exercises"
        result={text.exercises}
        drawing={<ExerciseThumb catalogueId={links.main?.catalogueId ?? null} size={SIZE} />}
      />
      <Link href="/statistics/monthly" title="Monthly report" result={text.monthly} drawing={<Month days={links.days} />} />
    </View>
  );
});

function Link({ href, title, result, drawing }: { href: Href; title: string; result: string; drawing: ReactNode }) {
  const router = useRouter();
  return (
    <Pressable
      style={({ pressed }) => [styles.link, pressed && styles.pressed]}
      onPress={() => router.push(href)}
      accessibilityRole="button"
      accessibilityLabel={`${title}, ${result}`}>
      <View style={styles.drawing}>{drawing}</View>
      <View style={styles.text}>
        <Text style={styles.title}>{title}</Text>
        <Text style={STATS_STYLES.quiet}>{result}</Text>
      </View>
      <CaretRight size={ICON_SIZES.sm} color={COLORS.textSecondary} />
    </Pressable>
  );
}

function Bars({ muscles }: { muscles: MuscleCount[] }) {
  const slot = SIZE / STATISTICS_LIMITS.linkBars;
  return (
    <Svg width={SIZE} height={SIZE}>
      {muscles.slice(0, STATISTICS_LIMITS.linkBars).map((m, i) => {
        const height = (m.sets / muscles[0].sets) * (SIZE - SPACE.sm);
        return <Rect key={m.muscle} x={i * slot + 1} y={SIZE - SPACE.xs - height} width={slot - 2} height={height} fill={i === 0 ? COLORS.primary : STATS_COLORS.day} />;
      })}
    </Svg>
  );
}

function Web({ now, before }: { now: PeriodLoad; before: PeriodLoad | null }) {
  const layout = { cx: SIZE / 2, cy: SIZE / 2, radius: SIZE / 2 - 2 };
  const scale = before ? radarScale(now, before) : radarScale(now);
  const shape = (load: PeriodLoad) => radarPoints(layout, RADAR_MUSCLES.map((m) => load.perWeek[m]), scale).join(' ');
  return (
    <Svg width={SIZE} height={SIZE}>
      <Circle {...layout} r={layout.radius} fill="none" stroke={COLORS.track} />
      {before && <Polygon points={shape(before)} fill="none" stroke={COLORS.textSecondary} strokeWidth={1.2} strokeDasharray="2,2" />}
      <Polygon points={shape(now)} fill={COLORS.primary} fillOpacity={0.3} stroke={COLORS.primary} strokeWidth={1.6} />
    </Svg>
  );
}

function Bodies({ weak }: { weak: WeakSpots | null }) {
  return <MuscleBody shades={weak ? weakShades(weak) : EMPTY} width={SIZE / 2 - 2} gap={SPACE.xxs} />;
}

function Month({ days }: { days: Set<number> }) {
  const now = new Date();
  const slot = SIZE / 7;
  return (
    <Svg width={SIZE} height={SIZE}>
      {monthWeeks(now.getFullYear(), now.getMonth()).flatMap((week, w) =>
        week.map(
          (date, i) =>
            date && (
              <Circle
                key={date.getDate()}
                cx={(i + 0.5) * slot}
                cy={(w + 0.5) * (SIZE / 6)}
                r={2.3}
                fill={days.has(date.getDate()) ? COLORS.primary : COLORS.track}
              />
            )
        )
      )}
    </Svg>
  );
}

const styles = StyleSheet.create({
  links: {
    marginTop: SPACE.xl,
  },
  link: {
    paddingVertical: SPACE.md,
    flexDirection: 'row',
    alignItems: 'center',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderColor: COLORS.separator,
  },
  pressed: {
    opacity: PRESSED_OPACITY,
  },
  drawing: {
    width: SIZE,
    height: SIZE,
    justifyContent: 'center',
  },
  text: {
    flex: 1,
    marginLeft: SPACE.md,
    marginRight: SPACE.sm,
  },
  title: {
    ...TYPE.row,
    lineHeight: LINE_HEIGHTS.normal,
  },
});
