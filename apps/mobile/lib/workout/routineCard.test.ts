import { describe, expect, it } from 'vitest';
import { infoParts, picturesIn } from './routineCard';

const now = new Date(2026, 11, 28, 9, 0);
const routine = (sets: number) => ({ id: 'a', name: 'LOWER A', exerciseNames: [], exercises: [], sets });
const lastDone = new Date(2026, 11, 20, 18, 0).toISOString();

describe('infoParts', () => {
  it('says when, how long and how many sets', () => {
    expect(infoParts(routine(18), { lastDone, minutes: 65 }, now)).toEqual(['8 days ago', '1 h 5 min', '18 sets']);
  });

  it('leaves out what is not known', () => {
    expect(infoParts(routine(18), { lastDone, minutes: null }, now)).toEqual(['8 days ago', '18 sets']);
    expect(infoParts(routine(1), undefined, now)).toEqual(['1 set']);
    expect(infoParts(routine(0), undefined, now)).toEqual([]);
  });
});

describe('picturesIn', () => {
  it('shows them all when they fit', () => {
    expect(picturesIn(7, 255)).toEqual({ shown: 7, more: 0 });
    expect(picturesIn(9, 315)).toEqual({ shown: 9, more: 0 });
    expect(picturesIn(0, 255)).toEqual({ shown: 0, more: 0 });
  });

  it('gives the last place to a count when they do not', () => {
    expect(picturesIn(12, 255)).toEqual({ shown: 6, more: 6 });
    expect(picturesIn(6, 164)).toEqual({ shown: 3, more: 3 });
  });

  it('never goes negative on a sliver of a screen', () => {
    expect(picturesIn(6, -24)).toEqual({ shown: 0, more: 6 });
  });
});
