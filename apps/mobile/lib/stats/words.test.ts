import { describe, expect, it } from 'vitest';
import { cardioGoal, hoursLabel, leadSentence, restSentence, upDown } from './words';
import type { MuscleGroup } from '@/types/muscles';
import type { RecoveryState } from '@/types/stats';

const hard = (...list: [MuscleGroup, number][]) => leadSentence(new Map(list));
const rest = (...list: [MuscleGroup, RecoveryState][]) => restSentence(new Map(list));

describe('Statistics sentences', () => {
  it('name the muscle in front', () => {
    expect(hard(['Shoulders', 24], ['Chest', 9.5], ['Full Body', 30])).toBe('Shoulders lead with 24 sets');
    expect(hard(['Chest', 1])).toBe('Chest leads with 1 set');
    expect(hard(['Chest', 9.54], ['Lats', 9.5])).toBe('Chest and lats lead with 9.5 sets');
    expect(hard(['Chest', 9], ['Lats', 9], ['Traps', 9])).toBe('3 muscles lead with 9 sets');
    expect(hard(['Cardio', 1])).toBe('No sets in the last 7 days');
  });

  it('say what needs rest, else what is on its way', () => {
    expect(rest(['Quadriceps', 'fatigued'], ['Hamstrings', 'fatigued'], ['Chest', 'recovering'])).toBe('Quads and hamstrings need rest');
    expect(rest(['Chest', 'fatigued'])).toBe('Chest needs rest');
    expect(rest(['Chest', 'recovering'], ['Lats', 'ready'])).toBe('Chest is partly recovered');
    expect(rest(['Chest', 'ready'])).toBe('Every muscle is ready');
    expect(rest()).toBe('Every muscle is ready');
    const five: MuscleGroup[] = ['Chest', 'Lats', 'Traps', 'Biceps', 'Calves'];
    expect(rest(...five.map((m): [MuscleGroup, RecoveryState] => [m, 'fatigued']))).toBe('5 muscles need rest');
  });

  it('count what went up and down', () => {
    expect(upDown(9, 0, 'muscle')).toBe('9 muscles up, none down');
    expect(upDown(1, 2, 'lift')).toBe('1 lift up, 2 down');
    expect(upDown(0, 1, 'lift')).toBe('1 lift down, none up');
    expect(upDown(0, 0, 'lift')).toBe('No lift up or down');
  });

  it('put cardio against its goal', () => {
    expect(cardioGoal({ thisWeek: 81, metWeeks: 3, gamesThisMonth: 4 })).toBe('Goal of 75 met, as in 3 of the last 4 weeks');
    expect(cardioGoal({ thisWeek: 75, metWeeks: 0, gamesThisMonth: 0 })).toBe('Goal of 75 met');
    expect(cardioGoal({ thisWeek: 30, metWeeks: 1, gamesThisMonth: 0 })).toBe('45 min to the goal of 75, met in 1 of the last 4 weeks');
    expect(cardioGoal({ thisWeek: 0, metWeeks: 0, gamesThisMonth: 0 })).toBe('75 min to the goal of 75');
  });

  it('keep time short', () => {
    expect([hoursLabel(1500), hoursLabel(3600), hoursLabel(61000)]).toEqual(['25 min', '1h', '17h']);
  });
});
