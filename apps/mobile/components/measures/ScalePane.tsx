import { Pressable, StyleSheet, Text, View } from 'react-native';

import { MEASURE_SCALES } from '@/constants/body';
import { SPACE } from '@/constants/layout';
import { LINE_HEIGHTS, STATS_COLORS, TYPE } from '@/constants/theme';
import { againstLast } from '@/lib/body/day';
import { measureRange, shownMeasure } from '@/lib/domain/measures';
import { Scale } from './Scale';
import type { ScalePaneProps } from './types';
import { ValueInput } from './ValueInput';

// The weight of the day: the number, how it compares, and the scale. Tap the number to type it.
export function ScalePane({ unit, value, day, locked, typing, wrong, onTyping, onWrong, onDraft, ...scale }: ScalePaneProps) {
  const shown = shownMeasure(value, unit);
  const { min, max } = measureRange('weight', unit);
  return (
    <View style={styles.pane}>
      <Pressable style={styles.number} onPress={() => onTyping(true)} disabled={locked || typing} accessibilityRole="button" accessibilityLabel={`${shown} ${unit}`} accessibilityHint={locked ? undefined : 'Types the weight'}>
        {typing ? (
          <ValueInput
            kind="weight"
            unit={unit}
            shown={shown}
            style={styles.value}
            onValue={(kg) => {
              onWrong(kg === null);
              if (kg !== null) onDraft(kg);
            }}
            onDone={() => onTyping(false)}
          />
        ) : (
          <Text style={styles.value} maxFontSizeMultiplier={1.3}>
            {shown.toFixed(MEASURE_SCALES[unit].decimals)}
          </Text>
        )}
        <Text style={styles.unit} maxFontSizeMultiplier={1.3}>
          {' '}
          {unit}
        </Text>
      </Pressable>
      <Text style={styles.compared}>{wrong ? `Enter ${min} to ${max} ${unit}` : againstLast(scale.readings, day, value, unit === 'lb' ? 'lb' : 'kg')}</Text>
      <Scale {...scale} unit={unit} value={value} day={day} locked={locked} onDraft={onDraft} />
    </View>
  );
}

const styles = StyleSheet.create({
  pane: {
    flex: 1,
    justifyContent: 'center',
  },
  number: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'center',
  },
  value: {
    ...TYPE.heroBold,
    fontFamily: TYPE.bodySemibold.fontFamily,
    lineHeight: LINE_HEIGHTS.hero,
    fontVariant: ['tabular-nums'],
  },
  unit: {
    ...TYPE.heading,
  },
  compared: {
    marginBottom: SPACE.lg,
    textAlign: 'center',
    ...TYPE.body,
    color: STATS_COLORS.quiet,
  },
});
