import { CHECK_INTERVAL_MS } from '@/constants/updates';

// Is an automatic update check due? Yes when none succeeded yet, a day has passed,
// or the last one is in the future (the phone clock was set back).
export function isCheckDue(lastCheckMs: number | null, now: number): boolean {
  return lastCheckMs === null || lastCheckMs > now || now - lastCheckMs >= CHECK_INTERVAL_MS;
}

export type CheckContext = {
  dev: boolean; // a development build reports the version in app.json, not a release's
  phase: string; // the update store's phase: only 'idle' has nothing in progress
  autoOn: boolean; // the "Check automatically" switch in Settings
  lastCheckMs: number | null;
  now: number;
  workoutActive: boolean; // a prompt would land between two sets
  onboarding: boolean; // the first-launch questions have not been answered yet
};

// Should the automatic update check run now? A skipped check is tried again when the
// app next comes back to the foreground.
export function shouldCheckNow(c: CheckContext): boolean {
  return (
    !c.dev && c.phase === 'idle' && c.autoOn && !c.workoutActive && !c.onboarding && isCheckDue(c.lastCheckMs, c.now)
  );
}
