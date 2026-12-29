import type { SetTableLayout } from '@/components/set-table/types';
import { SET_FIELDS } from '@/constants/setFields';
import type { WeightShown } from '@/lib/format/setFormat';
import type { ExerciseType } from '@/types/exercise';
import type { Columns } from './types';

export function columnsOf(type: ExerciseType, shown: WeightShown, layout: SetTableLayout): Columns {
  return { fields: SET_FIELDS[type], ...shown, layout };
}

// The columns every exercise of a superset has in common, said once over a round; null when they differ.
export function sharedColumns(all: Columns[]): Columns | null {
  const same = ({ fields, perHand, unit }: Columns) =>
    fields === all[0].fields && (!fields.some((f) => f.field === 'weight') || (perHand === all[0].perHand && unit === all[0].unit));
  return all.every(same) ? all[0] : null;
}
