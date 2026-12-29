import { StyleSheet, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { Fire } from './Fire';
import { ICON_SIZES } from '@/constants/sizes';
import { FLAME_COLORS } from '@/constants/theme';
import { PixelFire } from '@/modules/pixel-fire';
import type { FlameProps } from './types';

// 1 outside, 2 middle, 3 core; the moving one is drawn from the same blocks (scripts/design/bake-fire.ts).
const BLOCKS = ['....1....', '....11...', '...111...', '...1111..', '.1.11111.', '.1111211.', '11112211.', '111223211', '112233211', '112333211', '.1123321.', '..11111..'];

// Each colour also lies under the next ones, so no gaps show between blocks.
const LAYERS = [1, 2, 3].map((from) =>
  BLOCKS.flatMap((line, y) => [...line.matchAll(new RegExp(`[${from}-3]+`, 'g'))].map((run) => `M${run.index} ${y}h${run[0].length}v1.05h-${run[0].length}z`)).join('')
);

// The mark of a record.
export function Flame({ size = ICON_SIZES.xl, onBlue }: FlameProps) {
  const colors = onBlue ? FLAME_COLORS.onBlue : FLAME_COLORS.onBlack;
  return (
    <Svg width={size * 0.75} height={size} viewBox="0 0 9 12">
      {LAYERS.map((d, i) => (
        <Path key={i} d={d} fill={colors[i]} />
      ))}
    </Svg>
  );
}

// The same flame burning, while training: on a blue row, or on Home's black.
export function LiveFlame({ onBlack }: { onBlack?: boolean }) {
  const still = useReducedMotion();
  if (still || !PixelFire) return <Flame onBlue={!onBlack} />;
  return (
    <View style={styles.live}>
      <Fire clip={onBlack ? 'flameOnBlack' : 'flame'} x={11} y={14} />
    </View>
  );
}

const styles = StyleSheet.create({
  // Its light reaches past this box.
  live: {
    width: 22,
    height: 28,
  },
});
