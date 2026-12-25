import { useState } from 'react';
import { TextInput, type TextInputProps } from 'react-native';

import { kgTextFromBox, weightBoxText } from '@/lib/format/setFormat';
import type { WeightUnit } from '@/lib/format/weightUnit';
import { useSelectAllOnFocus } from '@/hooks/useSelectAllOnFocus';

// Shows per hand / lb, hands back the total in kg.
export function WeightInput({
  value,
  perHand,
  unit = 'kg',
  onChangeText,
  ...props
}: Omit<TextInputProps, 'value' | 'onChangeText'> & {
  value: string; // the total, in kg
  perHand: boolean;
  unit?: WeightUnit;
  onChangeText: (total: string) => void;
}) {
  const [typed, setTyped] = useState<string | null>(null);
  const shown = weightBoxText(value, typed, perHand, unit);
  const { ref, onFocus } = useSelectAllOnFocus(shown);
  return (
    <TextInput
      {...props}
      ref={ref}
      onFocus={onFocus}
      value={shown}
      onChangeText={(text) => {
        setTyped(text);
        onChangeText(kgTextFromBox(text, perHand, unit));
      }}
    />
  );
}
