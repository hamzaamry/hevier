import { describe, expect, it } from 'vitest';

import { KG_PER_LB } from '@/constants/weight';
import { previousLabel, setValue, weightBoxText } from '@/lib/format/setFormat';
import { formatTick, formatValue, metricsFor, personalRecords, setLabel } from '@/lib/stats/exerciseMetrics';
import { epley1RM, setRecords } from '@/lib/stats/records';
import { notificationContent } from '@/lib/workoutNotification';
import type { ExerciseSession } from '@/types/exercise';
import type { Bests } from '@/types/records';
import type { ActiveWorkout, WorkoutSet } from '@/types/workout';

// Labels of an exercise switched to pounds (stores/weightUnits.ts). 420 lb is stored as kg.
const KG_420 = 420 * KG_PER_LB;
const KG_90 = 90 * KG_PER_LB; // two 45 lb dumbbells

const workoutSet = (weightKg: number, reps: number): WorkoutSet => ({
  id: 's',
  workoutExerciseId: 'we',
  setIndex: 0,
  setType: 'normal',
  weightKg,
  reps,
  distanceKm: null,
  durationSeconds: null,
  rpe: null,
});

describe('set labels in pounds', () => {
  it('the Previous column', () => {
    expect(previousLabel('weight_reps', { weightKg: KG_420, reps: 9, distanceKm: null, durationSeconds: null }, false, 'lb')).toBe('420lb x 9');
    expect(previousLabel('weight_reps', { weightKg: 190, reps: 9, distanceKm: null, durationSeconds: null }, false, 'lb')).toBe('418.88lb x 9');
    expect(previousLabel('weight_reps', { weightKg: KG_90, reps: 10, distanceKm: null, durationSeconds: null }, true, 'lb')).toBe('45lb x 10');
  });

  it('the workout page', () => {
    expect(setValue('weight_reps', { weightKg: KG_420, reps: 9, distanceKm: null, durationSeconds: null }, false, 'lb')).toBe('420lb x 9');
    expect(setValue('weight_reps', { weightKg: KG_90, reps: 10, distanceKm: null, durationSeconds: null }, true, 'lb')).toBe('45lb each x 10');
  });

  it("the exercise page's history", () => {
    expect(setLabel('weight_reps', workoutSet(KG_420, 9), false, 'lb')).toBe('420 lb x 9');
    expect(setLabel('weight_reps', workoutSet(KG_90, 10), true, 'lb')).toBe('45 lb each x 10');
  });

  it('rounds a set typed in lb once the exercise is back in kg', () => {
    const s = { weightKg: Number((420 * KG_PER_LB).toFixed(6)), reps: 9, distanceKm: null, durationSeconds: null };
    expect(previousLabel('weight_reps', s)).toBe('190.51kg x 9');
    expect(setValue('weight_reps', s)).toBe('190.51kg x 9');
    expect(weightBoxText(String(s.weightKg), null, false, 'kg')).toBe('190.51');
    expect(weightBoxText('12.', null, false, 'kg')).toBe('12.'); // half-typed kg text is left alone
  });

  it("leaves kg exactly as before when no unit is given", () => {
    const s = { weightKg: 95, reps: 10, distanceKm: null, durationSeconds: null };
    expect(previousLabel('weight_reps', s)).toBe('95kg x 10');
    expect(setValue('weight_reps', s)).toBe('95kg x 10');
    expect(setLabel('weight_reps', workoutSet(95, 10))).toBe('95 kg x 10');
  });
});

describe("the exercise page's chart and records in pounds", () => {
  const sessions: ExerciseSession[] = [{ workoutId: 'w', title: 'Legs', startTime: '2026-12-01T10:00:00.000Z', gymKey: '', sets: [workoutSet(KG_420, 9)] }];

  it('turns the weight metrics into lb, and leaves the others alone', () => {
    const heaviest = metricsFor('weight_reps', 'lb')[0];
    expect(heaviest.unit).toBe('lb');
    expect(heaviest.value(sessions[0].sets)).toBeCloseTo(420, 6);
    expect(metricsFor('reps_only', 'lb')[0].unit).toBe('reps');
    expect(metricsFor('weight_reps', 'kg')[0].unit).toBe('kg');
  });

  it('prints lb like kg', () => {
    expect(formatValue(420, 'lb')).toBe('420 lb');
    expect(formatTick(420, 'lb')).toBe('420 lb');
  });

  it('gives the records in lb', () => {
    const records = personalRecords('weight_reps', sessions, undefined, 'lb');
    expect(records[0].value).toBe('420 lb');
    expect(personalRecords('weight_reps', sessions)[0].value).toBe('190.51 kg');
  });
});

describe('the PR toast in pounds', () => {
  it('labels the new records in lb', () => {
    const bests: Bests = { weightKg: 150, oneRmKg: epley1RM(150, 8), volumeKg: 1200, reps: 8, durationSeconds: null, distanceKm: null };
    const s = { key: 'k', setType: 'normal' as const, weight: String(KG_420), reps: '9', km: '', time: '', done: true };
    const labels = setRecords('weight_reps', bests, [s], 'k', 'lb').map((r) => r.value);
    expect(labels[0]).toBe('420 lb');
    expect(labels.every((v) => v.endsWith(' lb'))).toBe(true);
  });
});

describe('the workout notification in pounds', () => {
  it('shows the next set in lb', () => {
    const workout: ActiveWorkout = {
      title: 'Legs',
      routineId: null,
      startTime: '',
      restEndsAt: null,
      restTotal: null,
      exercises: [
        {
          key: 'lp',
          exerciseId: 'lp',
          catalogueId: null,
          name: 'Leg Press (Machine)',
          type: 'weight_reps',
          notes: '',
          restSeconds: null,
          supersetId: null,
          previous: [],
          sets: [{ key: 'a', setType: 'normal', weight: String(KG_420), reps: '9', km: '', time: '', done: false }],
        },
      ],
    };
    expect(notificationContent(workout, () => false, () => 'lb').setText).toBe('Set 1/1 - 420 lb x 9 reps');
    expect(notificationContent(workout).setText).toBe('Set 1/1 - 190.51 kg x 9 reps');
  });
});
