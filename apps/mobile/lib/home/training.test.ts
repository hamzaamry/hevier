import { describe, expect, it } from 'vitest';

import { TRAINING_SIZES as S } from '@/constants/sizes';
import type { EditorSet } from '@/types/routine';
import type { ActiveExercise, ActiveSet, ActiveWorkout } from '@/types/workout';
import { ADD, leftLine, scoreLine, trainingOf, trainingPlaces } from './training';

const set = (key: string, weight: string, reps: string, done = false, extra: Partial<ActiveSet> = {}): ActiveSet => ({
  key,
  setType: 'normal',
  weight,
  reps,
  km: '',
  time: '',
  done,
  ...extra,
});
const last = (weightKg: number | null, reps: number) =>
  ({ setType: 'normal', weightKg, reps, distanceKm: null, durationSeconds: null }) as EditorSet;
const lift = (name: string, sets: ActiveSet[], previous: EditorSet[] = [], extra: Partial<ActiveExercise> = {}): ActiveExercise => ({
  key: name,
  exerciseId: name,
  catalogueId: null,
  name,
  type: 'weight_reps',
  notes: '',
  restSeconds: null,
  supersetId: null,
  previous,
  sets,
  ...extra,
});
const workout = (exercises: ActiveExercise[], extra: Partial<ActiveWorkout> = {}): ActiveWorkout => ({
  title: 'Upper 1',
  routineId: 'r',
  startTime: '2026-12-29T17:00:00.000Z',
  exercises,
  restEndsAt: null,
  restTotal: null,
  ...extra,
});
const of = (exercises: ActiveExercise[], extra: Partial<ActiveWorkout> = {}) => trainingOf(workout(exercises, extra), () => ({ perHand: false, unit: 'kg' }));

describe('trainingOf', () => {
  it('counts the sets, what beat last time and the records', () => {
    const bests = { weightKg: 50, e1rm: 60, setVolumeKg: 500, reps: null, distanceKm: null, durationSeconds: null } as unknown as ActiveExercise['bests'];
    const t = of([
      lift('Bench', [set('a', '55', '10', true), set('b', '50', '8', true)], [last(50, 10), last(50, 8)], { bests }),
      lift('Row', [set('c', '40', '10')], [last(40, 9)]),
    ]);
    expect(t).toMatchObject({ title: 'Upper 1', count: '2 of 3 sets', better: 1, records: 1, done: 2, last: 'b' });
    expect(t.blocks[0]).toMatchObject({ meta: '10, 8', past: true, record: true });
    expect(t.blocks[0].sets[0]).toMatchObject({ value: '55 × 10', gain: '+5 kg' });
    expect(t.next).toMatchObject({ key: 'c', block: 1, value: '40 × 9', under: 'Last time. Beat it.' });
    expect(scoreLine(t, null)).toBe('1 beat last time, 1 record.');
  });

  it('never asks for a lighter set than the one just done', () => {
    const { next } = of([lift('Row', [set('a', '52.5', '8', true), set('b', '52.5', '7')], [last(50, 7), last(40, 10)])]);
    expect(next).toMatchObject({ value: '52.5 × 8', under: 'You just did this. Last time: 40 × 10.' });
  });

  it('nor does the plan, without a last time', () => {
    const { next } = of([lift('Row', [set('a', '50', '10', true), set('b', '40', '10')])]);
    expect(next).toMatchObject({ value: '50 × 10', under: 'You just did this.' });
  });

  it('names a set the same way before and when it is next, and copes with what was not typed', () => {
    const warm = set('w', '20', '5', false, { setType: 'warmup' });
    const row = (w: ActiveSet) => of([lift('Row', [w, set('a', '', ''), set('b', '40', '')])]);
    expect(row(warm).blocks[0].sets.map((s) => s.value)).toEqual(['20 × 5', 'Set 1', '40 kg']);
    expect(row({ ...warm, done: true }).next?.value).toBe('Set 1');
    const timed = lift('Warm Up', [set('t', '', '', true)], [], { type: 'duration' });
    expect(of([timed]).blocks[0]).toMatchObject({ meta: '1 set', sets: [{ value: 'Done' }] });
  });

  it('after a warm-up it is still last time that counts', () => {
    const warm = set('w', '60', '5', true, { setType: 'warmup' });
    expect(of([lift('Row', [warm, set('a', '', '')], [last(20, 10), last(40, 10)])]).next?.value).toBe('40 × 10');
  });

  it('without a last time shows the plan, else only the set', () => {
    expect(of([lift('Row', [set('a', '40', '10'), set('b', '', '')])]).next).toMatchObject({ value: '40 × 10', under: 'Set 1 of 2. Nothing to beat yet.' });
    expect(of([lift('Row', [set('a', '', '')])]).next).toMatchObject({ value: 'Set 1', under: 'Nothing to beat yet.' });
  });

  it('a superset is one block, in the order it is done', () => {
    const pair = { supersetId: 's' };
    const t = of(
      [
        lift('Curl (Cable)', [set('a1', '20', '8', true), set('a2', '20', '8')], [last(20, 8), last(20, 7)], pair),
        lift('Dip', [set('b1', '', '10', true), set('b2', '', '9')], [], pair),
      ],
      { lastTicked: 'b1' }
    );
    expect(t.blocks).toHaveLength(1);
    expect(t.blocks[0]).toMatchObject({ name: 'Round 2 of 2', meta: 'Curl, Dip' });
    expect(t.blocks[0].sets.map((s) => s.key)).toEqual(['a1', 'b1', 'a2', 'b2']);
    expect(t.blocks[0].sets.map((s) => `${s.in?.letter}${s.in?.round} ${s.in?.done}`)).toEqual(['A0 true', 'B0 true', 'A1 false', 'B1 false']);
    expect(t.next).toMatchObject({ key: 'a2', value: '20 × 7', under: 'Curl, last time.' });
  });

  it('all done, with a routine and without', () => {
    const all = [lift('Row', [set('a', '40', '10', true)], [last(40, 9)])];
    expect(of(all)).toMatchObject({ title: 'The set is done.', count: '', next: null });
    expect(scoreLine(of(all), 58)).toBe('1 beat last time. 58 min.');
    expect(of(all, { routineId: null }).next).toMatchObject({ key: ADD, block: 0 });
    expect(of([], { routineId: null }).next).toMatchObject({ key: ADD, block: -1, value: 'Add an exercise' });
  });

  it('says how long it was left', () => {
    const now = new Date(2026, 11, 29, 20, 0);
    expect(leftLine(workout([], { lastTickedAt: now.getTime() - 3 * 3_600_000 }), now)).toBe('Last set 3 hours ago.');
    expect(leftLine(workout([], { startTime: new Date(2026, 11, 28, 9, 0).toISOString() }), now)).toBe('Started yesterday.');
  });
});

describe('trainingPlaces', () => {
  const sets = (name: string, done: number) => [0, 1, 2].map((i) => set(`${name}${i}`, '40', '10', i < done));
  const at = (first: number, second: number) => of([lift('A', sets('a', first)), lift('B', sets('b', second))]);

  it('only opens the current exercise, and keeps its order down the line', () => {
    const { places } = trainingPlaces(at(1, 0), 0);
    expect(places.a0.y).toBeLessThan(places.a1.y);
    expect(places.a1.y).toBeLessThan(places.a2.y);
    expect(places.a2.y).toBeLessThan(places['exercise-B'].y);
    expect(places.b0).toMatchObject({ o: 0, y: places['exercise-B'].y });
    expect(places.a1).toMatchObject({ k: 1, r: S.nextDot });
  });

  it('the rest opens a gap before the next set, above the name of a new exercise', () => {
    const [shut, open] = [trainingPlaces(at(1, 0), 0), trainingPlaces(at(1, 0), S.rest)];
    expect(open.places.a0.y).toBe(shut.places.a0.y);
    expect(open.places.a1.y).toBe(shut.places.a1.y + S.rest);
    expect(open.height).toBe(shut.height + S.rest);
    const { places } = trainingPlaces(at(3, 0), S.rest);
    expect(places.rest.y).toBeLessThan(places['exercise-B'].y);
  });

  it('a superset: the round you are on is big, any other is one row', () => {
    const pair = { supersetId: 's' };
    const t = of([lift('A', sets('a', 1), [], pair), lift('B', sets('b', 1).slice(0, 2), [], pair), lift('C', sets('c', 0))], { lastTicked: 'b0' });
    const { places } = trainingPlaces(t, 0);
    expect(places.a0.y).toBe(places.b0.y);
    expect(places.b0.x).toBeGreaterThan(places.a0.x);
    expect([places.a0.dot, places.b0.dot]).toEqual([1, 0]);
    expect(places.b1.y).toBe(places.a1.y + S.next);
    expect([places.a1.r, places.b1.r]).toEqual([S.letterDot, S.letterDot]);
    expect(places.a2.y).toBeGreaterThan(places.b1.y);
    expect(places['exercise-C'].y).toBeGreaterThan(places.a2.y);
    expect(trainingPlaces(t, S.rest).places.a0.y).toBe(places.a0.y);
    expect(trainingPlaces(t, S.rest).places.a1.y).toBe(places.a1.y + S.rest);
  });

  it('the page stays where it is when the rest is over', () => {
    expect(trainingPlaces(at(3, 0), S.rest).scrollTo).toBe(trainingPlaces(at(3, 0), 0).scrollTo);
  });

  it('a long name or set is made to fit', () => {
    const t = of([lift('A very long exercise name that goes on', [set('a', '', '')], [last(102.5, 1200)])]);
    const { places } = trainingPlaces(t, 0);
    expect(places['exercise-A very long exercise name that goes on'].k).toBeLessThan(0.7);
    expect(places.a.k).toBeLessThan(1);
  });

  it('Finish folds all of it into the top of the line', () => {
    const { places, scrollTo } = trainingPlaces(at(3, 1), 0, true);
    expect(scrollTo).toBe(0);
    expect(new Set(Object.values(places).map((p) => p.y))).toEqual(new Set([S.foldedMiddle]));
  });
});
