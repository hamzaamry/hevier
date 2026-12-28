import { describe, expect, it } from 'vitest';

import { dateSize, pictureGrid, squareGrid } from './layout';

describe('squareGrid', () => {
  it('draws five a row, and more once they no longer fit', () => {
    const few = squareGrid(49, 318, 480);
    expect(Math.floor((318 + few.gap) / (few.width + few.gap))).toBe(5);
    for (const count of [10, 80, 150, 300]) {
      const { width, height, gap } = squareGrid(count, 318, 480);
      const across = Math.floor((318 + gap) / (width + gap));
      expect(Math.ceil(count / across) * (height + gap) - gap).toBeLessThanOrEqual(480);
    }
  });

  it('stops somewhere when there is no room at all', () => {
    expect(squareGrid(50, 318, -20).width).toBeGreaterThan(0);
  });
});

describe('dateSize', () => {
  it('shrinks the dates when there are three rows', () => {
    expect(dateSize(4, 560).size).toBe(238);
    expect(dateSize(6, 480).size).toBeLessThan(238);
  });
});

describe('pictureGrid', () => {
  it('draws the pictures as big as they all fit', () => {
    expect(pictureGrid(15, 360, 610)).toEqual({ across: 3, size: 120 });
    expect(pictureGrid(3, 360, 520)).toEqual({ across: 2, size: 180 });
    expect(pictureGrid(15, 360, 430)).toEqual({ across: 4, size: 90 });
  });
});
