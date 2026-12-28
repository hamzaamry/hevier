import { useId } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { COLORS } from '@/constants/theme';

interface ShadeProps {
  width: number;
  height: number;
  from: 'top' | 'bottom'; // its dark side
  style?: StyleProp<ViewStyle>;
}

// Darkens the edge of a photo, so white text on it stays readable.
export function Shade({ width, height, from, style }: ShadeProps) {
  const id = useId();
  return (
    <Svg style={style} width={width} height={height}>
      <Defs>
        <LinearGradient id={id} x1="0" y1={from === 'top' ? '0' : '1'} x2="0" y2={from === 'top' ? '1' : '0'}>
          <Stop offset="0" stopColor={COLORS.black} stopOpacity={0.45} />
          <Stop offset="1" stopColor={COLORS.black} stopOpacity={0} />
        </LinearGradient>
      </Defs>
      <Rect width="100%" height="100%" fill={`url(#${id})`} />
    </Svg>
  );
}
