import { Text, useWindowDimensions } from 'react-native';

import { FONTS } from '@/constants/theme';
import { homeTextWidth } from '@/lib/home/layout';
import type { AmountProps } from './types';

const GROWS = 1.2; // with the phone's big text setting

// A number and its unit at the right of a row. Its width is set: Android can measure it a
// hair too narrow, which drops the unit ("6,275 kg" -> "6,275").
export function Amount({ text, size, color }: AmountProps) {
  const { fontScale } = useWindowDimensions();
  const width = Math.ceil(homeTextWidth(text, size) * Math.min(GROWS, Math.max(1, fontScale))) + 2;
  return (
    <Text maxFontSizeMultiplier={GROWS} numberOfLines={1} style={{ width, textAlign: 'right', fontFamily: FONTS.bold, fontSize: size, color }}>
      {text}
    </Text>
  );
}
