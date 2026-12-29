import { ArrowsLeftRight } from 'phosphor-react-native/src/icons/ArrowsLeftRight';
import { SheetItem, sheetIcon } from '@/components/ui/BottomSheet';
import { togglePerHand, usePerHand } from '@/stores/perHand';

// In a superset, whose rounds have no room for the exercise's "Weight: Per hand" row.
export function PerHandMenuItem({ exercise, onDismiss }: { exercise: { exerciseId: string; supersetId: string | null } | undefined; onDismiss: () => void }) {
  const perHand = usePerHand(exercise?.exerciseId ?? '');
  if (!exercise?.supersetId || perHand === null) return null;
  return (
    <SheetItem
      icon={<ArrowsLeftRight {...sheetIcon} />}
      label={perHand ? 'Show Total Weight' : 'Show Weight Per Hand'}
      onPress={() => {
        togglePerHand(exercise.exerciseId);
        onDismiss();
      }}
    />
  );
}
