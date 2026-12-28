import { daysBetween, startOfMonth } from '@/lib/date';
import type { WeightUnit } from '@/lib/format/weightUnit';
import { shortName } from '@/lib/home/next';
import { epley1RM } from '@/lib/stats/records';
import type { CardExercise, WorkoutCardData } from '@/types/feed';
import type { LinePoint, Opener, OpenerTag } from '@/types/home';

const MONTHS_BACK = 3;
const RECENT_DAYS = 28;
const SESSIONS = 3; // compared at each end
const MIN_SESSIONS = 4; // of a lift, in the whole period
const MIN_SESSIONS_AT_START = 2;
const MIN_LIFTS = 2;
const TAGS = 2;
const TAG_NAME_MAX = 16;

interface Session {
  at: number;
  strength: number; // estimated one-rep max
  weightKg: number;
}

interface Lift {
  exerciseId: string;
  name: string;
  sessions: Session[]; // oldest first
}

interface Compared extends Lift {
  start: number;
  startSessions: number;
  gain: number; // 1.12 = 12% stronger
}

// Home's sentence and line, from every saved workout (newest first).
export function buildOpener(cards: WorkoutCardData[], now: Date, weightText: (exerciseId: string, kg: number) => string): Opener {
  if (cards.length === 0) return first('Draw your ', 'first line.');
  if (cards.length === 1) return first('First one done. ', 'Draw the next.');
  const workouts = cards.map((card) => ({ card, at: Date.parse(card.startTime) })).reverse();
  return stronger(workouts, now, weightText) ?? count(workouts, now);
}

type TimedCard = { card: WorkoutCardData; at: number };

function first(before: string, accent: string): Opener {
  return { kind: 'first', before, accent, after: '', count: null, points: [], tags: [], olderWorkouts: [] };
}

function count(workouts: TimedCard[], now: Date): Opener {
  return {
    kind: 'count',
    before: '',
    accent: `${workouts.length} workouts`,
    after: ` since ${monthOf(new Date(workouts[0].at), now)}.`,
    count: workouts.length,
    points: workouts.map(({ at }, i) => ({ at, value: i + 1 })),
    tags: [],
    olderWorkouts: [],
  };
}

function stronger(workouts: TimedCard[], now: Date, weightText: (exerciseId: string, kg: number) => string): Opener | null {
  const back = new Date(now.getFullYear(), now.getMonth() - MONTHS_BACK, 1).getTime();
  const month = new Date(Math.max(back, startOfMonth(new Date(workouts[0].at)).getTime()));
  const period = workouts.filter((w) => w.at >= month.getTime());
  if (month >= startOfMonth(now) || !period.length || daysBetween(period[0].at, now.getTime()) < RECENT_DAYS) return null;

  const monthEnd = new Date(month.getFullYear(), month.getMonth() + 1, 1).getTime();
  const lifts = liftsOf(period).flatMap((lift) => compare(lift, monthEnd, now.getTime()) ?? []);
  const gain = lifts.length < MIN_LIFTS ? 0 : Math.round((average(lifts.map((l) => l.gain)) - 1) * 100);
  if (gain < 1) return null;

  const points = period.map(({ at }) => ({ at, value: average(lifts.map((l) => strengthAt(l, at) / l.start)) }));
  return {
    kind: 'stronger',
    before: 'You’re ',
    accent: `${gain}% stronger`,
    after: ` than in ${monthOf(month, now)}.`,
    count: gain,
    points,
    tags: tagsOf(lifts, points, weightText),
    olderWorkouts: workouts.slice(0, workouts.length - period.length).map((w) => w.at),
  };
}

function liftsOf(workouts: TimedCard[]): Lift[] {
  const lifts = new Map<string, Lift>();
  for (const { card, at } of workouts) {
    for (const e of card.exercises) {
      if (!isComparable(e)) continue;
      const sets = e.sets.filter((s) => s.setType !== 'warmup' && (s.weightKg ?? 0) > 0 && (s.reps ?? 0) > 0);
      if (sets.length === 0) continue;
      const strength = Math.max(...sets.map((s) => epley1RM(s.weightKg!, s.reps!)));
      const weightKg = Math.max(...sets.map((s) => s.weightKg!));
      const key = `${e.exerciseId}|${e.recordKey}`;
      const lift = lifts.get(key) ?? { exerciseId: e.exerciseId, name: e.name, sessions: [] };
      lifts.set(key, lift);
      const last = lift.sessions.at(-1);
      // The same exercise twice in one workout is one session.
      if (last?.at === at) {
        last.strength = Math.max(last.strength, strength);
        last.weightKg = Math.max(last.weightKg, weightKg);
      } else lift.sessions.push({ at, strength, weightKg });
    }
  }
  return [...lifts.values()];
}

// More weight on an assisted machine is more help, and +5 to +15 kg on a pull-up isn't
// three times stronger: both would make the number false. Same for a plate held in a crunch,
// but not for a crunch machine.
function isComparable({ type, name, equipment }: CardExercise): boolean {
  const held = !['leverage machine', 'sled machine', 'smith machine', 'cable'].includes(equipment ?? '');
  return (
    type === 'weight_reps' &&
    !['body weight', 'assisted', 'weighted'].includes(equipment ?? '') &&
    !/assist|\b(pull|chin|push|muscle)[ -]?ups?\b|\bdips?\b/i.test(name) &&
    !(held && /hyperextension|back extension|crunch|sit[ -]?up/i.test(name))
  );
}

function compare(lift: Lift, monthEnd: number, now: number): Compared | null {
  const { sessions } = lift;
  const atStart = sessions.filter((s) => s.at < monthEnd).slice(0, SESSIONS);
  if (atStart.length < MIN_SESSIONS_AT_START || sessions.length < MIN_SESSIONS) return null;
  if (daysBetween(sessions.at(-1)!.at, now) > RECENT_DAYS) return null;
  const start = best(atStart);
  return { ...lift, start, startSessions: atStart.length, gain: best(sessions.slice(-SESSIONS)) / start };
}

const best = (sessions: Session[]) => Math.max(...sessions.map((s) => s.strength));
const average = (numbers: number[]) => numbers.reduce((a, b) => a + b, 0) / numbers.length;

// How strong the lift was after the workout at `at`. The sessions its start comes from count
// as that start, so the line climbs exactly as much as the number says.
function strengthAt(lift: Compared, at: number): number {
  const done = lift.sessions.filter((s) => s.at <= at);
  return done.length <= lift.startSessions ? lift.start : best(done.slice(-SESSIONS));
}

function tagsOf(lifts: Compared[], points: LinePoint[], weightText: (exerciseId: string, kg: number) => string): OpenerTag[] {
  return [...lifts]
    .sort((a, b) => b.gain - a.gain)
    // One tag per name: a machine used at two gyms is two lifts, and so are two kinds of curl.
    .filter((lift, i, all) => all.findIndex((l) => shortName(l.name) === shortName(lift.name)) === i)
    .flatMap((lift) => {
      const name = shortName(lift.name);
      const top = lift.sessions.reduce((a, b) => (b.weightKg > a.weightKg ? b : a), lift.sessions[0]);
      // First lifted after the start it is compared with: more reps alone get no tag.
      const heavier = lift.sessions.indexOf(top) >= lift.startSessions;
      if (name.length > TAG_NAME_MAX || lift.gain <= 1 || !heavier) return [];
      const point = points.find((p) => p.at === top.at)!;
      return [{ label: `${name} ${weightText(lift.exerciseId, top.weightKg)}`, ...point }];
    })
    .slice(0, TAGS);
}

// A weight logged in kg turns into 110.23 lb: shown whole. A real 182.5 lb stays.
export function tagWeight(weight: number, unit: WeightUnit): string {
  return String(unit === 'lb' && weight % 0.5 !== 0 ? Math.round(weight) : weight);
}

// "September", or "September 2025" when it isn't this year.
function monthOf(d: Date, now: Date): string {
  const year = d.getFullYear() === now.getFullYear() ? {} : ({ year: 'numeric' } as const);
  return d.toLocaleDateString('en-US', { month: 'long', ...year });
}
