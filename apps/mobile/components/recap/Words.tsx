import { StyleSheet, Text } from 'react-native';

import { FONTS } from '@/constants/theme';
import type { WordsProps } from './types';

export const WORDS_LINE = 34;
const SIZE = 31.5;
const LETTER = 0.36; // about how wide a small letter is, of the size

// The size at which each of these lines fits in `width`.
export function wordsSize(lines: string[], width: number): number {
  return Math.min(SIZE, ...lines.map((line) => width / (line.length * LETTER)));
}

// The recap's light sentences, on the 360-wide stage.
export function Words({ children, color, size, style }: WordsProps) {
  return (
    <Text allowFontScaling={false} numberOfLines={size ? 1 : undefined} style={[styles.words, { color, fontSize: size ?? SIZE }, style]}>
      {children}
    </Text>
  );
}

const styles = StyleSheet.create({
  words: {
    fontFamily: FONTS.posterLight,
    lineHeight: WORDS_LINE,
    includeFontPadding: false,
  },
});
