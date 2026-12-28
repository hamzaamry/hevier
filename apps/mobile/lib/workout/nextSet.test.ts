import { describe, expect, it } from 'vitest';

import { nextSet, restWords, setInHand } from './nextSet';
import type { EditorSet } from '@/types/routine';
import type { ActiveExercise, ActiveSet } from '@/types/workout';

const set = (key: string, weight: string, reps: string, extra: Partial<ActiveSet> = {}): ActiveSet => ({
  key,
  setType: 'normal',
  weight,
  reps,
  km: '',
  time: '',
  done: false,
  ...extra,
});
const last = (weightKg: number | null, reps: number | null, extra: Partial<EditorSet> = {}) =>
  ({ setType: 'normal', weightKg, reps, distanceKm: null, durationSeconds: null, ...extra }) as EditorSet;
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
const done = { done: true };
const words = (exercises: ActiveExercise[], perHand = false) => restWords(exercises, undefined, perHand, 'kg');

describe('nextSet', () => {
  // Ticks what it says until nothing is left.
  function order(exercises: ActiveExercise[]) {
    const keys: string[] = [];
    for (let next = nextSet(exercises); next; next = nextSet(exercises)) {
      keys.push(next.set.key);
      next.set.done = true;
    }
    return keys.join(' ');
  }
  const sets = (key: string, n: number) => Array.from({ length: n }, (_, i) => set(`${key}${i + 1}`, '10', '10'));

  it('goes round a superset, then on to the next exercise', () => {
    const pair = { supersetId: 'g' };
    expect(order([lift('a', sets('a', 2), [], pair), lift('b', sets('b', 2), [], pair), lift('c', sets('c', 2))])).toBe('a1 b1 a2 b2 c1 c2');
    expect(order([lift('a', sets('a', 3), [], pair), lift('b', sets('b', 1), [], pair), lift('c', sets('c', 1))])).toBe('a1 b1 a2 a3 c1');
  });

  it('does not go round exercises that are no pair', () => {
    expect(order([lift('a', sets('a', 2), [], { supersetId: 'g' }), lift('b', sets('b', 1))])).toBe('a1 a2 b1');
  });

  it('comes back to a skipped set at the end', () => {
    expect(order([lift('a', [set('a1', '1', '1'), set('a2', '1', '1', done)]), lift('b', sets('b', 1))])).toBe('b1 a1');
  });

  it('follows the last ticked set when a later exercise was done first', () => {
    const exercises = [lift('a', [set('a1', '1', '1', done), set('a2', '1', '1')]), lift('b', [set('b1', '1', '1', done)]), lift('c', sets('c', 1))];
    expect(nextSet(exercises, 'a1')?.set.key).toBe('a2');
    expect(nextSet(exercises, 'b1')?.set.key).toBe('c1');
    expect(nextSet(exercises, 'gone')?.set.key).toBe('c1');
    expect(restWords(exercises, 'a1', false, 'kg')?.line).toBe('Set 2 of 2');
  });

  it('is what the fire waits on, unless another open set is being edited', () => {
    const exercises = [lift('a', [set('a1', '1', '1', done), set('a2', '1', '1')]), lift('b', sets('b', 1))];
    expect(setInHand(exercises, 'b1')).toBe('b1');
    expect(setInHand(exercises, 'a1')).toBe('a2');
    expect(setInHand([], null)).toBeNull();
  });
});

describe('restWords', () => {
  const first = set('1', '55', '12', done);
  const bench = (weight: string, reps: string, previous = [last(55, 12), last(55, 7)], extra: Partial<ActiveSet> = {}) =>
    lift('Bench', [first, set('2', weight, reps, extra)], previous);

  it('says what beats last time, and follows what is typed', () => {
    expect(words([bench('55', '7')])).toEqual({ title: '55 kg x 7', line: 'Set 2. 8 reps beat last time' });
    expect(words([bench('55', '8')])?.line).toBe('Set 2. 1 rep more than last time');
    expect(words([bench('57.5', '8')])?.line).toBe('Set 2. 2.5 kg, 1 rep more than last time');
    expect(words([bench('50', '10')])?.line).toBe('Set 2. Last time 55kg x 7');
    expect(words([bench('', '')])).toEqual({ title: 'Bench', line: 'Set 2. Last time 55kg x 7' });
  });

  it('shows one dumbbell when logged per hand', () => {
    expect(words([bench('55', '7')], true)).toEqual({ title: '27.5 kg each x 7', line: 'Set 2. 8 reps beat last time' });
  });

  it('counts the set when there is nothing to beat, warm-ups apart', () => {
    expect(words([bench('55', '7', [])])?.line).toBe('Set 2 of 2');
    const warm = lift('Bench', [set('w', '20', '10', { ...done, setType: 'warmup' }), set('1', '55', '7')], [last(20, 10, { setType: 'warmup' })]);
    expect(words([warm])?.line).toBe('Set 1 of 1');
    expect(words([bench('20', '10', undefined, { setType: 'warmup' })])?.line).toBe('Warm-up set');
  });

  it('names the lift when it changes, and nothing when all is done', () => {
    expect(words([lift('Bench', [first]), lift('Row', [set('r', '60', '10')], [last(60, 10)])])).toEqual({ title: '60 kg x 10', line: 'Row' });
    expect(words([lift('Bench', [first])])).toBeNull();
  });

  it('bodyweight, timed and distance sets', () => {
    const of = (type: ActiveExercise['type'], next: ActiveSet, previous: EditorSet) =>
      words([lift('X', [set('1', '', '1', done), next], [previous, previous], { type })]);
    expect(of('reps_only', set('2', '', '9'), last(null, 9))).toEqual({ title: '9 reps', line: 'Set 2. 10 reps beat last time' });
    expect(of('duration', set('2', '', '', { time: '00:45' }), last(null, null, { durationSeconds: 45 }))).toEqual({ title: '00:45', line: 'Set 2. Last time 00:45' });
    expect(of('duration', set('2', '', '', { time: '01:00' }), last(null, null, { durationSeconds: 45 }))?.line).toMatch(/15 more than last time$/);
    expect(of('distance_duration', set('2', '', '', { km: '2', time: '15:00' }), last(null, null, { distanceKm: 2, durationSeconds: 900 }))).toEqual({
      title: '2 km - 15:00',
      line: 'Set 2. Last time 2km 15:00',
    });
  });
});
