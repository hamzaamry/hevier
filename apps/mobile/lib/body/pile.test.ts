import { expect, it } from 'vitest';

import { pileUp } from './pile';

it('piles up values too close to sit side by side', () => {
  expect(pileUp([84, 84, 84.1, 90], 0.4)).toEqual([0, 1, 2, 0]);
});

it('uses the lowest free row', () => {
  expect(pileUp([84, 84.3, 84.6], 0.4)).toEqual([0, 1, 0]);
});
