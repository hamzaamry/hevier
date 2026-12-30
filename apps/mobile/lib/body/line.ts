import { placeOf, type Axis } from './axis';

// A measurement over the time axis: a corner of its line per reading, more where a squeezed stretch starts and ends.
export interface Vertex {
  x: number;
  value: number;
  dot: boolean; // a reading
  dotted: boolean; // the piece ending here
}

// Readings oldest first, one a day. The line goes on to today.
export function lineOf(readings: { day: string; value: number }[], axis: Axis): Vertex[] {
  if (readings.length === 0) return [];
  const points = readings.map((r) => ({ x: placeOf(axis, r.day), value: r.value }));
  const line: Vertex[] = [];
  const cut = (x: number) => axis.cuts.some(([from, to]) => x > from && x <= to);
  points.forEach((point, i) => {
    const before = points[i - 1];
    const edges = before ? axis.cuts.flat().filter((x, k, all) => x > before.x && x < point.x && all.indexOf(x) === k) : [];
    for (const x of edges) {
      const value = before.value + ((x - before.x) / (point.x - before.x)) * (point.value - before.value);
      line.push({ x, value, dot: false, dotted: cut(x) });
    }
    line.push({ ...point, dot: true, dotted: before !== undefined && cut(point.x) });
  });
  const last = line[line.length - 1];
  const today = axis.xs[axis.xs.length - 1];
  if (last.x < today) line.push({ x: today, value: last.value, dot: false, dotted: true });
  return line;
}

// The first corner at or after x (line.length when none).
export function cornerFrom(line: Vertex[], x: number): number {
  'worklet';
  let low = 0;
  let high = line.length;
  while (low < high) {
    const middle = (low + high) >> 1;
    if (line[middle].x < x) low = middle + 1;
    else high = middle;
  }
  return low;
}

// Its value at a place: null before the first reading, the last one after the end.
export function valueAt(line: Vertex[], x: number): number | null {
  'worklet';
  const next = cornerFrom(line, x);
  if (next === line.length) return line.length > 0 ? line[line.length - 1].value : null;
  if (line[next].x === x) return line[next].value;
  if (next === 0) return null;
  const [a, b] = [line[next - 1], line[next]];
  return a.value + ((x - a.x) / (b.x - a.x)) * (b.value - a.value);
}

// The line between two places, as SVG paths; one corner more on each side.
export function linePaths(line: Vertex[], from: number, to: number, toX: (x: number) => number, toY: (value: number, x: number) => number) {
  'worklet';
  const start = Math.max(1, cornerFrom(line, from));
  const paths = { solid: '', dotted: '' };
  let pen = '';
  const at = (v: Vertex) => `${Math.round(toX(v.x) * 10) / 10} ${Math.round(toY(v.value, v.x) * 10) / 10}`;
  for (let i = start; i < line.length; i++) {
    const kind = line[i].dotted ? 'dotted' : 'solid';
    if (kind !== pen) paths[kind] += `M${at(line[i - 1])}`;
    paths[kind] += `L${at(line[i])}`;
    pen = kind;
    if (line[i].x > to) break;
  }
  return paths;
}
