import { parseClock, parseNumber, previousLabel, setBadges } from '@/lib/format/setFormat';
import { shownWeight, unitSuffix, type WeightUnit } from '@/lib/format/weightUnit';
import { supersetBlocks } from '@/lib/workout/supersets';
import type { NextSet } from '@/types/progress';
import type { ActiveExercise, ActiveSet } from '@/types/workout';
import { setGain } from './progress';

// The next set of a workout and what is said about it: the rest bar, the fire
// before the tick and the workout notification all follow this one.

type Grouped = Pick<ActiveExercise, 'sets' | 'supersetId'>;

// Every set in the order they are done: a superset goes round, one set of each exercise at a time.
export function doneOrder<T extends Grouped>(exercises: T[]): NextSet<T>[] {
  return supersetBlocks(exercises).flatMap((block) => {
    if (!block.supersetId) return block.exercises.flatMap((exercise) => exercise.sets.map((set) => ({ exercise, set })));
    const rounds = Math.max(...block.exercises.map((e) => e.sets.length));
    return Array.from({ length: rounds }, (_, i) => block.exercises.filter((e) => e.sets[i]).map((exercise) => ({ exercise, set: exercise.sets[i] }))).flat();
  });
}

// Where the last ticked set is; unticked or deleted since: the last one done.
function lastDone<T extends Grouped>(all: NextSet<T>[], ticked?: string) {
  const at = all.findIndex((s) => s.set.done && s.set.key === ticked);
  return at < 0 ? all.findLastIndex((s) => s.set.done) : at;
}

// The set after the last ticked one, so a set skipped earlier doesn't take
// over; when nothing is left after it, the first set still open.
export function nextSet<T extends Grouped>(exercises: T[], ticked?: string): NextSet<T> | null {
  const all = doneOrder(exercises);
  return all.slice(lastDone(all, ticked) + 1).find((s) => !s.set.done) ?? all.find((s) => !s.set.done) ?? null;
}

// The set the fire waits on: the one being edited, else the next one.
export function setInHand(exercises: Grouped[], edited: string | null, ticked?: string): string | null {
  const editing = exercises.some((e) => e.sets.some((s) => s.key === edited && !s.done));
  return editing ? edited : (nextSet(exercises, ticked)?.set.key ?? null);
}

const reps = (n: number) => `${n} ${n === 1 ? 'rep' : 'reps'}`;

// "80 kg x 11 reps", "11 reps", "01:30", "2 km - 15:00"; '' when nothing is typed. `short`: "80 kg x 11".
// Dumbbells per hand (db/perHand/perHand.ts): "15 kg each x 11 reps".
export function setValues(
  { type }: Pick<ActiveExercise, 'type'>,
  set: ActiveSet,
  perHand = false,
  unit: WeightUnit = 'kg',
  short = false
): string {
  const weight = parseNumber(set.weight);
  const count = parseNumber(set.reps);
  const km = parseNumber(set.km);
  const time = parseClock(set.time) === null ? '' : set.time.trim();
  const parts =
    type === 'weight_reps'
      ? [
          weight !== null && `${shownWeight(weight, perHand, unit)} ${unitSuffix(unit)}${perHand ? ' each' : ''}`,
          count !== null && (short && weight !== null ? `${count}` : reps(count)),
        ]
      : type === 'reps_only'
        ? [count !== null && reps(count)]
        : type === 'duration'
          ? [time]
          : [km !== null && `${km} km`, time];
  return parts.filter((p): p is string => !!p).join(type === 'weight_reps' ? ' x ' : ' - ');
}

// The rest bar's words: the next set, and under it what beats last time, or the lift when it changes.
export function restWords(
  exercises: ActiveExercise[],
  ticked: string | undefined,
  perHand: boolean,
  unit: WeightUnit
): { title: string; line: string } | null {
  const next = nextSet(exercises, ticked);
  if (!next) return null;
  const { exercise, set } = next;
  const { type, sets } = exercise;
  const index = sets.indexOf(set);
  const badges = setBadges(sets.map((s) => s.setType));
  const numbered = badges.filter((b) => Number(b)).length;
  const name = set.setType === 'warmup' ? 'Warm-up set' : set.setType === 'failure' ? 'Failure set' : `Set ${badges[index]}`;
  const title = setValues(exercise, set, perHand, unit, true);

  const all = doneOrder(exercises);
  const before = all[lastDone(all, ticked)]?.exercise;
  if (before && before !== exercise) return { title: title || name, line: exercise.name };

  const previous = exercise.previous[index];
  const last = previousLabel(type, previous, perHand, unit);
  if (!previous || last === '-' || set.setType === 'warmup' || previous.setType === 'warmup') {
    return { title: title || exercise.name, line: Number(badges[index]) ? `${name} of ${numbered}` : name };
  }
  const gain = setGain(type, previous, set, perHand, unit);
  const shown = (kg: number | null) => shownWeight(kg ?? 0, perHand, unit);
  const sameWeight = type === 'reps_only' || (type === 'weight_reps' && shown(parseNumber(set.weight)) === shown(previous.weightKg));
  const said = gain
    ? `${gain.label.replaceAll('+', '')} more than last time`
    : sameWeight && previous.reps
      ? `${previous.reps + 1} reps beat last time`
      : `Last time ${type === 'reps_only' ? reps(previous.reps ?? 0) : last}`;
  return { title: title || exercise.name, line: `${name}. ${said}` };
}
