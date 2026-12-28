import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SPACE } from '@/constants/layout';
import { TAB_BAR_SIZES } from '@/constants/sizes';
import { tabBarBottomFor } from '@/lib/tabBar';
import { useActiveWorkoutSelect } from '@/stores/activeWorkoutStore';
import type { ActiveWorkout } from '@/types/workout';

export function useTabBarBottom() {
  return tabBarBottomFor(useSafeAreaInsets().bottom);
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
