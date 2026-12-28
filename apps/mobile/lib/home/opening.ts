import { MS_PER_HOUR } from '@/constants/time';

let launchPlayed = false;
let lastCount: number | null = null; // workouts, the last time Home was read

// For the launch screen, also when it is skipped: Home starts on its finished picture.
export function markLaunchPlayed(): void {
  launchPlayed = true;
}

export function wasLaunchPlayed(): boolean {
  return launchPlayed;
}

// Resolves once Home has something to show: the launch screen lands on it.
let shown: () => void;
export const homeShown = new Promise<void>((resolve) => (shown = resolve));
export const markHomeShown = () => shown();

// Whether Home's opening plays now: on app start, after an hour away, or with a new workout.
export function shouldPlay(workouts: number, awayMs: number): boolean {
  const play = lastCount === null ? !launchPlayed : awayMs >= MS_PER_HOUR || workouts > lastCount;
  lastCount = workouts;
  return play;
}
