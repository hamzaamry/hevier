import { describe, expect, it } from 'vitest';
import { STATISTICS_SIZES } from '@/constants/sizes';
import { RADAR_MUSCLES } from '@/constants/muscles';
import { labelAnchor, labelDy, radarLayout, radarPoint, radarPoints, ringValues, spokeAngle } from './radarGeometry';

const layout = { cx: 200, cy: 160, radius: 100 };

describe('radar geometry', () => {
  it('starts the first spoke at the top, then goes clockwise', () => {
    expect(spokeAngle(0, 4)).toBeCloseTo(-Math.PI / 2);
    expect(spokeAngle(1, 4)).toBeCloseTo(0);
  });

  it('places values along a spoke and stops them at the edge', () => {
    const [x, y] = radarPoint(layout, 0, 4, 5, 10);
    expect(x).toBeCloseTo(200);
    expect(y).toBeCloseTo(110);
    const [ex] = radarPoint(layout, 1, 4, 99, 10);
    expect(ex).toBeCloseTo(300);
    expect(radarPoints(layout, [0, 0], 10)).toEqual([[200, 160], [200, 160]]);
  });

  it('draws a ring every 2 sets', () => {
    expect(ringValues(8)).toEqual([2, 4, 6, 8]);
  });

  it.each([328, 360, 411])('keeps every name on a %i wide phone', (width) => {
    const { cx, radius } = radarLayout(width);
    // How wide the names are at the label size, about.
    const wide: Partial<Record<string, number>> = { Hamstrings: 74, Shoulders: 66, 'Upper Back': 74 };
    RADAR_MUSCLES.forEach((m, i) => {
      const cos = Math.cos(spokeAngle(i, RADAR_MUSCLES.length));
      const x = cx + cos * (radius + STATISTICS_SIZES.labelGap);
      const w = wide[m] ?? 50;
      const anchor = labelAnchor(cos);
      expect(anchor === 'end' ? x - w : x).toBeGreaterThanOrEqual(0);
      expect(anchor === 'start' ? x + w : x).toBeLessThanOrEqual(width);
    });
  });

  it('hangs labels off their spoke', () => {
    expect([labelAnchor(1), labelAnchor(0), labelAnchor(-1)]).toEqual(['start', 'middle', 'end']);
    expect([labelDy(1), labelDy(0), labelDy(-1)]).toEqual([12, 5, -2]);
  });
});
