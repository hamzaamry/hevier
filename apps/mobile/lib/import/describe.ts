import { SHOWN_SKIPPED_ROWS } from '@/constants/hevyCsv';
import type { NoNumbersRow, SkippedRow } from '@/types/import';

// One line per skipped row, the first few only.
export function describeSkipped(skipped: SkippedRow[], shown = SHOWN_SKIPPED_ROWS): string[] {
  const lines = skipped.slice(0, shown).map(({ row, reason }) => `  row ${row}: ${reason}`);
  if (skipped.length > shown) lines.push(`  ...and ${skipped.length - shown} more`);
  return lines;
}

// Says how many rows had no numbers, and which exercises they were.
export function describeNoNumbers(noNumbers: NoNumbersRow[]): string {
  const exercises = [...new Set(noNumbers.map(({ exerciseName }) => exerciseName))].join(', ');
  return `${noNumbers.length} rows had no numbers and were left out (${exercises}).`;
}

// What was wrong with a file: how many of its rows could not be used.
export function describeCounts(total: number, readable: number, skipped: number): string {
  if (total === 0) return 'the CSV has no rows';
  if (readable === 0) return 'no row has weight, reps, time or distance';
  return `${skipped} of ${readable} rows skipped`;
}
