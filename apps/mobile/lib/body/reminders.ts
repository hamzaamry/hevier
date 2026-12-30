import { MEASURE_KINDS, REMINDER_LIMITS } from '@/constants/body';
import { DAYS_PER_WEEK } from '@/constants/time';
import { dateOfDayKey, dayKey, daysBetween, startOfDay } from '@/lib/date';
import { measureLabel, measureRange, measureUnit, shownMeasure, storedMeasure } from '@/lib/domain/measures';
import { MEASURE_LABELS } from '@/constants/labels';
import { monthDay, shortDate, timeLabel, weekdayLong } from '@/lib/format/date';
import type { WeightUnit } from '@/lib/format/weightUnit';
import type { BodyLog, BodyRow, MeasureReminder, NewBodyRow, ReminderPlan, Reminders, WeighReminder, WeightReply } from '@/types/body';
import { daysOf, entryRow, heldBy, indexDays, readingsOf, shownOf, type DayIndex } from './day';

// When the reminders of Settings → Reminders come, and what they say.

// A calendar day and a time of day, so a clock change doesn't move it.
const onDay = (from: Date, days: number, minutes: number) => new Date(from.getFullYear(), from.getMonth(), from.getDate() + days, 0, minutes);

// The next `count` times after `now`. `lastDay`: the last day with a weight.
export function weighTimes({ on, days, minutes }: WeighReminder, lastDay: string | null, now: Date, count: number): Date[] {
  const times: Date[] = [];
  if (!on || days.length === 0) return times;
  for (let i = 0; times.length < count; i++) {
    const at = onDay(now, i, minutes);
    if (at > now && days.includes(at.getDay()) && dayKey(at) !== lastDay) times.push(at);
  }
  return times;
}

// Due `weeks` after the last time, then every week until it is done. `later`: "Tomorrow instead" was tapped.
export function measureTimes({ on, weeks, day, minutes }: MeasureReminder, lastDay: string | null, now: Date, count: number, later: Date | null = null): Date[] {
  const times: Date[] = [];
  if (!on) return times;
  const due = lastDay && onDay(dateOfDayKey(lastDay), weeks * DAYS_PER_WEEK - REMINDER_LIMITS.earlyDays, 0);
  for (let i = 0; times.length < count; i++) {
    const at = onDay(now, i, minutes);
    if (at > now && at.getDay() === day && (!due || at >= due)) times.push(at);
  }
  if (later && later > now && (!lastDay || lastDay < dayKey(onDay(later, -1, 0)))) times.unshift(later);
  return times.sort((a, b) => a.getTime() - b.getTime()).slice(0, count);
}

const lastMeasured = (index: DayIndex) => [...daysOf(index, 'tape'), ...daysOf(index, 'photos')].sort((a, b) => a.localeCompare(b)).pop() ?? null;

// "Last time: waist 85.5 cm, 3 photos, Nov 29"
export function measureText(index: DayIndex, appUnit: WeightUnit, now: Date): string {
  const day = lastMeasured(index);
  if (!day) return 'Your first ones, to compare with later';
  const [tape] = MEASURE_KINDS.flatMap((kind) => {
    const entry = kind !== 'weight' && shownOf(index, day).entries[kind];
    return entry ? [`${MEASURE_LABELS[kind].toLowerCase()} ${measureLabel(entry.value, measureUnit(kind, appUnit))}`] : [];
  });
  const photos = heldBy(index.get(day), 'photos');
  return `Last time: ${[tape, photos > 0 && `${photos} ${photos === 1 ? 'photo' : 'photos'}`, shortDate(dateOfDayKey(day), now)].filter(Boolean).join(', ')}`;
}

// "2027-01-13T08:00": with no time zone, so 8:00 stays 8:00 on a trip.
const localTime = (at: Date) => `${dayKey(at)}T${String(at.getHours()).padStart(2, '0')}:${String(at.getMinutes()).padStart(2, '0')}`;

// "8:00 AM"
export const clockOf = (minutes: number) => timeLabel(onDay(new Date(2000, 0, 1), 0, minutes));

// "tomorrow, 8:00 AM"
export function nextLabel(at: Date, now: Date): string {
  const days = daysBetween(startOfDay(now).getTime(), startOfDay(at).getTime());
  const day = days === 0 ? 'today' : days === 1 ? 'tomorrow' : `${weekdayLong(at)}, ${monthDay(at)}`;
  return `${day}, ${timeLabel(at)}`;
}

// The next time of each, or none.
export function nextReminders(reminders: Reminders, log: BodyLog, now: Date, later: Date | null): { weigh?: Date; measure?: Date } {
  const index = indexDays(log);
  return {
    weigh: weighTimes(reminders.weigh, daysOf(index, 'scale').pop() ?? null, now, 1)[0],
    measure: measureTimes(reminders.measure, lastMeasured(index), now, 1, later)[0],
  };
}

export function reminderPlan(reminders: Reminders, log: BodyLog, appUnit: WeightUnit, now: Date, later: Date | null): ReminderPlan {
  const index = indexDays(log);
  // From midnight: the alarm of today can be a few minutes late. The phone knows what it has shown.
  const since = new Date(startOfDay(now).getTime() - 1);
  const last = readingsOf(index, 'weight').pop();
  const text = measureText(index, appUnit, now);
  return {
    items: [
      ...weighTimes(reminders.weigh, last?.day ?? null, since, REMINDER_LIMITS.weighIns).map((at) => ({ kind: 'weigh' as const, at: localTime(at) })),
      ...measureTimes(reminders.measure, lastMeasured(index), since, REMINDER_LIMITS.measures, later).map((at) => ({ kind: 'measure' as const, at: localTime(at), text })),
    ].sort((a, b) => a.at.localeCompare(b.at)),
    last: last ? { value: shownMeasure(last.value, appUnit), day: last.day } : null,
    unit: appUnit,
    ...measureRange('weight', appUnit),
  };
}

// The rows of a weight typed in the notification: over the one of that day, unless that one is newer.
export function replyRows(index: DayIndex, { value, unit, at }: WeightReply): { remove: BodyRow[]; add: NewBodyRow[] } {
  const when = new Date(at);
  const old = shownOf(index, dayKey(when)).entries.weight;
  if (old && new Date(old.loggedAt) > when) return { remove: [], add: [] };
  return { remove: old ? [entryRow('weight', old)] : [], add: [{ kind: 'weight', value: storedMeasure(value, unit), at: when.toISOString() }] };
}
