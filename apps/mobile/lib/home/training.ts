import { SPACE } from '@/constants/layout';
import { TRAINING_SIZES as S } from '@/constants/sizes';
import { clock } from '@/lib/format/duration';
import { minutesLabel, timeAgo } from '@/lib/format/feed';
import { parseNumber, setBadges, shortSet, typedSet, valuesOf, type WeightShown } from '@/lib/format/setFormat';
import { plural } from '@/lib/format/text';
import { homeTextWidth } from '@/lib/home/layout';
import { shortName, shortNames } from '@/lib/home/next';
import { setRecords } from '@/lib/stats/records';
import { nextSet } from '@/lib/workout/nextSet';
import { setGain } from '@/lib/workout/progress';
import { letterOf, roundsOf, supersetBlocks } from '@/lib/workout/supersets';
import type { Place, Places, Training, TrainingBlock, TrainingLayout, TrainingNext, TrainingSet } from '@/types/training';
import type { ActiveExercise, ActiveSet, ActiveWorkout } from '@/types/workout';

// Home during a workout: what its line says, and where everything on it sits.

export const ADD = 'add'; // the row after the last set of a workout without a routine

function setName({ sets }: ActiveExercise, set: ActiveSet): string {
  if (set.setType === 'warmup') return 'Warm up';
  return set.setType === 'failure' ? 'Failure set' : `Set ${setBadges(sets.map((s) => s.setType))[sets.indexOf(set)]}`;
}

// What to beat: last time's set, or the one just done when that was heavier. It never asks for less.
function toBeat(exercise: ActiveExercise, set: ActiveSet, shown: WeightShown, who: string): Pick<TrainingNext, 'value' | 'under'> {
  const { type, sets } = exercise;
  const index = sets.indexOf(set);
  const planned = typedSet(type, set, shown);
  const before = exercise.previous[index];
  if (set.setType === 'warmup') {
    const last = before ? shortSet(type, before, shown) : '';
    return { value: planned || last || setName(exercise, set), under: who ? `${who}, warm-up.` : 'Warm-up set.' };
  }
  const last = before && before.setType !== 'warmup' ? shortSet(type, before, shown) : '';
  const done = sets[index - 1];
  const least = last ? (before.weightKg ?? 0) : parseNumber(set.weight);
  if (type === 'weight_reps' && done?.done && done.setType !== 'warmup' && least !== null && (parseNumber(done.weight) ?? 0) > least) {
    const said = who || 'You just did this';
    return { value: typedSet(type, done, shown), under: last ? `${said}. Last time: ${last}.` : `${said}.` };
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
  const coming = nextSet(workout.exercises, workout.lastTicked);
  let better = 0;
  let records = 0;
  const blocks = supersetBlocks(workout.exercises).map(({ exercises }): TrainingBlock => {
    const superset = exercises.length > 1;
    const rounds = roundsOf(exercises);
    const open = rounds.findIndex((r) => r.some((s) => s.set === coming?.set));
    const setOf = ({ exercise, set, member }: (typeof rounds)[number][number], round: number): TrainingSet => {
      const shown = shownOf(exercise.exerciseId);
      const gain = set.done ? setGain(exercise.type, exercise.previous[exercise.sets.indexOf(set)], set, shown.perHand, shown.unit) : null;
      const record = set.done && setRecords(exercise.type, exercise.bests ?? null, exercise.sets, set.key).length > 0;
      if (gain) better++;
      if (record) records++;
      return {
        key: set.key,
        value: typedSet(exercise.type, set, shown) || (set.done ? 'Done' : setName(exercise, set)),
        gain: gain?.label ?? '',
        record,
        done: set.done,
        who: superset ? names.get(exercise.key)! : '',
        ...(superset ? { in: { round, member, letter: letterOf(member), of: exercises.length, done: false, record: false } } : {}),
      };
    };
    const sets = rounds.flatMap((r, i) => {
      const round = r.map((s) => setOf(s, i));
      for (const { in: at } of round) if (at) Object.assign(at, { done: round.every((s) => s.done), record: round.some((s) => s.record) });
      return round;
    });
    return {
      key: `exercise-${exercises[0].key}`,
      name: !superset ? names.get(exercises[0].key)! : open < 0 ? 'Superset' : `Round ${open + 1} of ${rounds.length}`,
      meta: superset ? exercises.map((e) => names.get(e.key)).join(', ') : metaOf(exercises[0]),
      past: sets.length > 0 && sets.every((s) => s.done),
      record: sets.some((s) => s.record),
      sets,
    };
  });

  const total = blocks.reduce((n, b) => n + b.sets.length, 0);
  const done = blocks.reduce((n, b) => n + b.sets.filter((s) => s.done).length, 0);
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

const hidden = (y: number): Place => ({ x: 0, y, k: S.small, o: 0, dot: 0, r: S.dot, tail: 0 });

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
    return { x: 0, y: y + S.nextMiddle, k: fit(value, S.value, S.valueSpacing), o: 1, dot: 1, r: S.nextDot, tail: 0 };
  };

  blocks.forEach((block, b) => {
    const current = next?.block === b;
    // Before the first set of an exercise the rest sits above its name.
    const above = current && b > 0 && block.sets[0]?.key === next.key;
    if (current) from = y;
    if (above) open();
    const wide = fit(block.name, S.name, S.nameSpacing);
    places[block.key] = {
      x: 0,
      y: y + (current ? S.nameMiddle : S.foldedMiddle),
      k: current ? wide : Math.min(S.foldedName, wide),
      o: current || block.past ? 1 : S.coming,
      dot: current ? 0 : 1,
      r: S.dot,
      tail: current ? 0 : block.past ? 1 : S.comingMeta,
    };
    const base = y + S.foldedMiddle;
    y += current ? S.nameHeight : S.folded;
    const round = block.sets.find((set) => set.key === next?.key)?.in?.round;
    for (const set of block.sets) {
      if (current && set.in) {
        // A superset: the sets of the round you're on are big, with their letters on the line; another round is one row.
        const { member, of } = set.in;
        const o = set.done ? 1 : S.faded;
        if (set.in.round === round) {
          const mine = set.key === next.key;
          if (mine && !above) open();
          places[set.key] = { ...nextRow(mine ? next.value : set.value), o: mine ? 1 : o, r: S.letterDot, tail: mine ? 0 : o };
          if (mine) places.under = { ...hidden(y + S.underMiddle), o: 1 };
          y += S.next;
        } else {
          const first = block.sets.find((s) => s.in?.round === set.in?.round) === set;
          if (first) y += S.set;
          const wide = S.room / of;
          const k = Math.min(S.roundText, (wide - S.letter - SPACE.sm) / homeTextWidth(set.value, S.value, S.valueSpacing));
          places[set.key] = { x: member * wide, y: y - S.set + S.setMiddle, k, o, dot: first ? 1 : 0, r: S.dot, tail: 0 };
        }
      } else if (!current) {
        places[set.key] = hidden(base);
      } else if (set.key === next.key) {
        if (!above) open();
        places[set.key] = nextRow(next.value);
        places.under = { ...hidden(y + S.underMiddle), o: 1 };
        y += S.next;
      } else {
        const o = set.done ? 1 : S.faded;
        places[set.key] = { x: 0, y: y + S.setMiddle, k: S.small, o, dot: 1, r: S.dot, tail: o };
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
