import { describe, expect, it } from 'vitest';

import { MS_PER_DAY } from '@/constants/time';
import type { CardExercise, CardSet, WorkoutCardData } from '@/types/feed';
import { buildOpener, tagWeight } from './opener';
import { cardsOf, lastBest, shortNames, usualMinutes } from './next';

const NOW = new Date(2026, 11, 28, 18);

const set = (weightKg: number | null, reps: number | null, setType: CardSet['setType'] = 'normal'): CardSet => ({
  setType,
  weightKg,
  reps,
  durationSeconds: null,
  distanceKm: null,
  record: false,
});

const lift = (name: string, sets: CardSet[], more: Partial<CardExercise> = {}): CardExercise => ({
  id: name,
  exerciseId: name,
  name,
  type: 'weight_reps',
  catalogueId: null,
  archived: false,
  notes: null,
  supersetId: null,
  equipment: 'barbell',
  recordKey: '',
  sets,
  ...more,
});

let n = 0;
const workout = (day: Date, exercises: CardExercise[], title = 'Upper', minutes = 60): WorkoutCardData => ({
  id: `w${++n}`,
  title,
  startTime: day.toISOString(),
  durationSeconds: minutes * 60,
  volumeKg: 0,
  records: 0,
  exercises,
  cover: null,
  mediaCount: 0,
  coverFile: null,
});

const daysAgo = (days: number) => new Date(NOW.getTime() - days * MS_PER_DAY);
const inSep = (day: number) => new Date(2026, 8, day, 18);
const kg = (_id: string, weight: number) => String(weight);
// Cards come newest first.
const opener = (cards: WorkoutCardData[], now = NOW) => buildOpener([...cards].reverse(), now, kg);
const text = (cards: WorkoutCardData[], now = NOW) => {
  const o = opener(cards, now);
  return o.before + o.accent + o.after;
};

// Singles, so the weight is the estimated one-rep max.
const BENCH = [100, 100, 105, 110];
const SQUAT = [100, 100, 120, 130];
const DAYS = [inSep(2), inSep(9), daysAgo(20), daysAgo(3)];
const history = (a: CardExercise[], b: CardExercise[] = SQUAT.map((w) => lift('Squat (Barbell)', [set(w, 1)]))) =>
  DAYS.map((day, i) => workout(day, [a[i], b[i]]));
const bench = (more: Partial<CardExercise> = {}, name = 'Bench Press (Barbell)') => BENCH.map((w) => lift(name, [set(w, 1)], more));

describe('the opener', () => {
  it('compares every lift with its start in the named month', () => {
    const o = opener(history(bench()));
    // Bench +10%, squat +30%.
    expect(o.before + o.accent + o.after).toBe('You’re 20% stronger than in September.');
    expect(o).toMatchObject({ kind: 'stronger', accent: '20% stronger', count: 20 });
    expect(o.points.map((p) => p.at)).toEqual(DAYS.map((d) => d.getTime()));
    expect(o.points.map((p) => Math.round(p.value * 1000) / 1000)).toEqual([1, 1, 1.125, 1.2]);
  });

  it('uses estimated one-rep maxes, without the warm-ups', () => {
    const cards = history([100, 100, 100, 100].map((w, i) => lift('Bench', [set(200, 1, 'warmup'), set(w, i < 2 ? 1 : 6)])));
    expect(text(cards)).toBe('You’re 25% stronger than in September.');
  });

  it('starts from the best of the first 3 sessions of the month, not the first one', () => {
    const cards = [
      ...[80, 100, 90, 300].map((w, i) => workout(inSep(1 + i * 3), [lift('A', [set(w, 1)]), lift('B', [set(w, 1)])])),
      workout(daysAgo(9), [lift('A', [set(110, 1)]), lift('B', [set(110, 1)])]),
      workout(daysAgo(6), [lift('A', [set(110, 1)]), lift('B', [set(110, 1)])]),
      workout(daysAgo(2), [lift('A', [set(110, 1)]), lift('B', [set(110, 1)])]),
    ];
    expect(text(cards)).toBe('You’re 10% stronger than in September.');
  });

  it('starts the line at the start it compares with, not under it', () => {
    const weights = [80, 90, 100, 100, 110];
    const days = [inSep(1), inSep(4), inSep(8), daysAgo(9), daysAgo(2)];
    const o = opener(days.map((d, i) => workout(d, [lift('A', [set(weights[i], 1)]), lift('B', [set(weights[i], 1)])])));
    expect(o.count).toBe(10);
    expect(o.points.map((p) => p.value)).toEqual([1, 1, 1, 1, 1.1]);
  });

  it('names the first workout’s month when there are not 3 months yet', () => {
    const days = [new Date(2026, 10, 3), new Date(2026, 10, 10), daysAgo(9), daysAgo(2)];
    const cards = days.map((d, i) => workout(d, [lift('A', [set(BENCH[i], 1)]), lift('B', [set(SQUAT[i], 1)])]));
    expect(text(cards)).toBe('You’re 20% stronger than in November.');
    // Started this month: nothing to compare with.
    const fresh = [1, 5, 9, 12].map((d, i) => workout(new Date(2026, 11, d), [lift('A', [set(BENCH[i], 1)]), lift('B', [set(SQUAT[i], 1)])]));
    expect(text(fresh)).toBe('4 workouts since December.');
    // Last month, but only 3 weeks ago.
    expect(text(cards, new Date(2026, 10, 30))).toMatch(/^4 workouts since November/);
  });

  it('counts the workouts when there is no true gain to show', () => {
    const count = '4 workouts since September.';
    const flat = [100, 100, 100, 100];
    expect(text(history(flat.map((w) => lift('A', [set(w, 1)])), flat.map((w) => lift('B', [set(w, 1)]))))).toBe(count);
    expect(text(DAYS.map((d, i) => workout(d, [bench()[i]])))).toBe(count); // one lift is not "you"
    expect(text(history(BENCH.map((_, i) => lift('Pull Up', [set(null, 5 + i)], { type: 'reps_only' }))))).toBe(count);
    // Not trained for 4 weeks.
    expect(text(history(bench()), new Date(NOW.getTime() + 27 * MS_PER_DAY))).toMatch(/^4 workouts since/);
  });

  it('counts up along the line, and names another year', () => {
    const o = opener([workout(new Date(2025, 7, 3), []), workout(new Date(2025, 9, 1), []), workout(daysAgo(40), [])]);
    expect(o.before + o.accent + o.after).toBe('3 workouts since August 2025.');
    expect(o.points.map((p) => p.value)).toEqual([1, 2, 3]);
    expect(o.olderWorkouts).toEqual([]);
  });

  it('says something else before there is a line', () => {
    expect(opener([])).toMatchObject({ kind: 'first', points: [], count: null });
    expect(text([])).toBe('Draw your first line.');
    expect(text([workout(daysAgo(1), [])])).toBe('First one done. Draw the next.');
  });

  it('leaves out lifts where the weight is only help or an extra', () => {
    const count = '4 workouts since September.';
    expect(text(history(bench({ equipment: 'leverage machine' }, 'Assisted Pull Up')))).toBe(count);
    expect(text(history(bench({ equipment: 'body weight' }, 'Decline Crunch (Weighted)')))).toBe(count);
    expect(text(history(bench({ equipment: 'weighted' }, 'Hyperextension')))).toBe(count);
    expect(text(history(bench({ equipment: null }, 'Pull Up (Weighted)')))).toBe(count);
    expect(text(history(bench({ equipment: 'weighted' }, 'Triceps Dip')))).toBe(count);
    expect(text(history(bench({ equipment: 'weight plate' }, 'Plate Hyperextension')))).toBe(count);
    expect(text(history(bench({ equipment: 'leverage machine' }, 'Crunch (Machine)')))).toBe('You’re 20% stronger than in September.');
    expect(text(history(bench({ equipment: 'cable' }, 'Lat Pulldown (Cable)')))).toBe('You’re 20% stronger than in September.');
  });

  it('keeps a machine apart per gym', () => {
    const gyms = ['old', 'old', 'new', 'new'];
    const press = BENCH.map((w, i) => lift('Leg Press', [set(w, 1)], { equipment: 'sled machine', recordKey: gyms[i] }));
    expect(text(history(press))).toBe('4 workouts since September.');
  });

  it('tags the lifts that gained the most weight, where they first reached it', () => {
    const third = [50, 50, 60, 60].map((w) => lift('Row (Cable)', [set(w, 1)]));
    const cards = history(bench()).map((w, i) => ({ ...w, exercises: [...w.exercises, third[i]] }));
    expect(opener(cards).tags.map((t) => [t.label, t.at])).toEqual([
      ['Squat 130', DAYS[3].getTime()],
      ['Row 60', DAYS[2].getTime()],
    ]);
  });

  it('has no tag for more reps only, or for a long name', () => {
    const reps = [1, 1, 3, 6].map((r) => lift('Curl', [set(20, r)]));
    const long = SQUAT.map((w) => lift('Seated Cable Row Wide (Cable)', [set(w, 1)]));
    expect(opener(history(reps, long))).toMatchObject({ kind: 'stronger', tags: [] });
  });

  it('has no tag for a weight already lifted in the sessions it starts from', () => {
    const days = [inSep(1), inSep(4), inSep(8), daysAgo(9), daysAgo(2)];
    const o = opener(days.map((d, i) => workout(d, [lift('A', [set([60, 60, 70, 70, 70][i], i === 4 ? 8 : 1)]), lift('B', [set([60, 60, 70, 70, 80][i], 1)])])));
    expect(o.tags.map((t) => t.label)).toEqual(['B 80']);
  });

  it('tags a machine used at two gyms once', () => {
    const days = [inSep(1), inSep(4), daysAgo(9), daysAgo(2)];
    const at = (gym: string, w: number) => lift('Leg Press', [set(w, 1)], { equipment: 'sled machine', recordKey: gym });
    const cards = days.flatMap((d, i) => [workout(d, [at('one', SQUAT[i])]), workout(new Date(d.getTime() + 1000), [at('two', BENCH[i])])]);
    expect(opener(cards).tags.map((t) => t.label)).toEqual(['Leg Press 130']);
  });

  it('never shows two tags with the same name', () => {
    const at = (name: string, weights: number[]) => weights.map((w) => lift(name, [set(w, 1)]));
    const [bar, dumbbell] = [at('Curl (Barbell)', SQUAT), at('Curl (Dumbbell)', BENCH)];
    const cards = history(bar).map((w, i) => ({ ...w, exercises: [bar[i], dumbbell[i]] }));
    expect(opener(cards).tags.map((t) => t.label)).toEqual(['Curl 130']);
  });

  it('hides what converting kg leaves, not a real half pound', () => {
    expect(tagWeight(110.23, 'lb')).toBe('110');
    expect(tagWeight(182.5, 'lb')).toBe('182.5');
    expect(tagWeight(62.25, 'kg')).toBe('62.25');
  });

  it('keeps the workouts from before the line', () => {
    const o = opener([workout(new Date(2026, 5, 1), []), ...history(bench())]);
    expect(o.olderWorkouts).toEqual([new Date(2026, 5, 1).getTime()]);
    expect(o.points).toHaveLength(4);
  });
});

describe('the next workout', () => {
  it('drops what is in brackets, unless two names would read the same', () => {
    expect(shortNames(['Upper 2 (back + chest)', 'Legs', '(rest)'])).toEqual(['Upper 2', 'Legs', '(rest)']);
    expect(shortNames(['Push (A)', 'Push (B)', 'Legs (A)'])).toEqual(['Push (A)', 'Push (B)', 'Legs']);
    expect(shortNames(['Curl (Barbell)', 'Row (Cable)', 'Curl (Barbell)'])).toEqual(['Curl', 'Row', 'Curl']);
  });

  it('takes the median of its last 3 times, to 5 minutes', () => {
    const times = [20, 62, 90, 66].map((m, i) => workout(daysAgo(20 - i), [], 'Upper B', m));
    const cards = [...times, workout(daysAgo(2), [], 'Lower', 30), workout(daysAgo(1), [], 'Upper B', 0)].reverse();
    const usual = (id: string, name: string) => usualMinutes(cardsOf(cards, { id, name }));
    expect(usual('b', 'Upper B')).toBe(65);
    expect(usual('p', 'Pull')).toBeNull();
    // Another routine with that name: only its own workouts, and those of no known routine.
    cards[2].routineId = 'b';
    expect(usual('b', 'Upper B')).toBe(65);
    expect(usual('b2', 'Upper B')).toBe(60);
  });

  it('shows the best set of the last time, without warm-ups', () => {
    const cards = [
      workout(daysAgo(9), [lift('Bench', [set(100, 5)])]),
      workout(daysAgo(3), [lift('Bench', [set(120, 1, 'warmup'), set(75, 6), set(75, 8), set(70, 12)])]),
      workout(daysAgo(1), [lift('Bench', [])]),
    ].reverse();
    expect(lastBest(cards, 'Bench')).toMatchObject({ weightKg: 75, reps: 8 });
    expect(lastBest(cards, 'Squat')).toBeNull();
  });

  it('takes the fastest of two equal distances, and the longest without one', () => {
    const run = (distanceKm: number | null, durationSeconds: number | null): CardSet => ({ ...set(null, null), distanceKm, durationSeconds });
    const best = (...sets: CardSet[]) => lastBest([workout(daysAgo(1), [lift('Run', sets)])], 'Run');
    expect(best(run(5, 1500), run(5, 1800))).toMatchObject({ durationSeconds: 1500 });
    expect(best(run(5, null), run(5, 1800))).toMatchObject({ durationSeconds: 1800 });
    expect(best(run(5, 1500), run(6, 2400))).toMatchObject({ distanceKm: 6 });
    expect(best(run(null, 60), run(null, 90))).toMatchObject({ durationSeconds: 90 });
  });
});
