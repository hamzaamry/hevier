import { describe, expect, it } from 'vitest';

import { DEFAULT_REMINDERS } from '@/constants/defaults';
import type { BodyLog, Reminders } from '@/types/body';
import { MEASURE_KINDS } from '@/constants/body';
import { indexDays } from './day';
import { clockOf, measureText, measureTimes, nextLabel, reminderPlan, replyRows, weighTimes } from './reminders';

process.env.TZ = 'Europe/Paris';

const weigh = { on: true, days: [0, 1, 2, 3, 4, 5, 6], minutes: 480 };
const measure = { on: true, weeks: 2, day: 0, minutes: 480 };
const at = (time: string) => new Date(time);
const show = (times: Date[]) => times.map((t) => `${t.getMonth() + 1}/${t.getDate()} ${t.getHours()}:${t.getMinutes()}`);

const emptyLog: BodyLog = { entries: Object.fromEntries(MEASURE_KINDS.map((k) => [k, []])) as unknown as BodyLog['entries'], photos: [], tracked: ['weight', 'waist'] };
const iso = (time: string) => new Date(time).toISOString();
const log: BodyLog = {
  ...emptyLog,
  entries: { ...emptyLog.entries, weight: [{ id: 'w1', value: 71.5, loggedAt: iso('2026-12-20T08:00:00') }], waist: [{ id: 't1', value: 80.5, loggedAt: iso('2026-12-20T08:00:00') }] },
  photos: [
    { id: 'p1', pose: 'front', takenAt: iso('2026-12-20T08:00:00'), file: 'a.jpg' },
    { id: 'p2', pose: 'side', takenAt: iso('2026-12-20T08:00:00'), file: 'b.jpg' },
  ],
};

// 2026-12-30 is a Wednesday.
describe('weighTimes', () => {
  it('is every chosen day from today', () => {
    expect(show(weighTimes(weigh, null, at('2026-12-30T07:00:00'), 3))).toEqual(['12/30 8:0', '12/31 8:0', '1/1 8:0']);
    expect(show(weighTimes({ ...weigh, days: [1, 5] }, null, at('2026-12-30T07:00:00'), 3))).toEqual(['1/1 8:0', '1/4 8:0', '1/8 8:0']);
  });

  it('skips today once logged, or once past', () => {
    expect(show(weighTimes(weigh, '2026-12-30', at('2026-12-30T07:00:00'), 1))).toEqual(['12/31 8:0']);
    expect(show(weighTimes(weigh, '2026-12-29', at('2026-12-30T08:00:00'), 1))).toEqual(['12/31 8:0']);
  });

  it('keeps its hour over a clock change', () => {
    expect(show(weighTimes(weigh, null, at('2027-03-27T09:00:00'), 2))).toEqual(['3/28 8:0', '3/29 8:0']);
  });

  it('is nothing when off, or without a day', () => {
    expect(weighTimes({ ...weigh, on: false }, null, at('2026-12-30T07:00:00'), 3)).toEqual([]);
    expect(weighTimes({ ...weigh, days: [] }, null, at('2026-12-30T07:00:00'), 3)).toEqual([]);
  });
});

describe('measureTimes', () => {
  const now = at('2026-12-30T10:00:00');

  it('comes on the chosen day, the weeks after the last time', () => {
    expect(show(measureTimes(measure, '2026-12-27', now, 1))).toEqual(['1/10 8:0']);
    expect(show(measureTimes({ ...measure, weeks: 4 }, '2026-12-27', now, 1))).toEqual(['1/24 8:0']);
  });

  it('measuring a day or two late does not push it a week further', () => {
    expect(show(measureTimes(measure, '2026-12-29', now, 1))).toEqual(['1/10 8:0']);
  });

  it('comes back each week until it is done', () => {
    expect(show(measureTimes(measure, '2026-11-29', now, 3))).toEqual(['1/3 8:0', '1/10 8:0', '1/17 8:0']);
    expect(show(measureTimes(measure, null, now, 1))).toEqual(['1/3 8:0']);
  });

  it('puts "Tomorrow instead" in its place', () => {
    const later = at('2027-01-04T08:00:00');
    expect(show(measureTimes(measure, '2026-11-29', at('2027-01-03T09:00:00'), 2, later))).toEqual(['1/4 8:0', '1/10 8:0']);
    expect(show(measureTimes(measure, '2027-01-03', at('2027-01-03T20:00:00'), 1, later))).toEqual(['1/17 8:0']);
  });
});

describe('what they say', () => {
  it('the measures of the last day that had some', () => {
    expect(measureText(indexDays(log), 'kg', at('2026-12-30T08:00:00'))).toBe('Last time: waist 80.5 cm, 2 photos, Dec 20');
    expect(measureText(indexDays(emptyLog), 'kg', at('2026-12-30T08:00:00'))).toBe('Your first ones, to compare with later');
  });

  it('when the next one is', () => {
    const now = at('2026-12-30T07:00:00');
    expect(nextLabel(at('2026-12-30T08:00:00'), now)).toBe('today, 8:00 AM');
    expect(nextLabel(at('2026-12-31T08:00:00'), now)).toBe('tomorrow, 8:00 AM');
    expect(nextLabel(at('2027-01-03T20:30:00'), now)).toBe('Sunday, Jan 3, 8:30 PM');
  });

  it('a time of day', () => {
    expect([clockOf(480), clockOf(0), clockOf(1290)]).toEqual(['8:00 AM', '12:00 AM', '9:30 PM']);
  });
});

describe('reminderPlan', () => {
  const both: Reminders = { weigh, measure };

  it('hands the phone the times, the words and the last weight in the unit shown', () => {
    const plan = reminderPlan(both, log, 'kg', at('2026-12-30T07:00:00'), null);
    expect(plan.last).toEqual({ value: 71.5, day: '2026-12-20' });
    expect([plan.unit, plan.min, plan.max]).toEqual(['kg', 20, 400]);
    expect(plan.items[0]).toEqual({ kind: 'weigh', at: '2026-12-30T08:00' });
    expect(plan.items.find((i) => i.kind === 'measure')).toEqual({
      kind: 'measure',
      at: '2027-01-03T08:00',
      text: 'Last time: waist 80.5 cm, 2 photos, Dec 20',
    });
    const times = plan.items.map((i) => i.at);
    expect(times).toEqual([...times].sort((a, b) => a.localeCompare(b)));
  });

  it("still holds today's reminder just after its time, for an alarm that is late", () => {
    const plan = reminderPlan(both, log, 'kg', at('2026-12-30T08:01:00'), null);
    expect(plan.items[0].at).toBe('2026-12-30T08:00');
  });

  it('still holds the measures put off to today, until they are done', () => {
    const later = at('2027-01-04T08:00:00');
    const measures = (l: BodyLog) => reminderPlan({ ...both, weigh: { ...weigh, on: false } }, l, 'kg', at('2027-01-04T12:00:00'), later).items.map((i) => i.at);
    expect(measures(log)[0]).toBe('2027-01-04T08:00');
    const done = { ...log, entries: { ...log.entries, waist: [{ id: 't2', value: 80, loggedAt: iso('2027-01-04T11:00:00') }] } };
    expect(measures(done)[0]).toBe('2027-01-17T08:00');
  });

  it('is empty when both are off', () => {
    expect(reminderPlan(DEFAULT_REMINDERS, log, 'lb', at('2026-12-30T07:00:00'), null).items).toEqual([]);
  });
});

describe('replyRows', () => {
  it('saves a typed weight at its time, in kg', () => {
    const { remove, add } = replyRows(indexDays(log), { value: 160, unit: 'lb', at: at('2026-12-31T08:02:00').getTime() });
    expect(remove).toEqual([]);
    expect(add).toEqual([{ kind: 'weight', value: 72.574779, at: iso('2026-12-31T08:02:00') }]);
  });

  it('takes the place of a weight of the same day', () => {
    const { remove, add } = replyRows(indexDays(log), { value: 72, unit: 'kg', at: at('2026-12-20T09:00:00').getTime() });
    expect(remove.map((r) => r.id)).toEqual(['w1']);
    expect(add).toEqual([{ kind: 'weight', value: 72, at: iso('2026-12-20T09:00:00') }]);
  });

  it('leaves a weight logged after it', () => {
    expect(replyRows(indexDays(log), { value: 72, unit: 'kg', at: at('2026-12-20T07:00:00').getTime() })).toEqual({ remove: [], add: [] });
  });
});
