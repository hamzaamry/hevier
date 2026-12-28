import { expect, it } from 'vitest';
import { setFlight, takeFlight } from './startFlight';

const flight = { card: { x: 16, y: 300, width: 379, height: 148 }, pictures: [{ x: 32, y: 390 }] };

it('plays a start once', () => {
  setFlight(flight);
  expect(takeFlight()).toBe(flight);
  expect(takeFlight()).toBeNull();
});

it('forgets the last start when the next one has nothing to show', () => {
  setFlight(flight);
  setFlight(null);
  expect(takeFlight()).toBeNull();
});
