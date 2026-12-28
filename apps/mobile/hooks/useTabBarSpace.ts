import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SPACE } from '@/constants/layout';
import { TAB_BAR_SIZES } from '@/constants/sizes';
import { useActiveWorkoutSelect } from '@/stores/activeWorkoutStore';
import type { ActiveWorkout } from '@/types/workout';

// How far the floating tab bar sits from the bottom of the screen.
export function useTabBarBottom() {
  return Math.max(useSafeAreaInsets().bottom, SPACE.sm) + SPACE.xs;
}

// Room a tab's page leaves under its last item, so the floating bar (and the workout
// pill above it) never hides it.
export function useTabBarSpace() {
  const working = useActiveWorkoutSelect(isWorking);
  const row = TAB_BAR_SIZES.height + SPACE.sm;
  return useTabBarBottom() + row * (working ? 2 : 1) + SPACE.lg;
}

function isWorking(workout: ActiveWorkout | null) {
  return workout !== null;
}
