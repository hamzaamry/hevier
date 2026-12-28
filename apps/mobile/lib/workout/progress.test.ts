import { describe, expect, it } from 'vitest';

import { epley1RM } from '@/lib/stats/records';
import type { Bests } from '@/types/records';
import type { EditorSet } from '@/types/routine';
import type { ActiveSet } from '@/types/workout';
import { burningFields, hitCount, setGain, setInHand, setProgress } from './progress';

const set = (weight: string, reps: string, extra: Partial<ActiveSet> = {}): ActiveSet => ({
  key: `${weight}x${reps}`,
  setType: 'normal',
  weight,
  reps,
  km: '',
  time: '',
  done: false,
  ...extra,
});
const last = (weightKg: number | null, reps: number | null, extra: Partial<EditorSet> = {}) =>
  ({ setType: 'normal', weightKg, reps, distanceKm: null, durationSeconds: null, ...extra }) as EditorSet;
const bests: Bests = { weightKg: 80, oneRmKg: epley1RM(80, 8), volumeKg: 640, reps: 8, durationSeconds: null, distanceKm: null };

describe('better than last time', () => {
  const gain = (weight: string, reps: string) => setGain('weight_reps', last(80, 8), set(weight, reps));

  it('one more rep counts, the same set does not', () => {
    expect(gain('80', '9')).toEqual({ label: '+1 rep', fields: ['reps'], climb: { field: 'reps', from: 8, to: 9 } });
    expect(gain('80', '8')).toBeNull();
    expect(gain('80', '7')).toBeNull();
  });

  it('more weight counts, even with fewer reps; less weight never does', () => {
    expect(gain('82.5', '6')).toEqual({ label: '+2.5 kg', fields: ['weight'], climb: { field: 'weight', from: 80, to: 82.5 } });
    expect(gain('77.5', '12')).toBeNull();
  });

  it('both: the reps get the hits', () => {
    expect(gain('82,5', '10')).toMatchObject({ label: '+2.5 kg, +2 reps', fields: ['weight', 'reps'], climb: { field: 'reps', to: 10 } });
  });

  it('counts in what the box shows: per hand, pounds', () => {
    expect(setGain('weight_reps', last(40, 8), set('45', '8'), true)?.label).toBe('+2.5 kg');
    expect(setGain('weight_reps', last(45.359237, 8), set('47.627199', '8'), false, 'lb')?.climb).toEqual({ field: 'weight', from: 100, to: 105 });
  });

  it('body weight, times and distances', () => {
    expect(setGain('reps_only', last(null, 8), set('', '9'))?.label).toBe('+1 rep');
    expect(setGain('duration', last(null, null, { durationSeconds: 60 }), set('', '', { time: '01:15' }))).toEqual({ label: '+00:15', fields: ['time'], climb: null });
    expect(setGain('distance_duration', last(null, null, { distanceKm: 5 }), set('', '', { km: '5.5' }))?.label).toBe('+0.5 km');
  });

  it('nothing to compare with, an empty box or a warm-up: no gain', () => {
    expect(setGain('weight_reps', undefined, set('80', '9'))).toBeNull();
    expect(setGain('weight_reps', last(80, 8), set('90', ''))).toBeNull();
    expect(setGain('weight_reps', last(80, 8), set('80', '9', { setType: 'warmup' }))).toBeNull();
    expect(setGain('weight_reps', last(40, 8, { setType: 'warmup' }), set('80', '8'))).toBeNull();
  });

  it('one hit per extra rep, four at most', () => {
    expect([9, 10, 12, 20].map((to) => hitCount({ field: 'reps', from: 8, to }))).toEqual([1, 2, 4, 4]);
    expect(hitCount({ field: 'weight', from: 80, to: 100 })).toBe(1);
  });
});

describe('what a tick is worth', () => {
  const lift = (...sets: ActiveSet[]) => ({ type: 'weight_reps' as const, bests, previous: sets.map(() => last(80, 8)), sets });

  it('names one record with how much it went up, several by name', () => {
    const one = { ...lift(set('60', '12')), previous: [] };
    expect(setProgress(one, '60x12', false, 'kg')).toMatchObject({ named: 'Best Set Volume  +80 kg', gain: null, heaviest: null });
    expect(setProgress(lift(set('80', '9')), '80x9', false, 'kg').named).toBe('Best 1RM + Set Volume');
  });

  it('heavier than ever: once per lift in a workout, and again after unticking it', () => {
    const first = set('82.5', '8', { key: 'first' });
    const second = set('85', '8', { key: 'second' });
    expect(setProgress(lift(first, second), 'first', false, 'kg').heaviest).toEqual({ field: 'weight', from: 80, to: 82.5 });
    const after = setProgress(lift({ ...first, done: true }, second), 'second', false, 'kg');
    expect(after.heaviest).toBeNull();
    expect(after.records.map((r) => r.kind)).toEqual(['weight', 'oneRm', 'volume']);
    expect(setProgress(lift(first, second), 'second', false, 'kg').heaviest).toEqual({ field: 'weight', from: 80, to: 85 });
  });

  it('a first time or a warm-up is no record', () => {
    expect(setProgress({ ...lift(set('100', '8')), bests: null }, '100x8', false, 'kg').records).toEqual([]);
    expect(setProgress(lift(set('100', '8', { setType: 'warmup' })), '100x8', false, 'kg')).toMatchObject({ gain: null, records: [], heaviest: null });
  });

  it('burns the boxes that went up, all of them with nothing to compare', () => {
    const at = lift(set('80', '9'));
    expect(burningFields('weight_reps', setProgress(at, '80x9', false, 'kg'))).toEqual(['reps']);
    expect(burningFields('weight_reps', setProgress({ ...at, previous: [] }, '80x9', false, 'kg'))).toEqual(['weight', 'reps']);
  });

  it('waits on the set being edited, else the first open one', () => {
    const exercises = [lift(set('1', '1', { done: true }), set('2', '2')), lift(set('3', '3'))];
    expect(setInHand(exercises, '3x3')).toBe('3x3');
    expect(setInHand(exercises, '1x1')).toBe('2x2');
    expect(setInHand([], null)).toBeNull();
  });
});
