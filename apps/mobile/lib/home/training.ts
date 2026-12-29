import { TRAINING_SIZES as S } from '@/constants/sizes';
import { clock } from '@/lib/format/duration';
import { minutesLabel, timeAgo } from '@/lib/format/feed';
import { parseClock, parseNumber, setBadges, setValue } from '@/lib/format/setFormat';
import { plural } from '@/lib/format/text';
import { shownWeight, unitSuffix, type WeightUnit } from '@/lib/format/weightUnit';
import { homeTextWidth } from '@/lib/home/layout';
import { shortName, shortNames } from '@/lib/home/next';
import { setRecords } from '@/lib/stats/records';
import { doneOrder, nextSet } from '@/lib/workout/nextSet';
import { setGain } from '@/lib/workout/progress';
import { supersetBlocks } from '@/lib/workout/supersets';
import type { ExerciseType } from '@/types/exercise';
import type { Place, Places, Training, TrainingBlock, TrainingLayout, TrainingNext } from '@/types/training';
import type { ActiveExercise, ActiveSet, ActiveWorkout, SetValues } from '@/types/workout';

// Home during a workout: what its line says, and where everything on it sits.

export const ADD = 'add'; // the row after the last set of a workout without a routine

export interface WeightShown {
  perHand: boolean;
  unit: WeightUnit;
}

// "27.5 × 12", "12 reps", "01:30", "2km - 15:00"
function short(type: ExerciseType, s: SetValues, { perHand, unit }: WeightShown): string {
  if (type === 'duration' || type === 'distance_duration') return setValue(type, s);
  if (type === 'weight_reps' && s.weightKg) {
    const weight = shownWeight(s.weightKg, perHand, unit);
    return s.reps ? `${weight} × ${s.reps}` : `${weight} ${unitSuffix(unit)}`;
  }
  return s.reps ? `${s.reps} ${plural(s.reps, 'rep')}` : '';
}

function valuesOf(set: ActiveSet): SetValues {
  return { weightKg: parseNumber(set.weight), reps: parseNumber(set.reps), distanceKm: parseNumber(set.km), durationSeconds: parseClock(set.time) };
}

const hasValues = (s: SetValues) => !!(s.weightKg || s.reps || s.distanceKm || s.durationSeconds);
const typed = (type: ExerciseType, set: ActiveSet, shown: WeightShown) => (hasValues(valuesOf(set)) ? short(type, valuesOf(set), shown) : '');

function setName({ sets }: ActiveExercise, set: ActiveSet): string {
  if (set.setType === 'warmup') return 'Warm up';
  return set.setType === 'failure' ? 'Failure set' : `Set ${setBadges(sets.map((s) => s.setType))[sets.indexOf(set)]}`;
}

// What to beat: last time's set, or the one just done when that was heavier. It never asks for less.
function toBeat(exercise: ActiveExercise, set: ActiveSet, shown: WeightShown, who: string): Pick<TrainingNext, 'value' | 'under'> {
  const { type, sets } = exercise;
  const index = sets.indexOf(set);
  const planned = typed(type, set, shown);
  const before = exercise.previous[index];
  if (set.setType === 'warmup') {
    const last = before && hasValues(before) ? short(type, before, shown) : '';
    return { value: planned || last || setName(exercise, set), under: who ? `${who}, warm-up.` : 'Warm-up set.' };
  }
  const last = before && before.setType !== 'warmup' && hasValues(before) ? short(type, before, shown) : '';
  const done = sets[index - 1];
  const least = last ? (before.weightKg ?? 0) : parseNumber(set.weight);
  if (type === 'weight_reps' && done?.done && done.setType !== 'warmup' && least !== null && (parseNumber(done.weight) ?? 0) > least) {
    const said = who || 'You just did this';
    return { value: typed(type, done, shown), under: last ? `${said}. Last time: ${last}.` : `${said}.` };
  }
  if (last) return { value: last, under: who ? `${who}, last time.` : 'Last time. Beat it.' };
  const name = setName(exercise, set);
  const count = sets.filter((s) => s.setType !== 'warmup').length;
  return { value: planned || name, under: who ? `${who}. Nothing to beat yet.` : planned ? `${name} of ${count}. Nothing to beat yet.` : 'Nothing to beat yet.' };
}

// "12, 10, 8" once it is done; before that how many sets there are.
function metaOf({ type, sets }: ActiveExercise): string {
  const done = sets.filter((s) => s.done).map(valuesOf);
  const all = `${sets.length} ${plural(sets.length, 'set')}`;
  if (done.length < sets.length || !done.length) return done.length ? `${done.length} of ${all}` : all;
  if (type === 'duration') return done.map((s) => clock(s.durationSeconds)).filter(Boolean).join(', ') || all;
  return done.map((s) => (type === 'distance_duration' ? `${s.distanceKm ?? 0}km` : (s.reps ?? 0))).join(', ');
}

export function trainingOf(workout: ActiveWorkout, shownOf: (exerciseId: string) => WeightShown): Training {
  const names = new Map(workout.exercises.map((e, i, all) => [e.key, shortNames(all.map((x) => x.name))[i]]));
  let better = 0;
  let records = 0;
  const blocks = supersetBlocks(workout.exercises).map(({ exercises }): TrainingBlock => {
    const sets = doneOrder(exercises).map(({ exercise, set }) => {
      const shown = shownOf(exercise.exerciseId);
      const gain = set.done ? setGain(exercise.type, exercise.previous[exercise.sets.indexOf(set)], set, shown.perHand, shown.unit) : null;
      const record = set.done && setRecords(exercise.type, exercise.bests ?? null, exercise.sets, set.key).length > 0;
      if (gain) better++;
      if (record) records++;
      return {
        key: set.key,
        value: typed(exercise.type, set, shown) || (set.done ? 'Done' : setName(exercise, set)),
        gain: gain?.label ?? '',
        record,
        done: set.done,
        who: exercises.length > 1 ? names.get(exercise.key)! : '',
      };
    });
    return {
      key: `exercise-${exercises[0].key}`,
      name: exercises.length > 1 ? 'Superset' : names.get(exercises[0].key)!,
      meta: exercises.length > 1 ? exercises.map((e) => names.get(e.key)).join(', ') : metaOf(exercises[0]),
      past: sets.length > 0 && sets.every((s) => s.done),
      record: sets.some((s) => s.record),
      sets,
    };
  });

  const total = blocks.reduce((n, b) => n + b.sets.length, 0);
  const done = blocks.reduce((n, b) => n + b.sets.filter((s) => s.done).length, 0);
  const coming = nextSet(workout.exercises, workout.lastTicked);
  let next: TrainingNext | null = null;
  if (coming) {
    const { exercise, set } = coming;
    const block = blocks.findIndex((b) => b.sets.some((s) => s.key === set.key));
    const { who } = blocks[block].sets.find((s) => s.key === set.key)!;
    next = { ...toBeat(exercise, set, shownOf(exercise.exerciseId), who), key: set.key, block };
  } else if (workout.routineId === null || total === 0) {
    next = { key: ADD, block: blocks.length - 1, value: blocks.length ? 'Add your next set' : 'Add an exercise', under: '' };
  }
  const ticked = blocks.flatMap((b) => b.sets).filter((s) => s.done);
  return {
    title: next ? shortName(workout.title) : total === 1 ? 'The set is done.' : `All ${total} sets done.`,
    count: next && total ? `${done} of ${total} ${plural(total, 'set')}` : '',
    better,
    records,
    done,
    blocks,
    next,
    last: (ticked.find((s) => s.key === workout.lastTicked) ?? ticked.at(-1))?.key ?? null,
  };
}

// "3 beat last time, 1 record.", and how long it took once all is done.
export function scoreLine({ better, records }: Training, minutes: number | null): string {
  const score = [better && `${better} beat last time`, records && `${records} ${plural(records, 'record')}`].filter(Boolean).join(', ');
  return [score && `${score}.`, minutes && `${minutesLabel(minutes)}.`].filter(Boolean).join(' ');
}

export function leftLine({ startTime, lastTickedAt }: ActiveWorkout, now: Date): string {
  const ago = timeAgo(new Date(lastTickedAt ?? startTime).toISOString(), now).replace('Yesterday', 'yesterday').replace('Just now', 'just now');
  return `${lastTickedAt ? 'Last set' : 'Started'} ${ago}.`;
}

// How much a text of `size` shrinks to fit beside the line; past half it is cut instead.
export const fit = (text: string, size: number, spacing: number) => Math.max(0.5, Math.min(1, S.room / homeTextWidth(text, size, spacing)));

const hidden = (y: number): Place => ({ y, k: S.small, o: 0, dot: 0, r: S.dot, tail: 0 });

// Where everything sits, on a 360 wide phone. `gap`: the room the rest (or Finish and Discard)
// opens before the next set. `folded`: all of it goes into the top of the line, on Finish.
export function trainingPlaces({ blocks, next }: Training, gap: number, folded = false): TrainingLayout {
  const places: Places = { rest: hidden(0), under: hidden(0) };
  let y = 0;
  let from = 0; // of the open exercise
  let last = ADD;
  const open = () => {
    places.rest = { ...hidden(y + S.gapTop), o: gap ? 1 : 0 };
    y += gap;
  };
  const nextRow = (value: string) => {
    return { y: y + S.nextMiddle, k: fit(value, S.value, S.valueSpacing), o: 1, dot: 1, r: S.nextDot, tail: 0 };
  };

  blocks.forEach((block, b) => {
    const current = next?.block === b;
    // Before the first set of an exercise the rest sits above its name.
    const above = current && b > 0 && block.sets[0]?.key === next.key;
    if (current) from = y;
    if (above) open();
    const wide = fit(block.name, S.name, S.nameSpacing);
    places[block.key] = {
      y: y + (current ? S.nameMiddle : S.foldedMiddle),
      k: current ? wide : Math.min(S.foldedName, wide),
      o: current || block.past ? 1 : S.coming,
      dot: current ? 0 : 1,
      r: S.dot,
      tail: current ? 0 : block.past ? 1 : S.comingMeta,
    };
    const base = y + S.foldedMiddle;
    y += current ? S.nameHeight : S.folded;
    for (const set of block.sets) {
      if (!current) {
        places[set.key] = hidden(base);
      } else if (set.key === next.key) {
        if (!above) open();
        places[set.key] = nextRow(next.value);
        places.under = { ...hidden(y + S.underMiddle), o: 1 };
        y += S.next;
      } else {
        const o = set.done ? 1 : S.faded;
        places[set.key] = { y: y + S.setMiddle, k: S.small, o, dot: 1, r: S.dot, tail: o };
        y += S.set;
      }
    }
    if (current && next.key !== ADD) y += S.nameGap;
    last = (current && block.sets.at(-1)?.key) || block.key;
  });
  if (!next || next.key === ADD) open();
  if (next?.key === ADD) {
    places[ADD] = nextRow(next.value);
    y += S.next;
    last = ADD;
  }
  if (folded) for (const id in places) places[id] = { ...places[id], y: S.foldedMiddle };
  return { places, height: y, scrollTo: next && !folded ? Math.max(0, from - S.above) : 0, first: blocks[0]?.key ?? ADD, last };
}
