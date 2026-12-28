import { NUMBER_WORDS, PART_WORDS } from '@/constants/recap';
import { DATE_LOCALE } from '@/constants/time';
import { monthDay } from '@/lib/format/date';
import { plural } from '@/lib/format/text';
import type { RecapGoal, RecapMeasure, RecapMonth, RecapPage } from '@/types/recap';

// The recap's words.

type Page<K extends RecapPage['key']> = Extract<RecapPage, { key: K }>;

export function monthName({ year, month }: Pick<RecapMonth, 'year' | 'month'>): string {
  return new Date(year, month, 1).toLocaleDateString(DATE_LOCALE, { month: 'long' });
}

const word = (n: number) => NUMBER_WORDS[n] ?? String(n);
const lower = (n: number) => word(n).toLowerCase();
const sentence = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
const lastMonthName = ({ year, month }: RecapMonth) => monthName({ year, month: month - 1 });

export function daysLeftLabel({ finished, daysLeft }: RecapMonth): string | null {
  if (finished) return null;
  return daysLeft === 0 ? 'Last day' : `${daysLeft} ${plural(daysLeft, 'day')} left`;
}

export function titleText(month: RecapMonth): string {
  return `Your ${monthName(month)}${month.finished ? '' : ', so far'}`;
}

export function partText({ sets, part, last }: Page<'part'>, month: RecapMonth): { big: string; under: string } {
  const had = last === 0 ? 'none' : last;
  return { big: `${sets} ${PART_WORDS[part]} SETS`, under: `${lastMonthName(month)} had ${had}. Your most ever in a month.` };
}

// Under last year's number, and under this year's.
export function lastYearText({ then }: Page<'lastYear'>, month: RecapMonth): [string, string] {
  const name = monthName(month);
  const workouts = plural(then, 'workout');
  if (month.finished) return [`${workouts} in ${name} ${month.year - 1}`, `in ${name} ${month.year}`];
  return [`${workouts} last ${name}`, `this ${name}`];
}

export function firstsText({ different }: Page<'firsts'>): string[] {
  return ['first times.', ...(different ? [`${different} different exercises,`, 'your most in a month'] : [])];
}

export function runText({ days, ever }: Page<'run'>): string[] {
  const length = `${sentence(lower(days.length))} days in a row.`;
  if (!ever) return [length];
  return [length, ever === 'beats' ? 'Your longest run ever.' : `You have never done ${lower(days.length + 1)}.`];
}

export function goalText(goal: RecapGoal, month: RecapMonth, measures: number): { big: string[]; under: string } {
  const when = month.finished ? `in ${monthName(month)}` : 'this month';
  switch (goal.kind) {
    case 'best':
      return { big: ['BEST', 'MONTH', 'EVER'], under: `${lower(measures)} ${plural(measures, 'record')} in one month` };
    case 'away':
      return {
        big: [word(goal.workouts), plural(goal.workouts, 'WORKOUT', 'WORKOUTS'), 'AWAY'],
        under: goal.records === 1 ? 'from a monthly record' : `from ${lower(goal.records)} monthly records`,
      };
    case 'last':
      return {
        big: [word(goal.workouts), plural(goal.workouts, 'WORKOUT', 'WORKOUTS'), 'AWAY'],
        under: `from passing ${lastMonthName(month)}’s ${goal.target}`,
      };
    case 'records':
      return { big: [word(goal.count), plural(goal.count, 'RECORD', 'RECORDS')], under: when };
    case 'count':
      return { big: [String(goal.workouts), plural(goal.workouts, 'WORKOUT', 'WORKOUTS')], under: when };
  }
}

export function hoursLabel(minutes: number): string {
  return `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, '0')}`;
}

export function measureLabel(key: RecapMeasure['key'], n: number): string {
  return key === 'minutes' ? hoursLabel(n) : n.toLocaleString(DATE_LOCALE);
}

// What a screen reader says for a page: the pages are drawings.
export function pageSummary(page: RecapPage, month: RecapMonth): string {
  switch (page.key) {
    case 'title':
      return page.words.length > 1 ? `${titleText(month)}: ${page.words.join(' ').toLowerCase()}` : titleText(month);
    case 'part': {
      const { big, under } = partText(page, month);
      return `${big.toLowerCase()}. ${under}`;
    }
    case 'lastYear': {
      const [before, after] = lastYearText(page, month);
      return `${page.then} ${before}, ${page.now} ${after}`;
    }
    case 'firsts':
      return `${page.exercises.length} ${firstsText(page).join(' ')}`;
    case 'run':
      return runText(page).join(' ');
    case 'photo':
      return `Your photo from ${monthDay(new Date(page.startTime))}`;
    case 'goal': {
      const { big, under } = goalText(page.goal, month, page.measures.length);
      return `${big.join(' ').toLowerCase()} ${under}`;
    }
  }
}
