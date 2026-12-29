// Bakes Log Workout's fire (the old Doom fire, seeded) into sprite sheets, one pixel per block, for modules/pixel-fire:
//   npx tsx scripts/design/bake-fire.ts   (from apps/mobile)
import { mkdirSync, writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

const SHEETS = 'modules/pixel-fire/android/src/main/assets/fire';
const CLIPS = 'constants/fireClips.ts';
const STEP = 33; // ms of one frame

// 0 is see-through; then cold to white-hot.
const PALETTE = [
  [0, 0, 0],
  [0, 58, 120],
  [0, 96, 192],
  [0, 140, 255],
  [92, 184, 255],
  [146, 204, 255],
  [176, 220, 255],
  [255, 255, 255],
];
const FIRE = [1, 2, 3, 3, 4, 6, 7]; // heat to colour

type Frame = Uint8Array;
interface Clip {
  name: string;
  w: number;
  h: number;
  frames: Frame[];
  ms?: number;
  cell: number; // dp of one block
  ax: number; // the block that sits on the point it is placed at
  ay: number;
  loop?: boolean;
}

let state = 0;
const seed = (n: number) => (state = Math.imul(n + 1, 0x9e3779b1) >>> 0);
function random() {
  state = (state + 0x6d2b79f5) >>> 0;
  let t = state;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
const smooth = (q: number) => q * q * (3 - 2 * q);

class Fire {
  heat: Float32Array;
  constructor(
    readonly w: number,
    readonly h: number
  ) {
    this.heat = new Float32Array(w * h);
  }
  // `fuel` gives the bottom row's heat, `cooling` what each block loses at most on its way up.
  step(fuel: (x: number, now: number) => number, cooling: (x: number) => number) {
    const { w, h, heat } = this;
    for (let x = 0; x < w; x++) heat[(h - 1) * w + x] = fuel(x, heat[(h - 1) * w + x]);
    for (let y = 0; y < h - 1; y++)
      for (let x = 0; x < w; x++) {
        const nx = clamp(x + Math.floor(random() * 3) - 1, 0, w - 1);
        heat[y * w + nx] = Math.max(0, heat[(y + 1) * w + x] - random() * cooling(x));
      }
  }
  frame(): Frame {
    return Uint8Array.from(this.heat, (v) => (v < 2 ? 0 : FIRE[Math.min(6, Math.floor((v - 2) / 2.6))]));
  }
  get out() {
    return this.heat.every((v) => v < 2);
  }
}

const flicker = (x: number, a: number, b: number, c: number) =>
  clamp(13 + (Math.sin(x * 0.33 + a) + Math.sin(x * 0.19 - b) + Math.sin(x * 0.71 + c) * 0.6) * 4.2, 3, 20);
const rowFuel = (x: number, t: number) => flicker(x, t * 0.0031, t * 0.0047, t * 0.0083);
const dying = (v: number) => Math.max(0, v - 3);

// A box burning before the tick. The same luck every lap, so the loop has no seam.
function boxLoop(name: string, dec: number): Clip {
  const LAP = 60;
  const [w, h] = [30, 40];
  const fire = new Fire(w, h);
  const frames: Frame[] = [];
  for (let i = 0; i < LAP * 3; i++) {
    seed(i % LAP);
    const a = ((i % LAP) / LAP) * Math.PI * 2;
    fire.step((x) => (x >= 5 && x < 25 ? flicker(x, a, a * 2, a * 3) : 0), () => 1.5 * dec);
    if (i >= LAP * 2) frames.push(fire.frame());
  }
  return { name, w, h, frames, cell: 4, ax: 15, ay: h, loop: true };
}

// The fire on a row's top edge: burns, gathers over the set number, goes out.
function rowFire(name: string, burn: [ms: number, dec: number][]): Clip {
  const GATHER = 280;
  const [w, h] = [110, 40];
  const fire = new Fire(w, h);
  const frames: Frame[] = [];
  const burning = burn.reduce((ms, [n]) => ms + n, 0);
  seed(7);
  for (let t = 0; t < burning + GATHER || !fire.out; t += STEP) {
    let ms = t;
    const dec = burn.find(([n]) => (ms -= n) < 0)?.[1] ?? 1.15;
    const e = smooth(clamp((t - burning) / GATHER, 0, 1));
    const [lo, hi] = [5 * e, w - 1 - (w - 13) * e];
    const on = t < burning + GATHER;
    fire.step(
      (x, now) => (on && x >= lo && x <= hi ? rowFuel(x, t) : on ? 0 : dying(now)),
      (x) => 1.5 * dec * (on && t >= burning && (x < lo - 2 || x > hi + 2) ? 4 : 1)
    );
    frames.push(fire.frame());
  }
  return { name, w, h, frames, cell: 4, ax: 0, ay: h };
}

// A box catching fire when a number hits it.
function flare(): Clip {
  const [w, h] = [36, 40];
  const fire = new Fire(w, h);
  const frames: Frame[] = [];
  seed(3);
  for (let i = -7; i < 10 || !fire.out; i++) {
    fire.step((x, now) => (i < 10 ? (x >= 8 && x < 28 ? rowFuel(x, i * STEP) : 0) : dying(now)), () => 1.5 * 1.05);
    if (i >= 0) frames.push(fire.frame());
  }
  return { name: 'flare', w, h, frames, cell: 4, ax: 18, ay: h };
}

// Behind the number. Steps per second and cooling follow the show: rush in, slow motion, wake up, land, out.
function big(): Clip {
  const [w, h] = [74, 150];
  const fire = new Fire(w, h);
  const frames: Frame[] = [];
  const at = (t: number): [speed: number, dec: number] => {
    if (t < 300) return [170, 0.95];
    if (t < 620) return [170 - 165 * clamp((t - 300) / 120, 0, 1), 0.95];
    if (t < 1480) return [5 + (85 * (t - 620)) / 860, 0.95 - (0.3 * (t - 620)) / 860];
    if (t < 1930) return [330, 0.3];
    return [420, 1.6];
  };
  let steps = 0;
  let clock = 0;
  seed(11);
  for (let t = 0; t < 1930 || !fire.out; t += STEP) {
    const [speed, dec] = at(t);
    for (steps += (speed * STEP) / 1000; steps >= 1; steps--) {
      clock += STEP;
      fire.step(
        (x) => {
          if (t >= 1930) return 0;
          const n = Math.sin(x * 0.21 + clock * 0.0021) + Math.sin(x * 0.37 - clock * 0.0033) + Math.sin(x * 0.11 + clock * 0.0012) * 0.8;
          return clamp(14 + n * 4, 4, 20);
        },
        () => dec
      );
    }
    frames.push(fire.frame());
  }
  return { name: 'big', w, h, frames, cell: 6, ax: 0, ay: h };
}

// Blocks thrown off a point: they arc, cool down and go out. `from` moves the point (the flying "+1").
function sparks(name: string, w: number, up: number, down: number, throws: { at: number; x: number; y: number; n: number; power: number }[], ax: number): Clip {
  const MS = 16;
  const h = up + down;
  const frames: Frame[] = [];
  seed(5);
  const all = throws.flatMap(({ at, x, y, n, power }) =>
    Array.from({ length: n }, () => {
      const angle = -Math.PI / 2 + (random() - 0.5) * 2.1;
      const v = (150 + random() * 230) * power;
      return { at, x: x + (random() - 0.5) * 26, y, vx: Math.cos(angle) * v, vy: Math.sin(angle) * v, life: 0.32 + random() * 0.42, big: random() < 0.35 };
    })
  );
  const end = Math.max(...all.map((p) => p.at + p.life));
  for (let t = 0; t < end; t += MS / 1000) {
    const f = new Uint8Array(w * h);
    for (const p of all) {
      const s = t - p.at;
      const q = s / p.life;
      if (s < 0 || q >= 1) continue;
      const color = q < 0.25 ? 7 : q < 0.45 ? 6 : q < 0.65 ? 4 : q < 0.85 ? 3 : 2;
      const x = Math.floor((p.x + p.vx * s) / 4) + ax;
      const y = Math.floor((p.y + p.vy * s + 310 * s * s) / 4) + up;
      const size = q < 0.4 && p.big ? 2 : 1;
      for (let dy = 0; dy < size; dy++)
        for (let dx = 0; dx < size; dx++) if (x + dx >= 0 && x + dx < w && y + dy >= 0 && y + dy < h) f[(y + dy) * w + x + dx] = color;
    }
    frames.push(f);
  }
  return { name, w, h, frames, ms: MS, cell: 4, ax, ay: up };
}

// The sparks a flying "+1" drags behind it, over `dx` dp.
function trail(name: string, dx: number): Clip {
  const FLY = 0.21;
  const throws = Array.from({ length: 9 }, (_, i) => {
    const q = 0.25 + (0.75 * i) / 9;
    return { at: q * FLY, x: dx * q * q * (1.6 * q - 0.6) - 14, y: (i * 7) % 20, n: 1, power: 0.35 };
  });
  return sparks(name, Math.ceil(dx / 4) + 16, 8, 18, throws, 8);
}

// The flame icon, alive. On a blue row: white outside, blue core; on black the other way round.
const FLAME = ['....1....', '....11...', '...111...', '...1111..', '.1.11111.', '.1111211.', '11112211.', '111223211', '112233211', '112333211', '.1123321.', '..11111..'];
function flame(name: string, colors: number[]): Clip {
  const LAP = 32;
  const [w, h] = [21, 22]; // room for its light around the 11x14 flame
  const [left, up] = [5, 3];
  const frames = Array.from({ length: LAP }, (_, i) => {
    const f = new Uint8Array(w * h);
    const turn = (i / LAP) * Math.PI * 2;
    FLAME.forEach((line, y) => {
      if (y === 0 && Math.sin(turn * 4) > 0.35) return;
      const lean = y < 10 ? Math.round(Math.sin(turn * 3 - y * 0.75) * 1.5 * (1 - y / 10)) : 0;
      [...line].forEach((c, x) => {
        if (c !== '.') f[(up + y + 2) * w + left + x + 1 + lean] = colors[Number(c)];
      });
    });
    const ember = (i * 4) / LAP;
    const rise = ember % 1;
    const y = Math.round(4 - rise * 5);
    if (rise < 0.75 && y >= 0) f[(up + y) * w + left + 5 + Math.round(Math.sin(Math.floor(ember) * 2.1) * 3)] = 7;
    return f;
  });
  return { name, w, h, frames, ms: 90, cell: 2, ax: 10.5, ay: 11, loop: true };
}

function crc(buf: Uint8Array) {
  let c = ~0;
  for (const b of buf) {
    c ^= b;
    for (let k = 0; k < 8; k++) c = c & 1 ? (c >>> 1) ^ 0xedb88320 : c >>> 1;
  }
  return ~c >>> 0;
}
function chunk(type: string, data: Uint8Array) {
  const body = Buffer.concat([Buffer.from(type, 'latin1'), data]);
  const out = Buffer.alloc(body.length + 8);
  out.writeUInt32BE(data.length, 0);
  body.copy(out, 4);
  out.writeUInt32BE(crc(body), body.length + 4);
  return out;
}
function png(w: number, h: number, pixels: Uint8Array) {
  const head = Buffer.alloc(13);
  head.writeUInt32BE(w, 0);
  head.writeUInt32BE(h, 4);
  head.set([8, 3, 0, 0, 0], 8);
  const rows = Buffer.alloc((w + 1) * h);
  for (let y = 0; y < h; y++) rows.set(pixels.subarray(y * w, (y + 1) * w), y * (w + 1) + 1);
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', head),
    chunk('PLTE', Uint8Array.from(PALETTE.flat())),
    chunk('tRNS', Uint8Array.from([0])),
    chunk('IDAT', deflateSync(rows, { level: 9 })),
    chunk('IEND', new Uint8Array()),
  ]);
}

// Rows that stay empty in every frame are cut off the top.
function trimmed(clip: Clip): Clip {
  let top = 0;
  while (top < clip.h - 1 && clip.frames.every((f) => f.subarray(top * clip.w, (top + 1) * clip.w).every((v) => v === 0))) top++;
  return { ...clip, h: clip.h - top, ay: clip.ay - top, frames: clip.frames.map((f) => f.subarray(top * clip.w)) };
}

const TO_KG = 103;
const TO_REPS = 193.7;
const clips = [
  boxLoop('boxSmall', 5.2),
  boxLoop('boxMedium', 3),
  boxLoop('boxLarge', 2.2),
  rowFire('record', [[220, 2.2], [780, 1.57]]),
  rowFire('landing', [[420, 1.35]]),
  flare(),
  big(),
  sparks('sparks', 110, 46, 40, [{ at: 0, x: 0, y: 0, n: 46, power: 1.25 }], 55),
  sparks('puff', 40, 16, 12, [{ at: 0, x: 0, y: 0, n: 6, power: 0.65 }], 20),
  trail('trailKg', TO_KG),
  trail('trailReps', TO_REPS),
  flame('flame', [0, 7, 5, 3]),
  flame('flameOnBlack', [0, 3, 5, 7]),
].map((clip) => (clip.name.startsWith('flame') ? clip : trimmed(clip)));

mkdirSync(SHEETS, { recursive: true });
const lines = clips.map(({ name, w, h, frames, ms = STEP, cell, ax, ay, loop }) => {
  const columns = Math.min(frames.length, Math.max(1, Math.floor(1024 / w)));
  const rows = Math.ceil(frames.length / columns);
  const sheet = new Uint8Array(columns * w * rows * h);
  frames.forEach((f, i) => {
    const [cx, cy] = [(i % columns) * w, Math.floor(i / columns) * h];
    for (let y = 0; y < h; y++) sheet.set(f.subarray(y * w, (y + 1) * w), (cy + y) * columns * w + cx);
  });
  const data = png(columns * w, rows * h, sheet);
  writeFileSync(`${SHEETS}/${name}.png`, data);
  console.log(name, `${frames.length} frames of ${w}x${h}`, `${Math.round((frames.length * ms) / 10) / 100}s`, `${Math.round(data.length / 1024)} KB, ${Math.round((columns * w * rows * h * 4) / 1024)} KB open`);
  return `  ${name}: { sheet: '${name}', w: ${w}, h: ${h}, frames: ${frames.length}, columns: ${columns}, ms: ${ms}, loop: ${!!loop}, cell: ${cell}, ax: ${ax}, ay: ${ay} },`;
});

writeFileSync(
  CLIPS,
  `// AUTO-GENERATED by scripts/design/bake-fire.ts — do not edit by hand.
// w, h, ax and ay in blocks; cell: a block's size in dp; (ax, ay) sits on the point the clip is placed at.
export const FIRE_CLIPS = {
${lines.join('\n')}
};
`
);
