// The row of each dot (0 at the bottom) when values closer than `width` can't sit side by side.
export function pileUp(values: number[], width: number): number[] {
  const rows: number[] = [];
  values.forEach((value, i) => {
    const taken = rows.filter((_, k) => k < i && Math.abs(values[k] - value) < width);
    let row = 0;
    while (taken.includes(row)) row++;
    rows.push(row);
  });
  return rows;
}
