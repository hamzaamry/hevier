import { describe, expect, it } from 'vitest';
import type { CardExercise, WorkoutCardData } from '@/types/feed';
import type { MuscleGroup } from '@/types/muscles';
import type { RecapMonth, RecapPage } from '@/types/recap';
import type { StatSet } from '@/types/stats';
import { buildRecap } from './recap';

interface W {
  day: string; // 2026-11-03
  minutes?: number;
  // name -> [sets, reps a set, muscle]
  lifts?: Record<string, [number, number, MuscleGroup?]>;
  photo?: string;
  video?: string;
}

const local = (day: string, hour = 18) => {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(y, m - 1, d, hour);
};

function history(list: W[]): { cards: WorkoutCardData[]; sets: StatSet[] } {
  const cards: WorkoutCardData[] = [];
  const sets: StatSet[] = [];
  list.forEach((w, i) => {
    const startTime = local(w.day).toISOString();
    const exercises = Object.entries(w.lifts ?? {}).map(([name, [n, reps]]) => ({
      exerciseId: name,
      name,
      catalogueId: name.toLowerCase(),
      media: null,
      sets: Array.from({ length: n }, () => ({ reps })),
    }));
    const file = w.photo ?? w.video;
    cards.push({
      id: `w${i}`,
      title: 'W',
      startTime,
      durationSeconds: (w.minutes ?? 60) * 60,
      exercises: exercises as unknown as CardExercise[],
      cover: file ? { file, kind: w.photo ? 'photo' : 'video' } : null,
    } as WorkoutCardData);
    for (const [name, [n, reps, primary = 'Chest']] of Object.entries(w.lifts ?? {})) {
      for (let k = 0; k < n; k++) {
        sets.push({ workoutId: `w${i}`, startTime, durationSeconds: 3600, exerciseId: name, name, primary, secondary: [], reps } as unknown as StatSet);
      }
    }
  });
  return { cards: cards.reverse(), sets };
}

const NOV: RecapMonth = { year: 2026, month: 10, finished: false, daysLeft: 5 };
const NOW = local('2026-11-25', 21);

function recap(list: W[], month = NOV, now = NOW): RecapPage[] {
  return buildRecap({ ...history(list), month, now });
}
function page<K extends RecapPage['key']>(pages: RecapPage[], key: K) {
  return pages.find((p) => p.key === key) as Extract<RecapPage, { key: K }> | undefined;
}
const on = (month: string, days: number[], w: Partial<W> = {}): W[] => days.map((d) => ({ day: `${month}-${String(d).padStart(2, '0')}`, ...w }));

const bench = { Bench: [3, 10, 'Chest'] } as W['lifts'];
// Two earlier months, so records exist: 5 and 4 workouts of 30 reps and an hour.
const before = [...on('2026-09', [1, 5, 9, 13, 17], { lifts: bench }), ...on('2026-10', [2, 8, 14, 20], { lifts: bench })];

describe('the pages', () => {
  it('always opens with the month and ends on the goal', () => {
    const pages = recap(on('2026-11', [3, 10, 17]));
    expect(pages.map((p) => p.key)).toEqual(['title', 'goal']);
    expect(page(pages, 'title')!.words).toEqual(['NOVEMBER']);
  });

  it('is named after the body part with the most sets ever', () => {
    const legs = { Squat: [12, 5, 'Quadriceps'] } as W['lifts'];
    const pages = recap([...before, ...on('2026-10', [21], { lifts: { Squat: [4, 5, 'Quadriceps'] } }), ...on('2026-11', [3, 10, 17], { lifts: legs })]);
    expect(page(pages, 'title')!.words).toEqual(['LEG', 'MONTH']);
    expect(page(pages, 'part')).toEqual({ key: 'part', part: 'Legs', sets: 36, last: 4 });
  });

  it('takes the part that grew most when several are records', () => {
    const lifts = { Bench: [10, 10, 'Chest'], Curl: [8, 10, 'Biceps'] } as W['lifts'];
    // Chest 40 after 12, arms 32 after none.
    expect(page(recap([...before, ...on('2026-11', [3, 10, 17, 24], { lifts })]), 'part')).toMatchObject({ part: 'Arms', sets: 32, last: 0 });
  });

  it('leaves warm-ups out of the sets, and calls nothing a record under ten', () => {
    const few = [...before, ...on('2026-11', [3, 10, 17], { lifts: { Squat: [3, 5, 'Quadriceps'] } })];
    expect(page(recap(few), 'part')).toBeUndefined();
    const { cards, sets } = history([...before, ...on('2026-11', [3, 10, 17], { lifts: { Squat: [4, 5, 'Quadriceps'] } })]);
    expect(page(buildRecap({ cards, sets, month: NOV, now: NOW }), 'part')).toMatchObject({ sets: 12 });
    const warm = sets.map((s) => (s.exerciseId === 'Squat' ? { ...s, warmup: true } : s));
    expect(page(buildRecap({ cards, sets: warm, month: NOV, now: NOW }), 'part')).toBeUndefined();
  });

  it('is the busiest month when no body part stands out', () => {
    expect(page(recap([...before, ...on('2026-11', [1, 3, 5, 7, 9, 11])]), 'title')!.words).toEqual(['BUSIEST', 'MONTH']);
    // As many as the best one is not more.
    expect(page(recap([...before, ...on('2026-11', [1, 3, 5, 7, 9])]), 'title')!.words).toEqual(['NOVEMBER']);
  });

  it('needs two earlier months to say "ever"', () => {
    const lifts = { Squat: [12, 5, 'Quadriceps'] } as W['lifts'];
    const pages = recap([...on('2026-10', [2]), ...on('2026-11', [3, 10, 17], { lifts })]);
    expect(page(pages, 'title')!.words).toEqual(['NOVEMBER']);
    expect(page(pages, 'goal')!.measures.every((m) => m.record === null)).toBe(true);
  });

  it('compares with the same month last year, only when this one has more', () => {
    const now = on('2026-11', [3, 10, 17]);
    expect(page(recap([...on('2025-11', [4, 9]), ...now]), 'lastYear')).toEqual({ key: 'lastYear', before: 2, now: 3 });
    expect(page(recap([...on('2025-11', [4, 9, 20]), ...now]), 'lastYear')).toBeUndefined();
    expect(page(recap(now), 'lastYear')).toBeUndefined();
  });

  it('shows the exercises done for the first time, not cardio', () => {
    const lifts = { Bench: [3, 10], Dip: [3, 10], Curl: [3, 10, 'Biceps'], Row: [3, 10, 'Lats'], Football: [1, 0, 'Cardio'] } as W['lifts'];
    const firsts = page(recap([...before, ...on('2026-11', [3, 10, 17], { lifts })]), 'firsts')!;
    expect(firsts.exercises.map((e) => e.name)).toEqual(['Dip', 'Curl', 'Row']);
    expect(firsts.exercises[0].catalogueId).toBe('dip');
    expect(firsts.different).toBe(4);
  });

  it('has no first times under three, or in the first month ever', () => {
    const two = on('2026-11', [3, 10, 17], { lifts: { Dip: [3, 10], Curl: [3, 10] } });
    expect(page(recap([...before, ...two]), 'firsts')).toBeUndefined();
    const all = on('2026-11', [3, 10, 17], { lifts: { A: [3, 10], B: [3, 10], C: [3, 10] } });
    expect(page(recap(all), 'firsts')).toBeUndefined();
  });

  it('shows the newest workout with a photo, never a video', () => {
    const list = [{ day: '2026-11-03', photo: 'old.jpg' }, { day: '2026-11-10', photo: 'new.jpg' }, { day: '2026-11-17', video: 'a.mp4' }];
    expect(page(recap(list), 'photo')).toMatchObject({ file: 'new.jpg' });
    expect(page(recap(list.slice(2)), 'photo')).toBeUndefined();
  });
});

describe('days in a row', () => {
  it('says nothing of ever when the run after it, over the month’s end, is longer', () => {
    const october = { year: 2026, month: 9, finished: true, daysLeft: 0 };
    const list = [...on('2026-08', [1]), ...on('2026-09', [1]), ...on('2026-10', [5, 6, 7, 8, 28, 29, 30, 31]), ...on('2026-11', [1, 2])];
    expect(page(recap(list, october, local('2026-11-02', 21)), 'run')).toEqual({
      key: 'run',
      days: ['2026-10-05', '2026-10-06', '2026-10-07', '2026-10-08'],
      ever: null,
    });
  });

  it('takes the longest run, and says when it ties or beats every other', () => {
    const nov = on('2026-11', [8, 9, 10, 20, 21]);
    expect(page(recap(nov), 'run')).toEqual({ key: 'run', days: ['2026-11-08', '2026-11-09', '2026-11-10'], ever: null });
    expect(page(recap([...before, ...nov]), 'run')!.ever).toBe('beats');
    expect(page(recap([...before, ...on('2026-10', [25, 26, 27]), ...nov]), 'run')!.ever).toBe('ties');
    expect(page(recap([...before, ...on('2026-10', [24, 25, 26, 27]), ...nov]), 'run')!.ever).toBeNull();
  });

  it('counts two workouts of a day once, and needs three days', () => {
    expect(page(recap(on('2026-11', [8, 8, 9])), 'run')).toBeUndefined();
  });

  it('may start in the month before', () => {
    expect(page(recap([...on('2026-10', [30, 31]), ...on('2026-11', [1, 2, 20])]), 'run')!.days).toEqual(['2026-10-30', '2026-10-31', '2026-11-01', '2026-11-02']);
  });

  it('is left to the next month when it was still going at the end of a finished one', () => {
    const done: RecapMonth = { ...NOV, finished: true, daysLeft: 0 };
    const list = [...on('2026-11', [3, 28, 29, 30]), ...on('2026-12', [1, 2])];
    expect(page(recap(list, done, local('2026-12-02', 21)), 'run')).toBeUndefined();
    expect(page(recap(list.slice(0, 4), done, local('2026-12-02', 21)), 'run')!.days).toHaveLength(3);
  });
});

describe('the goal', () => {
  const goal = (list: W[], month = NOV, now = NOW) => page(recap(list, month, now), 'goal')!;
  const nov = (days: number[], lifts = bench) => on('2026-11', days, { lifts });

  it('counts the workouts to the nearest record, and the records it beats', () => {
    // Record: 5 workouts, 150 reps, 300 minutes. Four done, each a third of nothing special.
    const { goal: g, measures } = goal([...before, ...nov([3, 10, 17, 20])]);
    expect(g).toEqual({ kind: 'away', workouts: 2, records: 3 });
    expect(measures).toEqual([
      { key: 'workouts', value: 4, record: 5 },
      { key: 'reps', value: 120, record: 150 },
      { key: 'minutes', value: 240, record: 300 },
    ]);
    expect(goal([...before, ...nov([3, 10, 17, 20, 22])]).goal).toEqual({ kind: 'away', workouts: 1, records: 3 });
  });

  it('is the best month ever once all are beaten', () => {
    expect(goal([...before, ...nov([3, 5, 10, 17, 20, 22])]).goal).toEqual({ kind: 'best' });
  });

  it('only counts down what the days left allow', () => {
    const last: RecapMonth = { ...NOV, daysLeft: 0 };
    const now = local('2026-11-30', 21);
    // One to go and nothing done today: still possible. Done today already: not any more.
    expect(goal([...before, ...nov([3, 10, 17, 20, 22])], last, now).goal).toMatchObject({ kind: 'away', workouts: 1 });
    expect(goal([...before, ...nov([3, 10, 17, 20, 30])], last, now).goal).toMatchObject({ kind: 'count' });
  });

  it('says how many are beaten when the others are too far', () => {
    const long = on('2026-11', [3, 10, 17], { minutes: 150, lifts: { Bench: [1, 1] } });
    const far = [...before, ...on('2026-09', [2, 3, 4, 6, 7, 8, 10], { lifts: bench, minutes: 1 })];
    expect(goal([...far, ...long]).goal).toEqual({ kind: 'records', count: 1 });
  });

  it('falls back on last month, then on the count', () => {
    const big = on('2026-09', [1, 2, 3, 5, 6, 7, 9, 10, 11, 13, 14, 15], { lifts: bench });
    const oct = on('2026-10', [2, 8, 14, 20], { lifts: bench });
    expect(goal([...big, ...oct, ...nov([3, 10, 17])]).goal).toEqual({ kind: 'last', workouts: 2, target: 4 });
    expect(goal([...big, ...oct, ...nov([3, 10, 17, 18, 19])]).goal).toEqual({ kind: 'count', workouts: 5 });
    // The first month ever.
    expect(goal(nov([3, 10, 17])).goal).toEqual({ kind: 'count', workouts: 3 });
  });

  it('has no countdown for a finished month', () => {
    const done: RecapMonth = { ...NOV, finished: true, daysLeft: 0 };
    const now = local('2026-12-02');
    expect(goal([...before, ...nov([3, 10, 17, 20, 22])], done, now).goal).toEqual({ kind: 'count', workouts: 5 });
    expect(goal([...before, ...nov([3, 5, 10, 17, 20, 22])], done, now).goal).toEqual({ kind: 'best' });
  });

  it('leaves out what the user never does', () => {
    const play = (month: string, days: number[]) => on(month, days, { lifts: { Football: [1, 0, 'Cardio'] } });
    const { goal: g, measures } = goal([...play('2026-09', [1, 5, 9]), ...play('2026-10', [2, 8, 14]), ...play('2026-11', [3, 10, 17, 20])]);
    expect(measures.map((m) => m.key)).toEqual(['workouts', 'minutes']);
    expect(g).toEqual({ kind: 'best' });
  });

  it('copes with workouts that were never timed', () => {
    const untimed = (month: string, days: number[]) => on(month, days, { lifts: bench, minutes: 0 });
    const { goal: g, measures } = goal([...untimed('2026-09', [1, 5, 9, 13]), ...untimed('2026-10', [2]), ...untimed('2026-11', [3, 10, 17])]);
    expect(measures.map((m) => m.key)).toEqual(['workouts', 'reps']);
    expect(g).toEqual({ kind: 'away', workouts: 2, records: 2 });
  });
});
