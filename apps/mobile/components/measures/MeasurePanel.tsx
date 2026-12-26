import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Keyboard as KeyboardIcon } from 'phosphor-react-native/src/icons/Keyboard';
import { Ruler as RulerIcon } from 'phosphor-react-native/src/icons/Ruler';

import { Button } from '@/components/ui/Button';
import { MEASURE_SCALES } from '@/constants/body';
import { MEASURE_LABELS, MEASURE_TIPS } from '@/constants/labels';
import { BORDER_WIDTHS, HIT_SLOPS, LAYOUT, RADIUS, SPACE } from '@/constants/layout';
import { BODY_SIZES, ICON_SIZES } from '@/constants/sizes';
import { COLORS, LINE_HEIGHTS, TYPE } from '@/constants/theme';
import { parseNumber } from '@/lib/format/setFormat';
import { measureRange, parseMeasure, stepMeasure, storedMeasure } from '@/lib/domain/measures';
import { Ruler } from './Ruler';
import { TapeFigure } from './TapeFigure';
import type { MeasurePanelProps } from './types';

// Under the rows while one is open: where the tape goes, a ruler with − / +, or a box to type in.
export function MeasurePanel({ kind, unit, shown, entered, last, typing, onTyping, onChange, onNext }: MeasurePanelProps) {
  const insets = useSafeAreaInsets();
  const [text, setText] = useState(entered ? String(shown) : '');
  // Next was tapped with something typed that can't be saved.
  const [refused, setRefused] = useState(false);
  const { step } = MEASURE_SCALES[unit];
  const { min, max } = measureRange(kind, unit);
  const invalid = typing && text.trim() !== '' && parseMeasure(text, kind, unit) === null;
  // Too small may only be half typed; too big can't get right any more.
  const wrong = invalid && (refused || (parseNumber(text) ?? 0) > max);
  const set = (value: number) => onChange(storedMeasure(value, unit));
  const ToggleIcon = typing ? RulerIcon : KeyboardIcon;

  function type(next: string) {
    setText(next);
    setRefused(false);
    // Out of range or half typed: nothing to save.
    onChange(parseMeasure(next, kind, unit) ?? undefined);
  }

  function toggleTyping() {
    setText(entered ? String(shown) : '');
    onTyping(!typing);
  }

  function goOn() {
    if (invalid) setRefused(true);
    else onNext();
  }

  return (
    <View style={[styles.panel, { paddingBottom: insets.bottom + SPACE.md }]}>
      <View style={styles.top}>
        {kind !== 'weight' && <TapeFigure kind={kind} />}
        <View style={styles.words}>
          <Text style={TYPE.calloutSemibold}>{MEASURE_LABELS[kind]}</Text>
          <Text style={[styles.tip, wrong && styles.wrong]}>{wrong ? `Enter ${min} to ${max} ${unit}.` : MEASURE_TIPS[kind]}</Text>
        </View>
        <Pressable onPress={toggleTyping} hitSlop={HIT_SLOPS.xl} accessibilityRole="button" accessibilityLabel={typing ? 'Use the ruler' : 'Type instead'}>
          <ToggleIcon size={ICON_SIZES.xxl} color={COLORS.iconMuted} />
        </Pressable>
      </View>
      {typing ? (
        <View style={styles.typeRow}>
          <TextInput
            style={styles.input}
            value={text}
            onChangeText={type}
            placeholder={String(shown)}
            placeholderTextColor={COLORS.textSecondary}
            selectionColor={COLORS.primary}
            cursorColor={COLORS.primary}
            keyboardType="decimal-pad"
            returnKeyType="next"
            submitBehavior="submit"
            autoFocus
            selectTextOnFocus
            onSubmitEditing={goOn}
            accessibilityLabel={`${MEASURE_LABELS[kind]} in ${unit}`}
          />
          <Text style={styles.unit}>{unit}</Text>
        </View>
      ) : (
        <View style={styles.rulerRow}>
          <StepButton label={`−${step}`} value={`${shown} ${unit}`} onPress={() => set(stepMeasure(shown, -1, kind, unit))} />
          <Ruler kind={kind} unit={unit} value={shown} onChange={set} />
          <StepButton label={`+${step}`} value={`${shown} ${unit}`} onPress={() => set(stepMeasure(shown, 1, kind, unit))} />
        </View>
      )}
      <Button label={last ? 'Done' : 'Next'} onPress={goOn} />
    </View>
  );
}

function StepButton({ label, value, onPress }: { label: string; value: string; onPress: () => void }) {
  return (
    <Pressable style={({ pressed }) => [styles.step, pressed && styles.pressed]} onPress={onPress} accessibilityRole="button" accessibilityLabel={label} accessibilityValue={{ text: value }}>
      <Text style={TYPE.calloutMedium}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  panel: {
    padding: LAYOUT.screenMargin,
    gap: SPACE.md,
    borderTopWidth: BODY_SIZES.panelLine,
    borderColor: COLORS.primary,
    backgroundColor: COLORS.surface,
  },
  top: {
    minHeight: BODY_SIZES.tape,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.md,
  },
  words: {
    flex: 1,
  },
  tip: {
    marginTop: SPACE.xxs,
    ...TYPE.small,
    lineHeight: LINE_HEIGHTS.compact,
    color: COLORS.textSecondary,
  },
  wrong: {
    color: COLORS.danger,
  },
  rulerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.md,
  },
  step: {
    width: BODY_SIZES.stepButtonWidth,
    height: BODY_SIZES.stepButtonHeight,
    borderRadius: RADIUS.button,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.raised,
  },
  pressed: {
    opacity: 0.7,
  },
  typeRow: {
    height: BODY_SIZES.rulerHeight,
    paddingHorizontal: SPACE.md,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: BORDER_WIDTHS.hairline,
    borderColor: COLORS.primary,
    borderRadius: RADIUS.md,
  },
  input: {
    flex: 1,
    padding: 0,
    ...TYPE.row,
  },
  unit: {
    ...TYPE.body,
    color: COLORS.textSecondary,
  },
});
