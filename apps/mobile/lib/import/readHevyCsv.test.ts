import fs from 'node:fs';
import { describe, expect, it } from 'vitest';

import { HevyFileError, readHevyCsv } from './readHevyCsv';

const SAMPLE = fs.readFileSync(`${__dirname}/../../scripts/fixtures/sample-workouts.csv`, 'utf-8');
const zone = { timeZone: 'Europe/Paris' };

describe('readHevyCsv', () => {
  it('reads the workouts and the exercise types of a Hevy export', () => {
    const file = readHevyCsv(SAMPLE, zone);
    expect(file.workouts).toHaveLength(6);
    expect(file.exerciseTypes.get('Squat (Machine)')).toBe('weight_reps');
    expect(file.skipped).toEqual([]);
  });

  it('converts a pounds and miles export', () => {
    const imperial = SAMPLE.replace('"weight_kg"', '"weight_lbs"').replace('"distance_km"', '"distance_miles"');
    const squat = readHevyCsv(imperial, zone)
      .workouts.flatMap((w) => w.exercises)
      .find((e) => e.exerciseName === 'Squat (Machine)');
    expect(squat?.sets[1].weightKg).toBeCloseTo(45.36, 1); // 100 lb
  });

  it.each([
    ['an empty file', ''],
    ['a header and nothing else', SAMPLE.split('\n')[0]],
    ['a semicolon-separated file', 'title;start_time\nx;y'],
    ['another kind of CSV', 'a,b,c\n1,2,3'],
    ['stray binary', '\u0000\u0001binary'],
  ])('throws a HevyFileError for %s', (_name, text) => {
    expect(() => readHevyCsv(text, zone)).toThrow(HevyFileError);
  });

  it('throws, listing the rows, when more than 1 row in 10 cannot be read', () => {
    const broken = SAMPLE.split('\n')
      .map((line, i) => (i > 0 && i % 3 === 0 ? line.replace(/,(\d),"(normal|warmup|failure)"/, ',x,"$2"') : line))
      .join('\n');
    expect(() => readHevyCsv(broken, zone)).toThrow(HevyFileError);
    expect(() => readHevyCsv(broken, zone)).toThrow(/row \d+:/);
  });
});
