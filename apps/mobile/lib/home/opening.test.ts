import { beforeEach, expect, it, vi } from 'vitest';

import { MS_PER_HOUR } from '@/constants/time';

beforeEach(() => {
  vi.resetModules();
});

it('plays on start, after an hour away and after a saved workout, not in between', async () => {
  const { shouldPlay } = await import('./opening');
  expect(shouldPlay(78, 0)).toBe(true);
  expect(shouldPlay(78, 0)).toBe(false);
  expect(shouldPlay(78, MS_PER_HOUR - 1)).toBe(false);
  expect(shouldPlay(78, MS_PER_HOUR)).toBe(true);
  expect(shouldPlay(79, 0)).toBe(true);
  expect(shouldPlay(78, 0)).toBe(false); // one deleted
});

it('starts finished when the launch screen played, then replays as usual', async () => {
  const { markLaunchPlayed, shouldPlay } = await import('./opening');
  markLaunchPlayed();
  expect(shouldPlay(78, 0)).toBe(false);
  expect(shouldPlay(79, 0)).toBe(true);
});
