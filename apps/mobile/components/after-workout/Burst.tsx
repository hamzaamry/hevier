import { Polygon } from 'react-native-svg';

// A 14-pointed star in a 0..100 box (Smash, the lead).
const POINTS = Array.from({ length: 28 }, (_, i) => {
  const r = i % 2 ? 50 : 39;
  const a = (i * Math.PI) / 14;
  return `${50 + r * Math.cos(a)},${50 + r * Math.sin(a)}`;
}).join(' ');

export function Burst({ fill, stroke }: { fill: string; stroke?: string }) {
  return <Polygon points={POINTS} fill={fill} stroke={stroke} strokeWidth={stroke ? 3 : 0} />;
}
