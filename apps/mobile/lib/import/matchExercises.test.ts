import { describe, expect, it } from 'vitest';

import type { ExerciseType } from '@/types/exercise';
import { keyOf, matchExercises, type ExistingExercise } from './matchExercises';

const types = (...titles: string[]) => new Map<string, ExerciseType>(titles.map((t) => [t, 'weight_reps']));
const existing = (name: string, id: string, catalogueId: string | null = null, type: ExerciseType = 'weight_reps'): ExistingExercise => ({
  id,
  name,
  catalogueId,
  type,
});

describe('matchExercises', () => {
  it('uses the exercise with the same name, whatever the case', () => {
    const match = matchExercises(types('lat pulldown (cable)'), [existing('Lat Pulldown (Cable)', 'e1')]);
    expect(match.ids.get(keyOf('lat pulldown (cable)'))).toBe('e1');
    expect(match.create).toEqual([]);
    expect(match.unmatched).toEqual([]);
  });

  it('uses the exercise already linked to the catalogue entry Hevy maps the title to', () => {
    const match = matchExercises(types('Bench Press (Dumbbell)'), [existing('Dumbbell Bench', 'e2', '0289')]);
    expect(match.ids.get(keyOf('Bench Press (Dumbbell)'))).toBe('e2');
    expect(match.create).toEqual([]);
  });

  it('creates a catalogue-linked exercise when none exists, and does not call it unmatched', () => {
    const match = matchExercises(types('Bench Press (Dumbbell)'), []);
    expect(match.create).toEqual([{ name: 'Bench Press (Dumbbell)', type: 'weight_reps', catalogueId: '0289', info: null }]);
    expect(match.unmatched).toEqual([]);
  });

  it('creates a custom exercise with its muscles for a title Hevier knows as custom', () => {
    const match = matchExercises(new Map<string, ExerciseType>([['Hiking', 'distance_duration']]), []);
    expect(match.create).toHaveLength(1);
    expect(match.create[0]).toMatchObject({ name: 'Hiking', type: 'distance_duration', catalogueId: null });
    expect(match.create[0].info?.bodyPart).toBe('cardio');
    expect(match.unmatched).toEqual(['Hiking']);
  });

  it('creates a plain custom exercise for an unknown title', () => {
    const match = matchExercises(types('Zercher Squat (Barbell)'), []);
    expect(match.create).toEqual([{ name: 'Zercher Squat (Barbell)', type: 'weight_reps', catalogueId: null, info: null }]);
    expect(match.unmatched).toEqual(['Zercher Squat (Barbell)']);
  });

  it('makes one exercise of two titles that differ only in case or surrounding spaces', () => {
    const match = matchExercises(types('Squat', 'squat '), []);
    expect(match.create.map((e) => e.name)).toEqual(['Squat']);
    expect(keyOf('Squat')).toBe(keyOf('squat '));
    expect(match.unmatched).toEqual(['Squat']);
  });

  it('treats a title that is a JavaScript property name as an ordinary unknown exercise', () => {
    const match = matchExercises(types('constructor', 'toString'), []);
    expect(match.create.map((e) => [e.name, e.catalogueId, e.info])).toEqual([
      ['constructor', null, null],
      ['toString', null, null],
    ]);
  });

  it('lists a matched exercise whose type is not the one the file implies', () => {
    const byName = matchExercises(types('Pull Up'), [existing('Pull Up', 'e1', null, 'reps_only')]);
    expect(byName.retype).toEqual([{ id: 'e1', type: 'weight_reps' }]);
    const byCatalogue = matchExercises(types('Bench Press (Dumbbell)'), [existing('Dumbbell Bench', 'e2', '0289', 'reps_only')]);
    expect(byCatalogue.retype).toEqual([{ id: 'e2', type: 'weight_reps' }]);
  });

  it('lists no retype when the types agree, or for a new exercise', () => {
    expect(matchExercises(types('Pull Up'), [existing('Pull Up', 'e1')]).retype).toEqual([]);
    expect(matchExercises(types('Pull Up'), []).retype).toEqual([]);
  });

  it("renames the library exercise a title maps to, so the user's own name wins", () => {
    const match = matchExercises(types('Squat (Machine)'), [existing('Squat - Plate Loaded (Machine)', 'e3', '1875')]);
    expect(match.ids.get(keyOf('Squat (Machine)'))).toBe('e3');
    expect(match.rename).toEqual([{ id: 'e3', name: 'Squat (Machine)' }]);
    expect(match.create).toEqual([]);
  });

  it('does not rename an exercise that already has the title as its name', () => {
    const match = matchExercises(types('Bench Press (Dumbbell)'), [existing('Bench Press (Dumbbell)', 'e1', '0289')]);
    expect(match.rename).toEqual([]);
  });

  it('gives a second title that maps to the same catalogue entry its own exercise', () => {
    const match = matchExercises(types('Decline Crunch', 'Decline Crunch (Weighted)'), [existing('Crunch - Decline', 'e4', '0277')]);
    expect(match.ids.get(keyOf('Decline Crunch'))).toBe('e4');
    expect(match.rename).toEqual([{ id: 'e4', name: 'Decline Crunch' }]);
    expect(match.create).toEqual([{ name: 'Decline Crunch (Weighted)', type: 'weight_reps', catalogueId: '0277', info: null }]);
  });

  it('lets a title that is an exercise name keep it, ahead of a title that maps to its catalogue entry', () => {
    const match = matchExercises(types('Decline Crunch', 'Decline Crunch (Weighted)'), [
      existing('Decline Crunch (Weighted)', 'e5', '0277'),
    ]);
    expect(match.ids.get(keyOf('Decline Crunch (Weighted)'))).toBe('e5');
    expect(match.rename).toEqual([]);
    expect(match.create.map((e) => [e.name, e.catalogueId])).toEqual([['Decline Crunch', '0277']]);
  });

  it('keeps the type the file implies', () => {
    const match = matchExercises(new Map<string, ExerciseType>([['Plank', 'duration']]), []);
    expect(match.create[0].type).toBe('duration');
  });
});
