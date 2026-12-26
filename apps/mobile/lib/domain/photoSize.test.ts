import { expect, it } from 'vitest';
import { shrinkTo } from './photoSize';

it('shrinks the longest side and never enlarges', () => {
  expect(shrinkTo(2048, 4000, 3000)).toEqual({ width: 2048 });
  expect(shrinkTo(2048, 3000, 4000)).toEqual({ height: 2048 });
  expect(shrinkTo(2048, 2048, 1536)).toBeNull();
  expect(shrinkTo(2048, 640, 480)).toBeNull();
});
