import { Scales } from 'phosphor-react-native/src/icons/Scales';
import { SheetItem, sheetIcon } from '@/components/ui/BottomSheet';
import type { WeightUnit } from '@/lib/format/weightUnit';
import { toggleWeightUnit } from '@/stores/weightUnits';

export function UnitMenuItem({ unitSwitch, onDismiss }: { unitSwitch: { exerciseId: string; unit: WeightUnit } | null | undefined; onDismiss: () => void }) {
  if (!unitSwitch) return null;
  return (
    <SheetItem
      icon={<Scales {...sheetIcon} />}
      label={unitSwitch.unit === 'kg' ? 'Use lbs' : 'Use kg'}
      onPress={() => {
        toggleWeightUnit(unitSwitch.exerciseId);
        onDismiss();
      }}
    />
  );
}
