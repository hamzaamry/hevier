// Supersets: two or more exercises done one after the other without resting.
// Each exercise of a group keeps the group's id (null = no superset), so the
// workout, its draft and a routine all read a pair back the same way.
// Only real supersets reach the database: every change that can leave a group
// with one exercise (pair, unpair, remove, saving only the done exercises, the
// CSV import) runs normalizeSupersets.

type Key = string | number;

export interface SupersetMember {
  key: Key;
  supersetId: string | null;
}

type Grouped = Pick<SupersetMember, 'supersetId'>;

// A group left with one exercise is no superset: its id is dropped.
export function normalizeSupersets<T extends Grouped>(exercises: T[]): T[] {
  const sizes = new Map<string, number>();
  for (const e of exercises) if (e.supersetId) sizes.set(e.supersetId, (sizes.get(e.supersetId) ?? 0) + 1);
  return exercises.map((e) => (e.supersetId && (sizes.get(e.supersetId) ?? 0) < 2 ? { ...e, supersetId: null } : e));
}

// Pair two exercises in a new group. The picked one goes right under the other,
// as Hevy does, so the pair reads as one block.
export function pairExercises<T extends SupersetMember>(exercises: T[], key: T['key'], partnerKey: T['key'], supersetId: string): T[] {
  const partner = exercises.find((e) => e.key === partnerKey);
  if (key === partnerKey || !partner || !exercises.some((e) => e.key === key)) return exercises;
  const result: T[] = [];
  for (const e of exercises) {
    if (e.key === partnerKey) continue;
    if (e.key !== key) result.push(e);
    else result.push({ ...e, supersetId }, { ...partner, supersetId });
  }
  return normalizeSupersets(result);
}

// Remove one exercise from its superset; its partner is left alone.
export function unpairExercise<T extends SupersetMember>(exercises: T[], key: T['key']): T[] {
  return normalizeSupersets(exercises.map((e) => (e.key === key ? { ...e, supersetId: null } : e)));
}

export interface SupersetBlock<T> {
  supersetId: string | null;
  exercises: T[];
}

// One block per consecutive group. A single exercise, even with an id left on
// it, is a block of its own with no superset.
export function supersetBlocks<T extends Grouped>(exercises: T[]): SupersetBlock<T>[] {
  const blocks: SupersetBlock<T>[] = [];
  for (const exercise of exercises) {
    const id = exercise.supersetId;
    const last = blocks.at(-1);
    if (id && last?.supersetId === id) last.exercises.push(exercise);
    else blocks.push({ supersetId: id, exercises: [exercise] });
  }
  for (const block of blocks) if (block.exercises.length < 2) block.supersetId = null;
  return blocks;
}

type WithSets = { sets: unknown[] };

export interface RoundSet<T extends WithSets> {
  exercise: T;
  set: T['sets'][number];
  member: number; // which exercise of the superset: 0 is A
}

// A superset's rounds: one set of each exercise. One with fewer sets sits out the last rounds.
export function roundsOf<T extends WithSets>(members: T[]): RoundSet<T>[][] {
  const rounds = Math.max(0, ...members.map((e) => e.sets.length));
  return Array.from({ length: rounds }, (_, i) =>
    members.flatMap((exercise, member) => (i < exercise.sets.length ? [{ exercise, set: exercise.sets[i], member }] : []))
  );
}

export const letterOf = (member: number) => String.fromCharCode(65 + member);

// The exercise whose rest timer starts after this set: its own, or in a superset the last one's,
// once the round is over. null: straight on to the next exercise.
export function restAfter<T extends Grouped & { sets: { key: Key }[] }>(exercises: T[], setKey: Key): T | null {
  const block = supersetBlocks(exercises).find((b) => b.exercises.some((e) => e.sets.some((s) => s.key === setKey)));
  if (!block) return null;
  const round = roundsOf(block.exercises).find((r) => r.some((s) => s.set.key === setKey));
  return !block.supersetId || round?.at(-1)?.set.key === setKey ? block.exercises.at(-1)! : null;
}

// Add Round: one more set for each exercise of the last round.
export function addRound<T extends Grouped & WithSets>(exercises: T[], supersetId: string, next: (sets: T['sets']) => T['sets'][number]): T[] {
  const most = Math.max(...exercises.filter((e) => e.supersetId === supersetId).map((e) => e.sets.length));
  return exercises.map((e) => (e.supersetId === supersetId && e.sets.length === most ? { ...e, sets: [...e.sets, next(e.sets)] } : e));
}

// Reorder Exercises: a superset moves as one block, at the place of whichever of
// its exercises comes first in the new order.
export function orderKeepingSupersets<T extends SupersetMember>(exercises: T[], keys: T['key'][]): T[] {
  const byKey = new Map(exercises.map((e) => [e.key, e]));
  const ordered = keys.map((k) => byKey.get(k)).filter((e): e is T => e !== undefined); // unknown keys skipped
  const placed = new Set<Key>();
  const result: T[] = [];
  for (const e of ordered) {
    if (placed.has(e.key)) continue;
    const group = e.supersetId ? ordered.filter((x) => x.supersetId === e.supersetId) : [e];
    for (const member of group) {
      placed.add(member.key);
      result.push(member);
    }
  }
  return result;
}
