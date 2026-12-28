import { describe, expect, it } from 'vitest';
import { heaviest, liftChanges, monthDays, recordsIn } from './month';
import type { CardExercise, CardSet, WorkoutCardData } from '@/types/feed';
import type { StatSet } from '@/types/stats';

const s = (weightKg: number | null, reps: number | null, extra: Partial<CardSet> = {}): CardSet => ({
  setType: 'normal', weightKg, reps, durationSeconds: null, distanceKm: null, record: false, ...extra,
});
const ex = (name: string, sets: CardSet[], extra: Partial<CardExercise> = {}): CardExercise => ({
  id: name, exerciseId: name, name, type: 'weight_reps', catalogueId: null, archived: false, notes: null, supersetId: null, equipment: null, recordKey: '', sets, ...extra,
});
const card = (date: Date, exercises: CardExercise[], extra: Partial<WorkoutCardData> = {}): WorkoutCardData => ({
  id: date.toISOString(), title: 'Upper', startTime: date.toISOString(), durationSeconds: 3600, volumeKg: 1000, records: 0, exercises, cover: null, mediaCount: 0, coverFile: null, ...extra,
});
const oct = (d: number) => new Date(2026, 9, d, 18);
const nov = (d: number) => new Date(2026, 10, d, 18);
// Newest first, as getWorkoutCards gives them.
const cards = (...list: WorkoutCardData[]) => [...list].sort((a, b) => b.startTime.localeCompare(a.startTime));

describe('lifts against the month before', () => {
  it('compare the best sets by estimated one-rep max, most up first', () => {
    const list = liftChanges(
      cards(
        card(oct(3), [ex('Row', [s(107, 10), s(100, 10)]), ex('Pull Up', [s(null, 12)], { type: 'reps_only' }), ex('Bench', [s(70, 8)])]),
        card(nov(4), [ex('Row', [s(120, 8), s(200, 5, { setType: 'warmup' })]), ex('Pull Up', [s(null, 13)], { type: 'reps_only' }), ex('Bench', [s(70, 8)])]),
        card(nov(5), [ex('Curl', [s(30, 10)])])
      ),
      2026,
      10
    );
    expect(list.map((l) => [l.name, l.percent])).toEqual([['Pull Up', 8], ['Row', 7], ['Bench', 0]]);
    expect(list[1]).toMatchObject({ before: { kg: 107, reps: 10 }, now: { kg: 120, reps: 8 }, gym: null });
    expect(list[0].now).toEqual({ kg: null, reps: 13 });
  });

  it('read December in January', () => {
    const list = liftChanges(
      cards(card(new Date(2026, 11, 30, 18), [ex('Row', [s(100, 10)])]), card(new Date(2027, 0, 2, 18), [ex('Row', [s(110, 10)])])),
      2027,
      0
    );
    expect(list.map((l) => l.percent)).toEqual([10]);
  });

  it('keep a machine apart per gym', () => {
    const at = (gym: string, kg: number) => ex('Leg Press', [s(kg, 10)], { recordKey: gym });
    const list = liftChanges(cards(card(oct(1), [at('a', 200)]), card(oct(2), [at('b', 100)]), card(nov(1), [at('a', 210)]), card(nov(2), [at('b', 90)])), 2026, 10);
    expect(list.map((l) => [l.gym, l.percent])).toEqual([['a', 5], ['b', -10]]);
    expect(liftChanges(cards(card(oct(1), [at('a', 200)]), card(nov(1), [at('b', 100)])), 2026, 10)).toEqual([]);
    // Another gym long ago: no doubt which one is meant.
    const moved = liftChanges(cards(card(new Date(2026, 2, 1), [at('old', 200)]), card(oct(1), [at('a', 200)]), card(nov(1), [at('a', 210)])), 2026, 10);
    expect(moved.map((l) => l.gym)).toEqual([null]);
  });

  it('never compare a weight with bare reps, nor cardio', () => {
    expect(liftChanges(cards(card(oct(1), [ex('Dip', [s(null, 10)])]), card(nov(1), [ex('Dip', [s(10, 8)])])), 2026, 10)).toEqual([]);
    const football = ex('Football', [s(null, null, { durationSeconds: 3600 })], { type: 'duration' });
    expect(liftChanges(cards(card(oct(1), [football]), card(nov(1), [football])), 2026, 10)).toEqual([]);
  });
});

describe('records of a month', () => {
  const pr = (value: number, previous: number | null, kind: 'weight' | 'oneRm' = 'weight') => ({ exerciseId: 'Row', name: 'Row', kind, value, previous });
  const list = cards(
    card(oct(20), [ex('Row', [s(107, 10)])], { records: 2, prs: [pr(107, 100)] }),
    card(nov(6), [ex('Row', [s(110, 8)])], { records: 2, prs: [pr(110, 107), pr(140, 139, 'oneRm')] }),
    card(nov(24), [ex('Row', [s(120, 8)])], { records: 1, prs: [pr(120, 110)] })
  );

  it('give each lift one row, from before the month to its last record', () => {
    expect(heaviest(list, 2026, 10)).toMatchObject([{ name: 'Row', from: 107, to: 120 }]);
    expect(heaviest(list, 2026, 8)).toEqual([]);
  });

  it('are counted up to a day', () => {
    expect(recordsIn(list, 2026, 10)).toBe(3);
    expect(recordsIn(list, 2026, 10, 6)).toBe(2);
    expect(recordsIn(list, 2026, 9, 6)).toBe(0);
  });

  it('time a day of cardio by its cardio, any other day by its workout', () => {
    const timed = (id: string, d: number) => card(nov(d), [], { id, volumeKg: 0 });
    const log = (workoutId: string, name: string, primary: StatSet['primary'], seconds: number | null) => ({ workoutId, name, primary, seconds, durationSeconds: 3600, startTime: nov(1).toISOString() }) as StatSet;
    const days = monthDays(
      cards(timed('game', 1), timed('blank', 2), timed('planks', 3), timed('both', 4)),
      [
        log('game', 'Warm Up', 'Full Body', 600), log('game', 'Football', 'Cardio', 3000),
        log('blank', 'Warm Up', 'Full Body', 600), log('blank', 'Football', 'Cardio', null),
        log('planks', 'Plank', 'Abdominals', 120),
        log('both', 'Running', 'Cardio', 600), log('both', 'Pull Up', 'Lats', null),
      ],
      2026,
      10
    );
    expect([1, 2, 3, 4].map((d) => days.get(d)!.seconds)).toEqual([3000, 3600, 3600, 3600]);
  });

  it('show on their days', () => {
    const days = monthDays(
      cards(...list, card(nov(6), [ex('Curl', [s(30, 10)])], { id: 'b', title: 'Arms', startTime: new Date(2026, 10, 6, 20).toISOString() }), card(nov(25), [ex('Football', [s(null, null, { durationSeconds: 4860 })], { type: 'duration' })], { id: 'f', title: 'Football', volumeKg: 0 })),
      [{ workoutId: 'f', name: 'Football', primary: 'Cardio', seconds: 4860, durationSeconds: 3600, startTime: nov(25).toISOString() } as StatSet],
      2026,
      10
    );
    expect(days.get(6)).toEqual({ titles: ['Upper', 'Arms'], records: 2, volumeKg: 2000, seconds: 7200 });
    expect(days.get(25)).toEqual({ titles: ['Football'], records: 0, volumeKg: 0, seconds: 4860 });
    expect(days.has(20)).toBe(false);
  });
});
