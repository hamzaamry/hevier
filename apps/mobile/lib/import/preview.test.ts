import fs from 'node:fs';
import { describe, expect, it } from 'vitest';

import { matchExercises } from './matchExercises';
import { buildPreview } from './preview';
import { readHevyCsv } from './readHevyCsv';

const SAMPLE = fs.readFileSync(`${__dirname}/../../scripts/fixtures/sample-workouts.csv`, 'utf-8');

describe('buildPreview', () => {
  const file = readHevyCsv(SAMPLE, { timeZone: 'Europe/Paris' });
  const match = matchExercises(file.exerciseTypes, []);
  const preview = buildPreview(file, match);
  const starts = file.workouts.map((w) => w.startTime).sort();

  it('counts the workouts and the exercises', () => {
    expect(preview.workouts).toBe(6);
    expect(preview.exercises).toBe(file.exerciseTypes.size);
  });

  it('gives the first and the last workout time', () => {
    expect(preview.from).toBe(starts[0]);
    expect(preview.to).toBe(starts[starts.length - 1]);
  });

  it('lists the exercises that are not in the catalogue', () => {
    expect(preview.unmatched).toEqual(match.unmatched);
  });
});
