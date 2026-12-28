import { describe, expect, it } from 'vitest';
import { RECOVERY_COLORS, groupColors, groupsOfMuscle, muscleOfGroup, recoveryShades, volumeShades } from './bodyColors';

describe('body colours', () => {
  it('sets: shaded by weekly zone, lats and upper back apart', () => {
    const shades = volumeShades(new Map([['Chest', 12], ['Triceps', 4], ['Lats', 1], ['Upper Back', 11], ['Biceps', 0]]));
    const colorOf = groupColors(shades);
    expect(colorOf.get('CHEST')).toBe('#0A66FF'); // 10 or more
    expect(colorOf.get('TRICEPS')).toBe('#4DA8FF'); // 4 or more
    expect(colorOf.get('LATS')).toBe('#B8DCFF'); // under 4
    expect(colorOf.get('RHOMBOIDS')).toBe('#0A66FF');
    expect(colorOf.has('BICEPS')).toBe(false); // none: the grey picture shows
  });

  it('outer thigh: the quads unless abductors were trained, for colours and for taps', () => {
    const quadsOnly = volumeShades(new Map([['Quadriceps', 12]]));
    expect(groupColors(quadsOnly).get('ABDUCTORS')).toBe('#0A66FF');
    expect(muscleOfGroup('ABDUCTORS', quadsOnly)).toBe('Quadriceps');
    expect(groupsOfMuscle('Quadriceps', quadsOnly)).toEqual(['QUADS', 'ABDUCTORS']);
    const both = volumeShades(new Map([['Quadriceps', 6], ['Abductors', 1]]));
    expect(groupColors(both).get('ABDUCTORS')).toBe('#B8DCFF');
    expect(muscleOfGroup('ABDUCTORS', both)).toBe('Abductors');
    expect(groupsOfMuscle('Quadriceps', both)).toEqual(['QUADS']);
    expect(muscleOfGroup('RHOMBOIDS', both)).toBe('Upper Back');
    expect(muscleOfGroup('HANDS', both)).toBeUndefined();
    expect(groupsOfMuscle('Neck', both)).toEqual([]); // MuscleMap has no neck
  });

  it('recovery: blues on Statistics, traffic lights on the widget', () => {
    const states = new Map([['Shoulders', 'fatigued'], ['Abdominals', 'recovering'], ['Neck', 'ready']] as const);
    const colorOf = groupColors(recoveryShades(states, RECOVERY_COLORS));
    expect(['SHOULDERS_FRONT', 'SHOULDERS_SIDE', 'SHOULDERS_REAR'].map((g) => colorOf.get(g))).toEqual(Array(3).fill('#E34B36'));
    expect(colorOf.get('OBLIQUES')).toBe('#F5A623');
    expect(colorOf.size).toBe(5);
    expect(recoveryShades(states).get('Shoulders')).toBe('#33363B');
  });
});
