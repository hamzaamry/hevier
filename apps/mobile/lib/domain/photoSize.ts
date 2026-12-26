// The resize that brings the longest side down to `max`; null when it already fits.
export function shrinkTo(max: number, width: number, height: number): { width: number } | { height: number } | null {
  if (Math.max(width, height) <= max) return null;
  return width >= height ? { width: max } : { height: max };
}
