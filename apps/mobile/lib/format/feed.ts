import { MS_PER_MINUTE } from '@/constants/time';
import { daysBetween, startOfDay } from '@/lib/date';
import { plural } from '@/lib/format/text';
import { volumeLabel } from '@/lib/format/weight';
import type { WeightUnit } from '@/lib/format/weightUnit';
import { shortDate } from '@/lib/format/date';
import type { WorkoutCardData } from '@/types/feed';

// The workout cards' labels: when it was, and how long it took.

// "3 hours ago", "Yesterday", "Oct 6", "Oct 6, 2025": the card's time line.
export function timeAgo(iso: string, now = new Date()): string {
  const t = new Date(iso);
  const minutes = Math.floor((now.getTime() - t.getTime()) / MS_PER_MINUTE);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes} ${plural(minutes, 'minute')} ago`;
  const hours = Math.floor(minutes / 60);
  if (t >= startOfDay(now)) return `${hours} ${plural(hours, 'hour')} ago`;
  const startOfYesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
  if (t >= startOfYesterday) return 'Yesterday';
  return shortDate(t, now);
}

// "Today", "Yesterday", "Oct 6": Home's rows and the Profile's cards.
export function dayLabel(iso: string, now = new Date()): string {
  const t = new Date(iso);
  if (t >= new Date(now.getFullYear(), now.getMonth(), now.getDate())) return 'Today';
  return timeAgo(iso, now);
}

// "Today", "Yesterday", "8 days ago", then the date after a month: the routine cards.
export function daysAgo(iso: string, now = new Date()): string {
  const days = daysBetween(Date.parse(iso), now.getTime());
  if (days < 1) return 'Today';
  if (days === 1) return 'Yesterday';
  return days <= 30 ? `${days} days ago` : shortDate(new Date(iso), now);
}

// "1 h 5 min", "45 min", "2 h": how long a routine usually takes.
export function minutesLabel(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  return [hours && `${hours} h`, minutes % 60 && `${minutes % 60} min`].filter(Boolean).join(' ');
}

// "1h 9min", "45min"
export function durationLabel(seconds: number): string {
  const minutes = Math.round(seconds / 60);
  return minutes >= 60 ? `${Math.floor(minutes / 60)}h ${minutes % 60}min` : `${minutes}min`;
}

// "Yesterday · 1h 19min · 9,812 kg · 2 records", without what a workout doesn't have.
export function workoutInfo(
  w: Pick<WorkoutCardData, 'durationSeconds' | 'volumeKg' | 'records'>,
  when: string,
  unit: WeightUnit
): string {
  const parts = [when];
  if (Math.round(w.durationSeconds / 60) > 0) parts.push(durationLabel(w.durationSeconds));
  if (w.volumeKg > 0) parts.push(volumeLabel(w.volumeKg, unit));
  if (w.records > 0) parts.push(`${w.records} ${plural(w.records, 'record')}`);
  return parts.join(' · ');
}
