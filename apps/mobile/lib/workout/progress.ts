import { SET_FIELDS } from '@/constants/setFields';
import { clock } from '@/lib/format/duration';
import { parseClock, parseNumber } from '@/lib/format/setFormat';
import { shownWeight, unitSuffix, type WeightUnit } from '@/lib/format/weightUnit';
import { setRecords } from '@/lib/stats/records';
import type { ExerciseType } from '@/types/exercise';
import type { Climb, SetGain, SetProgress } from '@/types/progress';
import type { SetRecord } from '@/types/records';
import type { SetFieldKey } from '@/types/setFields';
import type { EditorSet } from '@/types/routine';
import type { ActiveExercise, ActiveSet } from '@/types/workout';

const hundredths = (n: number) => Number(n.toFixed(2));

// What a set did better than the same set last time; null = nothing. Less weight is never a gain, more weight always is.
export function setGain(
  type: ExerciseType,
  previous: EditorSet | undefined,
  set: Pick<ActiveSet, 'setType' | 'weight' | 'reps' | 'km' | 'time'>,
  perHand = false,
  unit: WeightUnit = 'kg'
): SetGain | null {
  if (!previous || previous.setType === 'warmup' || set.setType === 'warmup') return null;
  if (type === 'duration') {
    const more = (parseClock(set.time) ?? 0) - (previous.durationSeconds ?? 0);
    return previous.durationSeconds && more > 0 ? { label: `+${clock(more)}`, fields: ['time'], climb: null } : null;
  }
  if (type === 'distance_duration') {
    const more = hundredths((parseNumber(set.km) ?? 0) - (previous.distanceKm ?? 0));
    return previous.distanceKm && more > 0 ? { label: `+${more} km`, fields: ['km'], climb: null } : null;
  }
  const reps = parseNumber(set.reps) ?? 0;
  const lastReps = previous.reps ?? 0;
  if (reps <= 0 || lastReps <= 0) return null;
  const shown = (kg: number | null) => (type === 'weight_reps' ? shownWeight(kg ?? 0, perHand, unit) : 0);
  const [weight, lastWeight] = [shown(parseNumber(set.weight)), shown(previous.weightKg)];
  const kgUp = hundredths(weight - lastWeight);
  const repsUp = hundredths(reps - lastReps);
  if (kgUp < 0 || (kgUp === 0 && repsUp <= 0)) return null;
  const parts: string[] = [];
  const fields: SetFieldKey[] = [];
  if (kgUp > 0) {
    parts.push(`+${kgUp} ${unitSuffix(unit)}`);
    fields.push('weight');
  }
  if (repsUp > 0) {
    parts.push(`+${repsUp} ${repsUp === 1 ? 'rep' : 'reps'}`);
    fields.push('reps');
  }
  return {
    label: parts.join(', '),
    fields,
    climb: repsUp > 0 ? { field: 'reps', from: lastReps, to: reps } : { field: 'weight', from: lastWeight, to: weight },
  };
}

// How much a record went up: "+2.75 kg".
export function recordGain({ kind, value, best }: SetRecord, perHand: boolean, unit: WeightUnit): string {
  const more = value - best;
  if (kind === 'reps') return `+${more}`;
  if (kind === 'duration') return `+${clock(more)}`;
  if (kind === 'distance') return `+${hundredths(more)} km`;
  return `+${shownWeight(more, kind === 'weight' && perHand, unit)} ${unitSuffix(unit)}`;
}

function named(records: SetRecord[], perHand: boolean, unit: WeightUnit) {
  if (records.length === 1) return `${records[0].label}  ${recordGain(records[0], perHand, unit)}`;
  return records.map((r, i) => (i ? r.label.replace(/^Best /, '') : r.label)).join(' + ');
}

// What ticking this set is worth, whether it is ticked yet or not.
export function setProgress(
  exercise: Pick<ActiveExercise, 'type' | 'sets' | 'previous' | 'bests'>,
  setKey: string,
  perHand: boolean,
  unit: WeightUnit
): SetProgress {
  const { type, bests } = exercise;
  const index = exercise.sets.findIndex((s) => s.key === setKey);
  const sets = exercise.sets.map((s, i) => (i === index ? { ...s, done: true } : s));
  const records = setRecords(type, bests ?? null, sets, setKey);
  const weight = records.find((r) => r.kind === 'weight');
  const already = sets.some(
    (s, i) => i !== index && s.done && s.setType !== 'warmup' && (parseNumber(s.reps) ?? 0) > 0 && (parseNumber(s.weight) ?? 0) > (bests?.weightKg ?? Infinity)
  );
  return {
    gain: index < 0 ? null : setGain(type, exercise.previous[index], sets[index], perHand, unit),
    records,
    named: named(records, perHand, unit),
    jump: Math.max(0, ...records.map((r) => r.value / r.best - 1)),
    heaviest:
      weight && !already ? { field: 'weight', from: shownWeight(weight.best, perHand, unit), to: shownWeight(weight.value, perHand, unit) } : null,
  };
}

// The boxes that burn before the tick.
export function burningFields(type: ExerciseType, { gain }: SetProgress): SetFieldKey[] {
  return gain?.fields ?? SET_FIELDS[type].map((f) => f.field);
}

// One hit per extra rep, four at most; more weight is one hit.
export function hitCount(climb: Climb | null): number {
  return climb?.field === 'reps' ? Math.min(4, Math.max(1, Math.floor(climb.to - climb.from))) : 1;
}

// The set in hand burns if ticking it would be a record: the bigger the jump, the bigger the fire.
export function burningOf(exercise: ActiveExercise, setKey: string, perHand: boolean, unit: WeightUnit) {
  const next = setProgress(exercise, setKey, perHand, unit);
  if (!next.records.length) return null;
  const clip = next.jump > 0.09 ? ('boxLarge' as const) : next.jump > 0.04 ? ('boxMedium' as const) : ('boxSmall' as const);
  return { fields: burningFields(exercise.type, next), clip };
}
