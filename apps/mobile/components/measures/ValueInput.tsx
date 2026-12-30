import { useState } from 'react';
import { TextInput } from 'react-native';

import { MEASURE_LABELS } from '@/constants/labels';
import { COLORS } from '@/constants/theme';
import { parseMeasure } from '@/lib/domain/measures';
import type { ValueInputProps } from './types';

// The number itself, typed in its own place. Goes away with the keyboard.
export function ValueInput({ kind, unit, shown, style, onValue, onDone }: ValueInputProps) {
  const [text, setText] = useState(String(shown));
  return (
    <TextInput
      style={[style, { padding: 0 }]}
      value={text}
      onChangeText={(next) => {
        setText(next);
        onValue(parseMeasure(next, kind, unit));
      }}
      onBlur={onDone}
      autoFocus
      selectTextOnFocus
      keyboardType="decimal-pad"
      returnKeyType="done"
      maxLength={6}
      selectionColor={COLORS.primary}
      cursorColor={COLORS.primary}
      accessibilityLabel={`${MEASURE_LABELS[kind]} in ${unit}`}
    />
  );
}
