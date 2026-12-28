import { describe, expect, it } from 'vitest';

import { COVER_LOOKS, SURPRISE_REST_DAYS } from '@/constants/afterWorkout';
import { MS_PER_DAY } from '@/constants/time';
import type { PosterInput, PostersSeen, SurpriseKey } from '@/types/afterWorkout';
import type { WorkoutCardData } from '@/types/feed';
import type { MuscleGroup } from '@/types/muscles';
import type { StatSet } from '@/types/stats';
import { bestGrowth, buildPosters, leadOver, liftRecords, markSeen, sessionKind, strongestDay } from './posters';

const NOW = new Date(2026, 11, 27, 18).getTime();
const at = (year: number, month: number, day: number, hour = 18) => new Date(year, month - 1, day, hour).toISOString();

// A workout of one lift per [name, kg], 10 reps each.
function workout(id: string, startTime: string, lifts: [string, number][], more: Partial<WorkoutCardData> = {}): WorkoutCardData {
  return {
    id,
    title: id,
    startTime,
    durationSeconds: 3600,
    volumeKg: lifts.reduce((kg, [, w]) => kg + w * 10, 0),
    records: 0,
    exercises: lifts.map(([name, weightKg]) => ({
      id: `${id}-${name}`,
      exerciseId: name,
      name,
      type: 'weight_reps',
      catalogueId: null,
      archived: false,
      notes: null,
      supersetId: null,
      equipment: null,
      recordKey: '',
      sets: [{ setType: 'normal', weightKg, reps: 10, durationSeconds: null, distanceKm: null, record: false }],
    })),
    cover: null,
    mediaCount: 0,
    coverFile: null,
    ...more,
  };
}

const set = (workoutId: string, primary: MuscleGroup, weightKg = 0, reps = 10) =>
  ({ workoutId, primary, secondary: [], weightKg, reps }) as unknown as StatSet;
const setsOf = (w: WorkoutCardData, primary: MuscleGroup = 'Chest') =>
  w.exercises.map((e) => set(w.id, primary, e.sets[0].weightKg!));

function posters(cards: WorkoutCardData[], more: Partial<PosterInput> = {}) {
  return buildPosters(cards[0].id, {
    cards,
    sets: cards.flatMap((c) => setsOf(c)),
    streak: 3,
    seen: {},
    now: NOW,
    random: () => 0.5,
    ...more,
  });
}
const keys = (list: { key: string }[]) => list.map((p) => p.key);
const pr = (exerciseId: string, value = 80, previous: number | null = 75) => ({ exerciseId, name: exerciseId, kind: 'weight' as const, value, previous });

const three = [
  workout('c', at(2026, 12, 20), [['Bench', 70]]),
  workout('b', at(2026, 12, 13), [['Bench', 75]]),
  workout('a', at(2026, 12, 6), [['Bench', 60]]),
];

describe('the kind of session', () => {
  it('goes by the muscles, abs aside', () => {
    expect(sessionKind([set('w', 'Chest'), set('w', 'Lats'), set('w', 'Abdominals')])).toBe('upper');
    expect(sessionKind([set('w', 'Quadriceps'), set('w', 'Abdominals'), set('w', 'Abdominals')])).toBe('lower');
    expect(sessionKind([set('w', 'Quadriceps'), set('w', 'Chest')])).toBe('full');
    expect(sessionKind([set('w', 'Cardio')])).toBe('other');
    expect(sessionKind([])).toBe('other');
  });
});

describe('a great session', () => {
  it('the most volume of its kind: the smash and the flames', () => {
    const list = posters([workout('today', at(2026, 12, 27), [['Bench', 80]]), ...three]);
    expect(list[0]).toEqual({ key: 'smash', oldKg: 750, newKg: 800 });
    expect(list[1]).toEqual({ key: 'flames', kind: 'upper', best: true });
    expect(list.at(-1)).toEqual({ key: 'end', number: 4, streak: 3 });
  });

  it('needs three earlier ones, and only counts its own kind', () => {
    const today = workout('today', at(2026, 12, 27), [['Bench', 80]]);
    expect(keys(posters([today, ...three.slice(0, 2)]))).not.toContain('smash');
    const legs = workout('legs', at(2026, 12, 21), [['Squat', 200]]);
    const cards = [today, legs, ...three];
    const sets = cards.flatMap((c) => setsOf(c, c === legs ? 'Quadriceps' : 'Chest'));
    expect(posters(cards, { sets })[0]).toMatchObject({ key: 'smash', oldKg: 750 });
  });

  it('the same total as the best is not a new best', () => {
    expect(keys(posters([workout('today', at(2026, 12, 27), [['Bench', 75]]), ...three]))).not.toContain('smash');
  });

  it('a rounding difference is not a new best, nor a lead', () => {
    expect(keys(posters([workout('today', at(2026, 12, 27), [['Bench', 1]], { volumeKg: 750.0000001 }), ...three]))).not.toContain('smash');
    expect(leadOver([set('t', 'Chest', 100.00000001)], [set('l', 'Chest', 100)])).toBeNull();
  });

  it('records on two lifts are great without a best total', () => {
    const today = (prs: WorkoutCardData['prs']) => [workout('today', at(2026, 12, 27), [['Bench', 50]], { prs }), ...three];
    expect(posters(today([pr('Bench'), pr('Row')]))[0]).toEqual({ key: 'flames', kind: 'upper', best: false });
    // Two kinds of record on one lift are one lift.
    expect(posters(today([pr('Bench'), { ...pr('Bench'), kind: 'oneRm' }]))[0].key).toBe('cover');
  });

  it('a workout saved with an older date is no best ever when a later one beats it', () => {
    const cards = [workout('later', at(2026, 12, 27), [['Bench', 200]]), workout('today', at(2026, 12, 24), [['Bench', 80]]), ...three];
    const list = buildPosters('today', { cards, sets: cards.flatMap((c) => setsOf(c)), streak: 0, seen: {}, now: NOW, random: () => 0.5 });
    expect(keys(list)).not.toContain('smash');
    expect(list.at(-1)).toMatchObject({ number: 4 });
  });

  it('no such workout, no posters', () => {
    expect(buildPosters('gone', { cards: three, sets: [], streak: 0, seen: {}, now: NOW, random: () => 0 })).toEqual([]);
  });
});

describe('records', () => {
  it('one per lift, the weight first, the biggest gain on top', () => {
    const w = workout('w', at(2026, 12, 27), [], {
      prs: [{ ...pr('Bench'), kind: 'oneRm', value: 100, previous: 50 }, pr('Bench', 82, 80), pr('Row', 80, 60), { ...pr('Dip'), previous: null }],
    });
    expect(liftRecords(w)).toEqual([
      { exerciseId: 'Row', name: 'Row', kind: 'weight', value: 80, gain: 20 },
      { exerciseId: 'Bench', name: 'Bench', kind: 'weight', value: 82, gain: 2 },
      { exerciseId: 'Dip', name: 'Dip', kind: 'weight', value: 80, gain: null },
    ]);
  });
});

describe('an exercise done twice in a workout', () => {
  it('shows its best, over the best before the workout', () => {
    const w = workout('w', at(2026, 12, 27), [], { prs: [pr('Bench', 100, 95), pr('Bench', 105, 100)] });
    expect(liftRecords(w)).toEqual([{ exerciseId: 'Bench', name: 'Bench', kind: 'weight', value: 105, gain: 10 }]);
  });
});

describe('surprises', () => {
  const lifts = (kg: number): [string, number][] => [['Bench', kg], ['Row', kg], ['Curl', kg]];

  it('growth: the month most lifts grew since, with a step on the way', () => {
    const today = workout('t', at(2026, 12, 27), lifts(80));
    const earlier = [workout('oct', at(2026, 10, 5), [['Bench', 70]]), workout('aug', at(2026, 8, 5), lifts(60))];
    const g = bestGrowth(today, earlier)!;
    expect(g.month).toBe('August');
    expect(g.lifts).toHaveLength(3);
    expect(g.lifts.find((l) => l.name === 'Bench')).toMatchObject({ fromKg: 60, toKg: 80, middleKg: 70 });
    expect(g.lifts.find((l) => l.name === 'Row')).toMatchObject({ middleKg: null });
  });

  it('growth looks across the new year, and not at last month', () => {
    const today = workout('t', at(2027, 1, 10), lifts(80));
    expect(bestGrowth(today, [workout('nov', at(2026, 11, 5), lifts(60))])?.month).toBe('November');
    expect(bestGrowth(today, [workout('dec', at(2026, 12, 5), lifts(60))])).toBeNull();
  });

  it('a machine at another gym is not growth', () => {
    const old = workout('aug', at(2026, 8, 5), [['Press', 60]]);
    old.exercises[0].recordKey = 'other gym';
    expect(bestGrowth(workout('t', at(2026, 12, 27), [['Press', 80]]), [old])).toBeNull();
  });

  it('the lead: the set today went past last time', () => {
    const last = [set('l', 'Chest', 50), set('l', 'Chest', 50)];
    expect(leadOver([set('t', 'Chest', 60), set('t', 'Chest', 60), set('t', 'Chest', 10)], last)).toMatchObject({
      set: 2,
      sets: 3,
      today: [600, 600, 1200, 1200, 1300, 1300],
      last: [500, 500, 500, 1000, 1000, 1000],
    });
    expect(leadOver([set('t', 'Chest', 100)], last)).toBeNull();
    expect(leadOver([set('t', 'Chest', 100)], [])).toBeNull();
  });

  it('the strongest day needs two days to compare', () => {
    const saturdays = [5, 12, 19].map((d) => workout(`s${d}`, at(2026, 12, d), [['Bench', 90]]));
    const mondays = [7, 14, 21].map((d) => workout(`m${d}`, at(2026, 12, d), [['Bench', 50]]));
    expect(strongestDay(saturdays)).toBeNull();
    expect(strongestDay([...saturdays, ...mondays])).toEqual({ key: 'strongestDay', weekday: 6, averageKg: 900 });
  });

  it('in the dark only early or late', () => {
    const surprise = (hour: number) => {
      const seen = Object.fromEntries(Object.keys(SURPRISE_REST_DAYS).filter((k) => k !== 'dark').map((k) => [k, NOW]));
      return keys(posters([workout('t', at(2026, 12, 27, hour), [['Bench', 50]]), ...three], { seen }));
    };
    expect(surprise(6)).toContain('dark');
    expect(surprise(22)).toContain('dark');
    expect(surprise(7)).not.toContain('dark');
  });

  it('the tally: not for a few reps, nor for a typo of thousands', () => {
    const run = (reps: number) => {
      const w = workout('t', at(2026, 12, 27), [['Bench', 1]]);
      w.exercises[0].sets[0].reps = reps;
      return keys(posters([w, ...three], { sets: [] }));
    };
    expect(run(198)).toContain('tally');
    expect(run(59)).not.toContain('tally');
    expect(run(4580)).not.toContain('tally');
  });

  it('a normal day gets two at most, and one shown lately stays away', () => {
    const history = [...three, workout('sep', at(2026, 9, 1), lifts(40))];
    const today = workout('t', at(2026, 12, 27, 6), [...lifts(20), ['Bench', 50]]);
    const run = (seen: PostersSeen) =>
      posters([today, ...history], { seen, sets: [] }).map((p) => p.key).filter((k) => k in SURPRISE_REST_DAYS);
    expect(run({})).toHaveLength(2);
    const resting = (days: number) =>
      Object.fromEntries(Object.entries(SURPRISE_REST_DAYS).map(([k, d]) => [k, NOW - d * days * MS_PER_DAY])) as Record<SurpriseKey, number>;
    expect(run(resting(0.5))).toEqual([]);
    expect(run(resting(1))).toHaveLength(2);
  });
});

describe('covers', () => {
  it('never one of the last three', () => {
    let seen: PostersSeen = {};
    const shown: string[] = [];
    let n = 0;
    for (let day = 0; day < 60; day++) {
      const list = posters(three, { seen, now: NOW + day * MS_PER_DAY, random: () => (n = (n * 7 + 3) % 101) / 101 });
      seen = markSeen(seen, list, NOW + day * MS_PER_DAY);
      const cover = list.find((p) => p.key === 'cover');
      if (cover?.key !== 'cover') throw new Error('no cover');
      expect(shown.slice(-3)).not.toContain(cover.look);
      shown.push(cover.look);
    }
    expect(new Set(shown).size).toBe(COVER_LOOKS.length);
  });
});
