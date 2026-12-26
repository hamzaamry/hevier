// A smooth line through evenly spaced values, `pad` away from every edge of the box.
export function sparkline(values: number[], width: number, height: number, pad: number): { line: string; area: string; last: [number, number] } | null {
  if (values.length < 2) return null;
  const min = Math.min(...values);
  const range = Math.max(...values) - min;
  const round = (n: number) => Number(n.toFixed(1));
  const points = values.map((v, i): [number, number] => [
    round(pad + ((width - 2 * pad) * i) / (values.length - 1)),
    round(range === 0 ? height / 2 : height - pad - ((v - min) / range) * (height - 2 * pad)),
  ]);
  // Flat at every value, so the curve never goes past one.
  const curves = points.slice(1).map(([x, y], i) => {
    const [fromX, fromY] = points[i];
    const middle = round((fromX + x) / 2);
    return `C${middle} ${fromY} ${middle} ${y} ${x} ${y}`;
  });
  const last = points[points.length - 1];
  const line = `M${points[0].join(' ')}${curves.join('')}`;
  return { line, area: `${line}L${last[0]} ${height}L${points[0][0]} ${height}Z`, last };
}
