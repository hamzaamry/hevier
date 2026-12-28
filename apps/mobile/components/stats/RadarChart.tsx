import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedProps, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Circle, G, Line, Path, Polygon, Text as SvgText } from 'react-native-svg';

import { COLORS, DISTRIBUTION_COLORS, FONTS, FONT_SIZES, STATS_COLORS } from '@/constants/theme';
import { STATISTICS_MOTION } from '@/constants/motion';
import { RADAR_MUSCLES } from '@/constants/muscles';
import { RADAR_MUSCLE_LABELS } from '@/constants/labels';
import { LAYOUT } from '@/constants/layout';
import { STATISTICS_SIZES } from '@/constants/sizes';
import { labelAnchor, labelDy, radarLayout, radarPoint, radarPoints, ringValues, spokeAngle } from './radarGeometry';
import type { RadarChartProps, RadarShapeProps } from './types';

const N = RADAR_MUSCLES.length;
const AnimatedPath = Animated.createAnimatedComponent(Path);

// The Muscle distribution radar: hard sets a week per muscle, this period in blue over the one
// before as a dashed outline, on a web with a ring every 2 sets. Tap a muscle to mark it.
export function RadarChart({ width, now, before, scale, selected, onSelect }: RadarChartProps) {
  const layout = radarLayout(width);
  const { height, cx, cy, radius } = layout;
  const shape = radarPoints(layout, RADAR_MUSCLES.map((m) => now.perWeek[m]), scale);
  const shapeBefore = radarPoints(layout, RADAR_MUSCLES.map((m) => before?.perWeek[m] ?? 0), scale);
  return (
    // Every number is also in the rows under it.
    <View style={styles.chart} importantForAccessibility="no-hide-descendants">
      <Svg width={width} height={height}>
        {ringValues(scale).map((v) => (
          <Polygon
            key={v}
            points={radarPoints(layout, RADAR_MUSCLES.map(() => v), scale).join(' ')}
            fill="none"
            stroke={v === scale ? STATS_COLORS.webEdge : STATS_COLORS.web}
          />
        ))}
        {RADAR_MUSCLES.map((m, i) => {
          const [x, y] = radarPoint(layout, i, N, scale, scale);
          const cos = Math.cos(spokeAngle(i, N));
          const sin = Math.sin(spokeAngle(i, N));
          const on = selected === m;
          return (
            <G key={m}>
              <Line x1={cx} y1={cy} x2={x} y2={y} stroke={on ? COLORS.primary : STATS_COLORS.web} />
              <SvgText
                x={cx + cos * (radius + STATISTICS_SIZES.labelGap)}
                y={cy + sin * (radius + STATISTICS_SIZES.labelGap) + labelDy(sin)}
                fill={on ? COLORS.primary : COLORS.text}
                fontSize={FONT_SIZES.small}
                fontFamily={FONTS.regular}
                textAnchor={labelAnchor(cos)}>
                {RADAR_MUSCLE_LABELS[m]}
              </SvgText>
            </G>
          );
        })}
        {/* The edge's value under the top spoke. */}
        <SvgText x={cx + 4} y={cy - radius + 13} fill={STATS_COLORS.quiet} fontSize={FONT_SIZES.mini} fontFamily={FONTS.regular}>
          {scale}
        </SvgText>
        {before && <Polygon points={shapeBefore.join(' ')} fill="none" stroke={DISTRIBUTION_COLORS.previous} strokeWidth={1.5} strokeDasharray="5,4" />}
        {/* A new shape for each period, so it always starts from the one before. */}
        <Shape key={`${shape}`} from={shapeBefore} to={shape} />
        {selected && <Circle cx={shape[RADAR_MUSCLES.indexOf(selected)][0]} cy={shape[RADAR_MUSCLES.indexOf(selected)][1]} r={5} fill={COLORS.primary} />}
        {/* Invisible tap areas over each label and the middle of its spoke. */}
        {RADAR_MUSCLES.map((m, i) => {
          const [lx, ly] = radarPoint({ ...layout, radius: radius * 1.25 }, i, N, scale, scale);
          const [mx, my] = radarPoint(layout, i, N, scale * 0.55, scale);
          return (
            <G key={m} onPress={() => onSelect(selected === m ? null : m)}>
              <Circle cx={lx} cy={ly} r={26} fill={COLORS.black} fillOpacity={0.01} />
              <Circle cx={mx} cy={my} r={22} fill={COLORS.black} fillOpacity={0.01} />
            </G>
          );
        })}
      </Svg>
    </View>
  );
}

function Shape({ from, to }: RadarShapeProps) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.set(withTiming(1, { duration: STATISTICS_MOTION.growMs, easing: Easing.out(Easing.cubic) }));
  }, [t]);
  const props = useAnimatedProps(() => ({
    d: `M${to.map(([x, y], i) => `${from[i][0] + (x - from[i][0]) * t.get()} ${from[i][1] + (y - from[i][1]) * t.get()}`).join('L')}Z`,
  }));
  return <AnimatedPath animatedProps={props} fill={COLORS.primary} fillOpacity={0.25} stroke={COLORS.primary} strokeWidth={2} />;
}

const styles = StyleSheet.create({
  // To the edges of the screen: the names need the room.
  chart: {
    marginHorizontal: -LAYOUT.screenMargin,
  },
});
