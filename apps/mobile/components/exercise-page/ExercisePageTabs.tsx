import { Tabs } from '@/components/ui/Tabs';
import { EXERCISE_PAGE_TABS } from '@/constants/exercise';
import { EXERCISE_TAB_LABELS } from '@/constants/labels';
import type { ExercisePageTabsProps } from './types';

// Summary / History / How to.
export function ExercisePageTabs(props: ExercisePageTabsProps) {
  return <Tabs tabs={EXERCISE_PAGE_TABS} labels={EXERCISE_TAB_LABELS} {...props} />;
}
