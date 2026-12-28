import type { StartFlight } from '@/types/workout';

// Where the tapped routine card was, for Log Workout to open out of it. Taken
// once: coming back to a running workout opens it the normal way.
let flight: StartFlight | null = null;

export function setFlight(next: StartFlight | null) {
  flight = next;
}

export function takeFlight(): StartFlight | null {
  const taken = flight;
  flight = null;
  return taken;
}
