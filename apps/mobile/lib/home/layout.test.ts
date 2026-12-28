import { describe, expect, it } from 'vitest';

import { MS_PER_DAY } from '@/constants/time';
import type { Opener, OpenerLayout, Rect, ScreenSize } from '@/types/home';
import { openerLayout } from './layout';

const phone = (width = 360, height = 800, top = 0, bottom = 0): ScreenSize => ({ width, height, insets: { top, bottom } });
const day = (n: number, value: number) => ({ at: n * MS_PER_DAY, value });

const CLIMB: Opener = {
  kind: 'stronger',
  before: 'You’re ',
  accent: '12% stronger',
  after: ' than in September.',
  count: 12,
  points: Array.from({ length: 30 }, (_, i) => day(i * 3, 0.95 + 0.17 * (i / 29))),
  tags: [
    { label: 'Squat 105', ...day(60, 0.95 + 0.17 * (20 / 29)) },
    { label: 'Bench 72.5', ...day(78, 0.95 + 0.17 * (26 / 29)) },
  ],
  olderWorkouts: [],
};
const count = (points: Opener['points']): Opener => ({
  ...CLIMB,
  kind: 'count',
  before: '',
  accent: `${points.length} workouts`,
  after: ' since September 2024.',
  points,
  tags: [],
});

const PHONES = [phone(), phone(320, 569, 24, 48), phone(360, 568, 24), phone(360, 640, 24, 48), phone(411, 914, 48, 24), phone(673, 841, 40, 24), phone(800, 1280, 24, 24)];
const words = (l: OpenerLayout) => l.sentence.lines.map((line) => line.map((w) => w.text).join(' '));
const sentenceBottom = (l: OpenerLayout) => l.sentence.top + l.sentence.lines.length * l.sentence.lineHeight;
const apart = (a: Rect, b: Rect) =>
  a.left + a.width <= b.left || b.left + b.width <= a.left || a.top + a.height <= b.top || b.top + b.height <= a.top;

describe('openerLayout', () => {
  it('leaves the bar and the next workout’s title under it, START right of the middle', () => {
    const l = openerLayout(phone(), CLIMB);
    expect(l.height).toBe(638);
    expect(l.start).toMatchObject({ x: 258, size: 116, fontSize: 28 });
    expect(l.start.y).toBeCloseTo(0.51 * 638);
    expect(words(l)).toEqual(['You’re 12%', 'stronger than in', 'September.']);
    expect(l.sentence.lines.flat().filter((w) => w.accent).map((w) => w.text)).toEqual(['12%', 'stronger']);
    expect(l.sentence.lines.flat().filter((w) => w.counts).map((w) => w.text)).toEqual(['12%']);
  });

  it('is the same picture on a bigger phone of the same shape', () => {
    const one = openerLayout(phone(360, 800, 24), CLIMB);
    const two = openerLayout(phone(432, 960, 28.8), CLIMB);
    expect(two.scale).toBeCloseTo(1.2);
    expect(two.start.x).toBeCloseTo(one.start.x * 1.2);
    expect(words(two)).toEqual(words(one));
  });

  it.each(PHONES)('fits on %o', (screen) => {
    for (const opener of [CLIMB, { ...CLIMB, accent: '112% stronger', after: ' than in September 2025.' }, count(CLIMB.points)]) {
      const l = openerLayout(screen, opener);
      const r = l.start.size / 2;
      expect(l.sentence.lines.length).toBeLessThanOrEqual(3);
      expect(l.sentence.top).toBeGreaterThanOrEqual(screen.insets.top);
      expect(l.start.y - r).toBeGreaterThan(sentenceBottom(l));
      // Room for the routine's name under START.
      expect(l.start.y + r + 32 * l.scale).toBeLessThanOrEqual(l.height);
      expect(l.start.x + r).toBeLessThan(screen.width);
      for (const p of l.line.points) {
        expect(p.y).toBeGreaterThan(sentenceBottom(l));
        expect(p.y).toBeLessThan(l.height);
      }
      expect(l.line.points.at(-1)).toEqual({ x: l.start.x, y: l.start.y });
    }
  });

  it('keeps an old peak under the sentence', () => {
    const l = openerLayout(phone(360, 800, 24), { ...CLIMB, points: [day(0, 1), day(20, 1.6), day(40, 1.02)], tags: [] });
    expect(l.line.points[1].y).toBeGreaterThan(sentenceBottom(l));
    expect(l.line.points[1].y).toBeLessThan(l.start.y);
    expect(l.line.points[0].y).toBeGreaterThan(l.start.y);
  });

  it('rises less for a small gain than for a big one', () => {
    const rise = (gain: number) => {
      const { points } = openerLayout(phone(), { ...CLIMB, points: [day(0, 1), day(40, 1 + gain)], tags: [] }).line;
      return points[0].y - points[1].y;
    };
    expect(rise(0.04)).toBeCloseTo(190 / 3);
    expect(rise(0.12)).toBeCloseTo(190);
    expect(rise(0.4)).toBeCloseTo(190);
  });

  it('places points by date, so a break is a flat stretch', () => {
    const { points } = openerLayout(phone(), count([day(0, 1), day(10, 2), day(31, 2), day(42, 3)])).line;
    expect(points[2].x - points[1].x).toBeCloseTo((266 * 21) / 42);
    expect(points[2].y).toBe(points[1].y);
  });

  it('draws a long history with few points, the last one on START', () => {
    const l = openerLayout(phone(), count(Array.from({ length: 2000 }, (_, i) => day(i, i + 1))));
    expect(l.line.points.length).toBeLessThanOrEqual(140);
    expect(l.line.points.at(-1)).toEqual({ x: l.start.x, y: l.start.y });
    const xs = l.line.points.map((p) => p.x);
    expect(xs).toEqual([...xs].sort((a, b) => a - b));
  });

  it('draws a straight line before there is a history, and survives two workouts at the same time', () => {
    const l = openerLayout(phone(), { ...count([]), kind: 'first' });
    expect(l.line.points).toHaveLength(2);
    expect(l.line.points[0].y).toBeGreaterThan(l.line.points[1].y);
    const same = openerLayout(phone(), count([day(1, 1), day(1, 2)]));
    expect(same.line.points.every((p) => Number.isFinite(p.x) && Number.isFinite(p.y))).toBe(true);
    expect(same.line.path).not.toMatch(/NaN|undefined/);
  });

  it('keeps tags off each other, START and the sentence', () => {
    const crowd = Array.from({ length: 28 }, (_, i) => ({ label: `Bench Press ${i}`, ...CLIMB.points[i] }));
    for (const screen of PHONES) {
      for (const tags of [CLIMB.tags, ...crowd.slice(1).map((t, i) => [crowd[i], t])]) {
        const l = openerLayout(screen, { ...CLIMB, tags });
        const r = l.start.size / 2;
        const others: Rect[] = [
          { left: l.start.x - r, top: l.start.y - r, width: 2 * r, height: 2 * r },
          { left: 0, top: 0, width: screen.width, height: sentenceBottom(l) },
        ];
        for (const tag of l.tags) {
          expect(tag.left).toBeGreaterThanOrEqual(0);
          expect(others.every((o) => apart(o, tag))).toBe(true);
          others.push(tag);
        }
      }
    }
    expect(openerLayout(phone(360, 800, 24), CLIMB).tags.map((t) => t.label)).toEqual(['Squat 105', 'Bench 72.5']);
  });
});
