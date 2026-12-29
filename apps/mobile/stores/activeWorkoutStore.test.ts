import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { WorkoutSettings } from '@/types/workoutSettings';
import type { ActiveWorkout } from '@/types/workout';

// The store with its database, settings and chime replaced by fakes.
const db = vi.hoisted(() => ({
  stored: null as ActiveWorkout | null,
  saves: [] as (ActiveWorkout | null)[],
  loads: 0,
  loadDelay: 0,
  settings: null as WorkoutSettings | null,
  records: 0,
  celebrated: 0,
}));

vi.mock('expo-crypto', () => ({ randomUUID: () => 'id' }));
vi.mock('@/db/activeWorkout/draft', () => ({
  loadActiveWorkout: async () => {
    db.loads++;
    await new Promise((r) => setTimeout(r, db.loadDelay));
    return db.stored && structuredClone(db.stored);
  },
  saveActiveWorkout: async (w: ActiveWorkout) => {
    db.saves.push(structuredClone(w));
  },
  clearActiveWorkout: async () => {
    db.saves.push(null);
  },
}));
vi.mock('@/db/activeWorkout/start', () => ({
  startWorkout: async () => workout(),
}));
vi.mock('@/db/workoutSettings', () => {
  const DEFAULT_WORKOUT_SETTINGS = {
    defaultRestSeconds: null,
    keepAwake: false,
    repsLeft: true,
    inlineTimer: true,
    prAlert: true,
  };
  return {
    DEFAULT_WORKOUT_SETTINGS,
    getWorkoutSettings: async () => db.settings ?? DEFAULT_WORKOUT_SETTINGS,
    restOf: (rest: number | null, s: WorkoutSettings) => rest ?? s.defaultRestSeconds,
  };
});
vi.mock('@/lib/workout/progress', () => ({
  setProgress: () => ({ gain: null, records: db.records ? [{ kind: 'weight' }] : [] }),
  hitCount: () => 1,
}));
vi.mock('@/lib/prFeedback', () => ({
  celebratePr: () => {
    db.celebrated++;
  },
}));
vi.mock('@/lib/workoutMedia', () => ({ deleteMediaFiles: () => {} }));
vi.mock('@/stores/weightUnits', () => ({ weightUnitOf: () => 'kg' }));
vi.mock('@/stores/perHand', () => ({ perHandOn: () => false }));

function workout(over: Partial<ActiveWorkout> = {}): ActiveWorkout {
  return {
    title: 'LOWER A',
    routineId: null,
    startTime: '2026-10-23T10:00:00.000Z',
    restEndsAt: null,
    restTotal: null,
    exercises: [
      {
        key: 'e1',
        exerciseId: 'squat',
        catalogueId: null,
        name: 'Squat',
        type: 'weight_reps',
        notes: '',
        restSeconds: 120,
        supersetId: null,
        previous: [],
        sets: [
          { key: 's1', setType: 'normal', weight: '100', reps: '5', km: '', time: '', done: false },
          { key: 's2', setType: 'normal', weight: '', reps: '', km: '', time: '00:30', done: false },
        ],
        bests: null,
      },
    ],
    ...over,
  };
}

// A fresh store per test: it keeps its state in the module.
async function store(stored: ActiveWorkout | null = workout()) {
  vi.resetModules();
  db.stored = stored;
  db.saves = [];
  db.loads = 0;
  db.loadDelay = 0;
  db.settings = null;
  db.records = 0;
  db.celebrated = 0;
  return import('./activeWorkoutStore');
}

const flush = () => new Promise((r) => setTimeout(r, 5));

describe('activeWorkoutStore', () => {
  beforeEach(() => {
    vi.useRealTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('loads once for callers at the same time', async () => {
    const s = await store();
    db.loadDelay = 5;
    const [a, b] = await Promise.all([s.getActiveWorkout(), s.getActiveWorkout()]);
    expect(db.loads).toBe(1);
    expect(a).toBe(b);
  });

  it('keeps a change made before the draft has loaded', async () => {
    const s = await store();
    s.setRest(5000, 60);
    expect(s.peekActiveWorkout()).toBeNull();
    await s.getActiveWorkout();
    await flush();
    expect(s.peekActiveWorkout()?.restEndsAt).toBe(5000);
    expect(db.saves.at(-1)?.restEndsAt).toBe(5000);
  });

  it('writes only the latest state when changes come faster than writes', async () => {
    const s = await store();
    await s.getActiveWorkout();
    for (const title of ['A', 'AB', 'ABC', 'ABCD']) s.updateActiveWorkout((w) => ({ ...w, title }));
    await flush();
    expect(db.saves.map((w) => w?.title)).toEqual(['ABCD']);
    s.updateActiveWorkout((w) => ({ ...w, title: 'X' }));
    s.endActiveWorkout();
    await flush();
    expect(db.saves.at(-1)).toBeNull();
  });

  it('✓ during a pause remembers how long it has been paused', async () => {
    const s = await store(workout({ pausedAt: Date.now() - 600_000, pausedSeconds: 60 }));
    await s.toggleSetDone('e1', 's1');
    const w = s.peekActiveWorkout();
    expect(w?.lastTicked).toBe('s1');
    expect(w?.lastTickedPaused).toBeCloseTo(660, 0);
  });

  it('✓ waits for the settings: no rest when the rest timer is off', async () => {
    const s = await store();
    db.settings = { defaultRestSeconds: null, keepAwake: false, repsLeft: true, inlineTimer: true, prAlert: true };
    const w = workout();
    w.exercises[0].restSeconds = null;
    db.stored = w;
    await s.toggleSetDone('e1', 's1');
    const after = s.peekActiveWorkout()!;
    expect(after.exercises[0].sets[0].done).toBe(true);
    expect(after.restEndsAt).toBeNull();
    await s.toggleSetDone('e1', 's1');
    expect(s.peekActiveWorkout()!.exercises[0].sets[0].done).toBe(false);
  });

  it('✓ starts the rest, but not on a workout logged for a past day', async () => {
    let s = await store();
    await s.toggleSetDone('e1', 's1');
    expect(s.peekActiveWorkout()!.restTotal).toBe(120);
    s = await store(workout({ backdated: true }));
    await s.toggleSetDone('e1', 's1');
    expect(s.peekActiveWorkout()!.restEndsAt).toBeNull();
  });

  it("✓ on a routine's very last set starts no rest, and ends the one running", async () => {
    const s = await store(workout({ routineId: 'r' }));
    await s.toggleSetDone('e1', 's1');
    expect(s.peekActiveWorkout()!.restEndsAt).not.toBeNull();
    await s.toggleSetDone('e1', 's2');
    expect(s.peekActiveWorkout()!).toMatchObject({ restEndsAt: null, restTotal: null });
  });

  it('✓ on the last set so far of an empty workout still rests: more sets may come', async () => {
    const s = await store();
    await s.toggleSetDone('e1', 's1');
    await s.toggleSetDone('e1', 's2');
    expect(s.peekActiveWorkout()!.restTotal).toBe(120);
  });

  it('-15 keeps the whole rest, +15 grows it only past the whole', async () => {
    const s = await store();
    await s.toggleSetDone('e1', 's1');
    s.adjustRest(-15);
    expect(s.peekActiveWorkout()!.restTotal).toBe(120);
    s.adjustRest(15);
    expect(s.peekActiveWorkout()!.restTotal).toBe(120);
    s.adjustRest(15);
    expect(s.peekActiveWorkout()!.restTotal).toBe(135);
  });

  it('sliding the rest bar moves the end, not the whole; nothing without a rest', async () => {
    const s = await store();
    await s.toggleSetDone('e1', 's1');
    s.moveRest(-75);
    expect(s.peekActiveWorkout()!.restTotal).toBe(120);
    expect(Math.round((s.peekActiveWorkout()!.restEndsAt! - Date.now()) / 1000)).toBe(45);
    s.setRest(5000, 60);
    s.moveRest(45);
    expect(s.peekActiveWorkout()!.restEndsAt).toBe(5000);
    s.skipRest();
    s.moveRest(45);
    expect(s.peekActiveWorkout()!.restEndsAt).toBeNull();
  });

  it('Complete Set in the notification: a record buzzes, only with PR alerts on', async () => {
    let s = await store();
    db.records = 1;
    await s.completeSet('e1', 's1');
    expect(db.celebrated).toBe(1);
    s = await store();
    db.records = 1;
    db.settings = { defaultRestSeconds: null, keepAwake: false, repsLeft: true, inlineTimer: true, prAlert: false };
    await s.completeSet('e1', 's1');
    expect(db.celebrated).toBe(0);
  });

  it('✓ on a better set starts its show, each a note higher; a plain ✓ or unticking ends it', async () => {
    const s = await store();
    db.records = 1;
    await s.toggleSetDone('e1', 's1');
    expect(s.peekWin()).toMatchObject({ setKey: 's1', combo: 0 });
    await s.toggleSetDone('e1', 's2');
    expect(s.peekWin()).toMatchObject({ setKey: 's2', combo: 1 });
    // The first show ending late doesn't end the second.
    s.endWin(s.peekWin()!.id - 1);
    expect(s.peekWin()).not.toBeNull();
    await s.toggleSetDone('e1', 's2');
    expect(s.peekWin()).toBeNull();
    db.records = 0;
    await s.toggleSetDone('e1', 's2');
    expect(s.peekWin()).toBeNull();
    expect(db.celebrated).toBe(0);
  });

  it('the ▶ stopwatch counts up and ■ writes its time and completes the set', async () => {
    const s = await store();
    await s.getActiveWorkout();
    vi.useFakeTimers();
    s.updateActiveWorkout((w) => ({ ...w, setTimer: { setKey: 's2', startedAt: Date.now() } }));
    await vi.advanceTimersByTimeAsync(10 * 60_000);
    // No end: it never completes the set on its own.
    expect(s.peekActiveWorkout()!.exercises[0].sets[1].done).toBe(false);
    await s.stopSetTimer();
    const w = s.peekActiveWorkout()!;
    expect(w.setTimer).toBeNull();
    expect(w.exercises[0].sets[1].time).toBe('10:00');
    expect(w.exercises[0].sets[1].done).toBe(true);
    expect(w.restTotal).toBe(120);
  });

  it('■ at 0s just stops the stopwatch', async () => {
    const s = await store();
    await s.getActiveWorkout();
    s.updateActiveWorkout((w) => ({ ...w, setTimer: { setKey: 's2', startedAt: Date.now() } }));
    await s.stopSetTimer();
    const w = s.peekActiveWorkout()!;
    expect(w.setTimer).toBeNull();
    expect(w.exercises[0].sets[1].done).toBe(false);
  });

  it('a draft from the old ▶ countdown loads without its timer', async () => {
    const old = { setKey: 's2', endsAt: Date.now() - 1_000 } as unknown as { setKey: string; startedAt: number };
    const s = await store(workout({ setTimer: old }));
    const w = await s.getActiveWorkout();
    expect(w!.setTimer).toBeNull();
    expect(w!.exercises[0].sets[1].done).toBe(false);
  });
});
