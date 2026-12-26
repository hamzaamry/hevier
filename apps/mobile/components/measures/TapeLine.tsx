import { Path } from 'react-native-svg';

import { TAPE_SAG, TAPE_SPOTS } from '@/constants/body';
import type { TapeLineProps } from './types';

// The tape across the front body picture; drawn inside BodySide.
export function TapeLine({ kind, color, width }: TapeLineProps) {
  const { from, to, at } = TAPE_SPOTS[kind];
  const sag = (to - from) * TAPE_SAG;
  return <Path d={`M${from} ${at}Q${(from + to) / 2} ${at + sag} ${to} ${at}`} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" />;
}
