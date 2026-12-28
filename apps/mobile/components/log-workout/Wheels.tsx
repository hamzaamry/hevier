import { StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useDerivedValue } from 'react-native-reanimated';
import { FONTS } from '@/constants/theme';
import { digitOffset, wheelAt } from '@/lib/workout/winMotion';
import type { DigitProps, WheelProps, WheelsProps } from './types';

const WIDTH = 0.62; // of the font size: every digit as wide, so nothing jumps sideways
const DOT = 0.26;
const LINE = 1.2; // Figtree's own line height: a smaller one cuts its letters on Android
const DIGITS = Array.from({ length: 10 }, (_, i) => i);

export function wheelsWidth(digits: number, decimals: number) {
  return digits * WIDTH + (decimals ? DOT : 0);
}

// A number with one wheel per digit; digits fade as they leave.
export function Wheels({ value, digits, decimals, size, color }: WheelsProps) {
  const text = { fontSize: size, lineHeight: size * LINE, color };
  return (
    <View style={styles.row}>
      {Array.from({ length: digits }, (_, i) => digits - 1 - i).map((place) => (
        <View key={place} style={styles.row}>
          {decimals > 0 && place === decimals - 1 && <Text allowFontScaling={false} style={[styles.digit, text, { width: size * DOT }]}>.</Text>}
          <Wheel value={value} place={place} decimals={decimals} size={size} text={text} />
        </View>
      ))}
    </View>
  );
}

function Wheel({ value, place, decimals, size, text }: WheelProps) {
  const wheel = useDerivedValue(() => wheelAt(value.get(), place, decimals));
  return (
    <View style={{ width: size * WIDTH, height: size * LINE }}>
      {DIGITS.map((digit) => (
        <Digit key={digit} wheel={wheel} digit={digit} size={size} text={text} />
      ))}
    </View>
  );
}

function Digit({ wheel, digit, size, text }: DigitProps) {
  const turn = useAnimatedStyle(() => {
    const { at, leading } = wheel.get();
    const off = digitOffset(at, digit);
    return { opacity: leading && digit === 0 ? 0 : Math.max(0, 1 - Math.abs(off) * 1.25), transform: [{ translateY: off * size * WIDTH }] };
  });
  return (
    <Animated.Text allowFontScaling={false} style={[styles.digit, StyleSheet.absoluteFill, text, turn]}>
      {digit}
    </Animated.Text>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
  },
  digit: {
    fontFamily: FONTS.semibold,
    textAlign: 'center',
    includeFontPadding: false,
  },
});
