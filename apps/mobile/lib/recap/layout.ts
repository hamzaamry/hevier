// How the recap's drawings fit on the 360-wide stage.

const SHAPE = 0.68; // a square's height, of its width

// The biggest squares that fit `count` of them: five a row, then more.
export function squareGrid(count: number, width: number, room: number): { width: number; height: number; gap: number } {
  for (let across = 5; ; across++) {
    const gap = across > 10 ? 3 : 5;
    // A hair less, so rounding never pushes the last one to the next row.
    const square = (width - (across - 1) * gap) / across - 0.05;
    const rows = Math.ceil(count / across);
    if (across === 30 || rows * (square * SHAPE + gap) - gap <= room) return { width: square, height: square * SHAPE, gap };
  }
}

// The dates of a run: two a row, as big as they fit.
export function dateSize(count: number, room: number): { size: number; row: number } {
  const row = Math.min(210, room / Math.ceil(count / 2));
  return { size: Math.min(238, (row - 14) / 0.7), row };
}

// Exercise pictures, square: the fewest a row (so the biggest) that all fit.
export function pictureGrid(count: number, width: number, room: number): { across: number; size: number } {
  for (let across = 1; ; across++) {
    // Whole numbers, so rounding never pushes one to the next row.
    const size = Math.floor(width / across);
    if (across === 8 || Math.ceil(count / across) * size <= room) return { across, size };
  }
}
