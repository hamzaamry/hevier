import { SESSION_WORDS, WEEKDAYS_FULL } from '@/constants/afterWorkout';
import { timeLabel } from '@/lib/format/date';
import { plural } from '@/lib/format/text';
import { volumeLabel } from '@/lib/format/weight';
import type { WeightUnit } from '@/lib/format/weightUnit';
import type { Poster } from '@/types/afterWorkout';
import { posterName } from './text';

// What a screen reader says for a poster: the posters are drawings.
export function posterSummary(p: Poster, unit: WeightUnit): string {
  const kg = (n: number) => volumeLabel(n, unit);
  switch (p.key) {
    case 'smash':
      return `New best total: ${kg(p.newKg)}. The old one was ${kg(p.oldKg)}.`;
    case 'flames':
      return p.best ? `Best ${SESSION_WORDS[p.kind].toLowerCase()} session ever` : `Records on several lifts today`;
    case 'cover':
      return `${SESSION_WORDS[p.kind].toLowerCase()} session done`;
    case 'records':
      return `Records: ${p.records.map((r) => posterName(r.name).toLowerCase()).join(', ')}`;
    case 'youVsYou':
      return `Heavier than in ${p.month}: ${p.lifts.map((l) => posterName(l.name).toLowerCase()).join(', ')}`;
    case 'ribbon':
      return `${posterName(p.lift.name).toLowerCase()} has grown since ${p.month}`;
    case 'dark':
      return `Started at ${timeLabel(new Date(p.startTime))}, lifted ${kg(p.volumeKg)}`;
    case 'tally':
      return `${p.reps} ${plural(p.reps, 'rep')}`;
    case 'tonnage':
      return `${kg(p.totalKg)} lifted in all`;
    case 'lead':
      return `Went past your last session at set ${p.set} of ${p.sets}`;
    case 'strongestDay':
      return `${WEEKDAYS_FULL[p.weekday].toLowerCase()} is your strongest day, ${kg(p.averageKg)} on average`;
    case 'end':
      return 'Workout done';
  }
}
