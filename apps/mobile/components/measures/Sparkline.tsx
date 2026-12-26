import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, Stop } from 'react-native-svg';

import { BODY_SIZES } from '@/constants/sizes';
import { COLORS } from '@/constants/theme';
import { sparkline } from '@/lib/sparkline';
import type { SparklineProps } from './types';

// The shape of the change, without axes: a white line to the last value.
export function Sparkline({ values }: SparklineProps) {
  const [width, setWidth] = useState(0);
  const pad = BODY_SIZES.sparkDot + BODY_SIZES.sparkLine;
  const path = width > 0 ? sparkline(values, width, BODY_SIZES.sparkHeight, pad) : null;
  return (
    <View style={styles.box} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      {path && (
        <Svg width={width} height={BODY_SIZES.sparkHeight}>
          <Defs>
            <LinearGradient id="under" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={COLORS.white} stopOpacity={0.25} />
              <Stop offset="1" stopColor={COLORS.white} stopOpacity={0} />
            </LinearGradient>
          </Defs>
          <Path d={path.area} fill="url(#under)" />
          <Path d={path.line} fill="none" stroke={COLORS.white} strokeWidth={BODY_SIZES.sparkLine} strokeLinecap="round" />
          <Circle cx={path.last[0]} cy={path.last[1]} r={BODY_SIZES.sparkDot} fill={COLORS.white} />
        </Svg>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    height: BODY_SIZES.sparkHeight,
  },
});
