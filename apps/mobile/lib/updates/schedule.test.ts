import { describe, expect, it } from 'vitest';

import { CHECK_INTERVAL_MS } from '@/constants/updates';
import { isCheckDue, shouldCheckNow } from './schedule';

const now = 1_800_000_000_000;

describe('isCheckDue', () => {
  it('is due when it has never run', () => {
    expect(isCheckDue(null, now)).toBe(true);
  });

  it('is not due an hour after the last check', () => {
    expect(isCheckDue(now - 3_600_000, now)).toBe(false);
  });

  it('is due a day after the last check', () => {
    expect(isCheckDue(now - CHECK_INTERVAL_MS, now)).toBe(true);
  });

  it('is due when the phone clock was set back', () => {
    expect(isCheckDue(now + 60_000, now)).toBe(true);
  });
});

describe('shouldCheckNow', () => {
  const ready = { dev: false, phase: 'idle', autoOn: true, lastCheckMs: null, now, workoutActive: false, onboarding: false };

  it('checks when everything allows it', () => {
    expect(shouldCheckNow(ready)).toBe(true);
  });

  it.each([
    ['in a development build', { dev: true }],
    ['while an update is offered, downloading or ready', { phase: 'downloading' }],
    ['when the switch in Settings is off', { autoOn: false }],
    ['less than a day after the last check', { lastCheckMs: now - 3_600_000 }],
    ['during a workout', { workoutActive: true }],
    ['during the first-launch questions', { onboarding: true }],
  ])('does not check %s', (_name, change) => {
    expect(shouldCheckNow({ ...ready, ...change })).toBe(false);
  });
});
