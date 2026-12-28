import { getWorkoutCards } from '@/db/feed/cards';
import { getPerHand } from '@/db/perHand/perHand';
import { getUnitSettings } from '@/db/weightUnits/weightUnits';
import { exerciseUnit, shownWeight } from '@/lib/format/weightUnit';
import { buildOpener } from '@/lib/home/opener';
import type { Opener } from '@/types/home';

// Home's sentence and line. Home and the launch screen both ask here; the history behind it
// is read once (getWorkoutCards).
export async function loadOpener(now: Date): Promise<Opener> {
  const [cards, units, perHand] = await Promise.all([getWorkoutCards(), getUnitSettings(), getPerHand()]);
  const each = new Set(perHand.on);
  return buildOpener(cards, now, (id, kg) => {
    const unit = exerciseUnit(id, units);
    const weight = shownWeight(kg, each.has(id), unit);
    return String(unit === 'lb' ? Math.round(weight) : weight); // weights logged in kg turn into 110.23 lb
  });
}
