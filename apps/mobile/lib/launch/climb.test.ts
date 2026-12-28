import { describe, expect, it } from 'vitest';

import { MS_PER_DAY } from '@/constants/time';
import { openerLayout } from '@/lib/home/layout';
import type { Opener } from '@/types/home';
import { climbPlan } from './climb';

const NOW = new Date(2026, 11, 28, 9);
const ago = (days: number) => NOW.getTime() - days * MS_PER_DAY;
const opener = (over: Partial<Opener> = {}): Opener => ({
  kind: 'stronger',
  before: 'You’re ',
  accent: '12% stronger',
  after: ' than in September.',
  count: 12,
  // Up, with a dip after every rise.
  points: Array.from({ length: 30 }, (_, i) => ({ at: ago(117 - i * 4), value: 1 + 0.12 * (i / 29) + (i % 2 ? 0.02 : 0) })),
  tags: [],
  olderWorkouts: [147, 139, 130, 121].map(ago),
  ...over,
});
const FIRST = opener({ kind: 'first', count: null, points: [], olderWorkouts: [] });
const PHONES = [[320, 569], [360, 800], [411, 914], [673, 841], [800, 1280]].map(([width, height]) => ({ width, height, insets: { top: 24, bottom: 24 } }));
const plan = (o: Opener, screen = PHONES[1], quick = false) => {
  const layout = openerLayout(screen, o);
  return { layout, ...climbPlan(layout, o, NOW, quick) };
};

describe('climbPlan', () => {
  it('rolls from the dark to the middle of START, always to the right, on every screen', () => {
    for (const screen of PHONES) {
      for (const o of [opener(), FIRST]) {
        const { layout, track } = plan(o, screen);
        expect(track.xs.at(-1)).toBeCloseTo(layout.start.x);
        expect(track.ys.at(-1)).toBeCloseTo(layout.start.y);
        expect(track.ys[0]).toBeGreaterThan(layout.height);
        expect(track.xs.every((x, i) => i === 0 || x >= track.xs[i - 1])).toBe(true);
      }
    }
  });

  it('takes even steps, or the ball would jump', () => {
    const { track } = plan(opener());
    const steps = track.xs.slice(1).map((x, i) => Math.hypot(x - track.xs[i], track.ys[i + 1] - track.ys[i]));
    expect(Math.max(...steps)).toBeLessThan(5.1);
  });

  it('draws Home’s own line, point for point', () => {
    const { layout, over } = plan(opener());
    const points = over.path.slice(1).split('L').map((p) => p.split(' ').map(Number));
    layout.line.points.forEach((p, i) => {
      const [x, y] = points[points.length - layout.line.points.length + i];
      expect(Math.abs(x + over.left - p.x)).toBeLessThan(0.1);
      expect(Math.abs(y + over.top - p.y)).toBeLessThan(0.1);
    });
  });

  it('stops in order and ends on START; the short one goes in one push', () => {
    const full = plan(opener());
    expect(full.stops).toHaveLength(5);
    expect([...full.stops].sort((a, b) => a - b)).toEqual(full.stops);
    expect(full.stops.at(-1)).toBe(full.track.xs.length - 1);
    const quick = plan(opener(), PHONES[1], true);
    expect(quick.stops).toHaveLength(2);
    expect(quick.dates).toEqual([]);
    expect(quick.under.left).toBeGreaterThan(quick.track.xs[quick.stops[0]] - 12); // no line behind the logo
  });

  it('shows dates of real older workouts, the last nearest to Home', () => {
    const labels = (olderWorkouts: number[]) => plan(opener({ olderWorkouts })).dates.map((d) => d.label);
    expect(labels([147, 139, 130, 121].map(ago))).toEqual(['Aug 3', 'Aug 11', 'Aug 20', 'Aug 29']);
    expect(labels([])).toEqual([]);
    expect(labels([ago(121)])).toEqual(['Aug 29']);
    expect(labels([ago(121), ago(121) + 1000])).toEqual(['Aug 29']); // twice the same day
    expect(labels(Array.from({ length: 700 }, (_, i) => ago(820 - i)))).toEqual(['Sep 2024', 'May 2025', 'Dec 2025', 'Aug 2026']);
    const { dates } = plan(opener({ olderWorkouts: [ago(130), ago(121)] }));
    const all = plan(opener()).dates;
    expect(dates.map((d) => d.at)).toEqual(all.slice(2).map((d) => d.at));
  });
});
