import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Svg, { Line, Path } from 'react-native-svg';

import { MEASURE_SCALES } from '@/constants/body';
import { BORDER_WIDTHS } from '@/constants/layout';
import { BODY_SIZES } from '@/constants/sizes';
import { COLORS, TYPE } from '@/constants/theme';
import { measureRange, snapMeasure } from '@/lib/domain/measures';
import type { RulerProps } from './types';

// A tape under a fixed blue line: drag it, the value follows tick by tick.
export function Ruler({ kind, unit, value, onChange }: RulerProps) {
  const [width, setWidth] = useState(0);
  // While dragging: where it began, and the exact place between two ticks.
  const [drag, setDrag] = useState<{ from: number; at: number } | null>(null);
  const { step, major } = MEASURE_SCALES[unit];
  const range = measureRange(kind, unit);
  const at = drag?.at ?? value;

  function move(dx: number) {
    const from = drag?.from ?? value;
    const next = Math.min(range.max, Math.max(range.min, from - (dx / BODY_SIZES.rulerTickGap) * step));
    setDrag({ from, at: next });
    const snapped = snapMeasure(next, kind, unit);
    if (snapped === value) return;
    if (Math.floor(snapped) !== Math.floor(value)) Haptics.selectionAsync().catch(() => {});
    onChange(snapped);
  }

  const pan = Gesture.Pan()
    .runOnJS(true)
    .onStart(() => setDrag({ from: value, at: value }))
    .onUpdate((e) => move(e.translationX))
    .onFinalize(() => setDrag(null));

  const x = (tick: number) => width / 2 + (tick - at / step) * BODY_SIZES.rulerTickGap;
  const half = width / 2 / BODY_SIZES.rulerTickGap;
  const first = Math.max(Math.round(range.min / step), Math.ceil(at / step - half));
  const last = Math.min(Math.round(range.max / step), Math.floor(at / step + half));
  const ticks = Array.from({ length: Math.max(0, last - first + 1) }, (_, i) => first + i);
  const majors = ticks.filter((t) => t % major === 0);
  const path = (list: number[], height: number) => list.map((t) => `M${x(t)} 0V${height}`).join('');

  return (
    <GestureDetector gesture={pan}>
      <View style={styles.ruler} onLayout={(e) => setWidth(e.nativeEvent.layout.width)} accessible={false}>
        {width > 0 && (
          <>
            <Svg width={width} height={BODY_SIZES.rulerHeight}>
              <Path d={path(ticks, BODY_SIZES.rulerMinor)} stroke={COLORS.textSecondary} strokeWidth={BORDER_WIDTHS.hairline} />
              <Path d={path(majors, BODY_SIZES.rulerMajor)} stroke={COLORS.iconMuted} strokeWidth={BORDER_WIDTHS.thin} />
              <Line x1={width / 2} x2={width / 2} y1={0} y2={BODY_SIZES.rulerMajor} stroke={COLORS.primary} strokeWidth={BORDER_WIDTHS.thin} />
            </Svg>
            {majors.map((t) => (
              <Text key={t} style={[styles.label, { left: x(t) - BODY_SIZES.rulerLabelWidth / 2 }]}>
                {Math.round(t * step)}
              </Text>
            ))}
          </>
        )}
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  ruler: {
    flex: 1,
    height: BODY_SIZES.rulerHeight,
    overflow: 'hidden',
  },
  label: {
    position: 'absolute',
    bottom: 0,
    width: BODY_SIZES.rulerLabelWidth,
    textAlign: 'center',
    ...TYPE.mini,
    color: COLORS.textSecondary,
  },
});
