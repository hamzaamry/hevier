import { useCallback } from 'react';

import type { WeightShown } from '@/lib/format/setFormat';
import { exerciseUnit } from '@/lib/format/weightUnit';
import { usePerHandOn } from '@/stores/perHand';
import { useUnitSettings } from '@/stores/weightUnits';

// Per hand or not, kg or lb, for any exercise: where several are on one line.
export function useWeightShown(): (exerciseId: string) => WeightShown {
  const perHand = usePerHandOn();
  const units = useUnitSettings();
  return useCallback((id) => ({ perHand: perHand.has(id), unit: exerciseUnit(id, units) }), [perHand, units]);
}
