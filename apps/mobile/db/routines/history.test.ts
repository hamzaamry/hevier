import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeDb, freshDb, raw } from '@/db/testDb';

vi.mock('@/db/client', () => ({ getDb: async () => fakeDb }));

const { getRoutineHistory } = await import('./history');

beforeEach(async () => {
  await freshDb();
  raw.exec(`
    INSERT INTO routines (id, name, position) VALUES ('a', 'LOWER A', 0), ('b', 'UPPER A', 1), ('c', 'Never', 2);
    INSERT INTO workouts (id, title, start_time, end_time) VALUES
      ('w1', 'LOWER A', '2026-12-01T10:00:00.000Z', '2026-12-01T11:00:00.000Z'),
      ('w2', 'LOWER A', '2026-12-05T10:00:00.000Z', '2026-12-05T11:10:00.000Z'),
      ('w3', 'LOWER A', '2026-12-09T10:00:00.000Z', '2026-12-09T11:02:00.000Z'),
      ('w4', 'UPPER A', '2026-12-10T10:00:00.000Z', NULL),
      ('w5', 'Football', '2026-12-11T10:00:00.000Z', '2026-12-11T11:00:00.000Z');
  `);
});

describe('getRoutineHistory', () => {
  it('gives the newest workout and the usual time', async () => {
    expect((await getRoutineHistory()).get('a')).toEqual({ lastDone: '2026-12-09T10:00:00.000Z', minutes: 60 });
  });

  it('has no time when no workout was timed', async () => {
    expect((await getRoutineHistory()).get('b')).toEqual({ lastDone: '2026-12-10T10:00:00.000Z', minutes: null });
  });

  it('leaves out routines never done and workouts of no routine', async () => {
    expect([...(await getRoutineHistory()).keys()].sort()).toEqual(['a', 'b']);
  });

  it('tells routines with the same name apart', async () => {
    raw.exec(`
      INSERT INTO routines (id, name, position) VALUES ('a2', 'LOWER A', 3);
      UPDATE workouts SET routine_id = 'a' WHERE id = 'w3';
      UPDATE workouts SET routine_id = 'deleted' WHERE id = 'w2';
    `);
    const history = await getRoutineHistory();
    expect(history.get('a')?.lastDone).toBe('2026-12-09T10:00:00.000Z');
    // Not w3, which is the other one's; w2's routine is gone, so its title decides.
    expect(history.get('a2')?.lastDone).toBe('2026-12-05T10:00:00.000Z');
  });
});
