import { SPACE } from '@/constants/layout';

// How far the floating tab bar sits from the bottom of the screen.
export function tabBarBottomFor(bottomInset: number): number {
  return Math.max(bottomInset, SPACE.sm) + SPACE.xs;
}
