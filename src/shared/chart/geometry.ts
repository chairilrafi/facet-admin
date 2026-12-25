export interface Point {
  label: string;
  value: number;
}

export function extent(values: number[]): [number, number] {
  if (values.length === 0) return [0, 1];
  let min = values[0];
  let max = values[0];
  for (const v of values) {
    if (v < min) min = v;
    if (v > max) max = v;
  }
  if (min === max) return [min, min + 1];
  return [min, max];
}

export function niceTicks(min: number, max: number, count = 4): number[] {
  const span = max - min || 1;
  const rawStep = span / count;
  const mag = 10 ** Math.floor(Math.log10(rawStep));
  const norm = rawStep / mag;
  const step = (norm >= 5 ? 5 : norm >= 2 ? 2 : 1) * mag;
  const start = Math.floor(min / step) * step;
  const ticks: number[] = [];
  for (let v = start; v <= max + step * 0.5; v += step) ticks.push(Number(v.toFixed(6)));
  return ticks;
}

/** Skala linear dari domain nilai → rentang piksel SVG. */
export function scaleLinear(domain: [number, number], range: [number, number]) {
  const [d0, d1] = domain;
  const [r0, r1] = range;
  const span = d1 - d0 || 1;
  return (value: number) => r0 + ((value - d0) / span) * (r1 - r0);
}

/** Buat path polyline dari deret data. */
export function linePath(
  points: Point[],
  x: (i: number) => number,
  y: (value: number) => number,
): string {
  return points
    .map((p, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(2)},${y(p.value).toFixed(2)}`)
    .join(" ");
}

/**
 * Buat path kurva halus (monotone cubic Bezier / Catmull-Rom terklip) agar
 * grafik garis mengalir lembut tanpa overshoot di luar rentang nilai.
 */
export function smoothLinePath(
  points: Point[],
  x: (i: number) => number,
  y: (value: number) => number,
): string {
  if (points.length === 0) return "";
  if (points.length === 1) return `M${x(0).toFixed(2)},${y(points[0].value).toFixed(2)}`;
  if (points.length === 2) return linePath(points, x, y);

  const xs = points.map((_, i) => x(i));
  const ys = points.map((p) => y(p.value));
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);

  const clampY = (v: number) => Math.max(minY, Math.min(maxY, v));
  const parts: string[] = [`M${xs[0].toFixed(2)},${ys[0].toFixed(2)}`];

  for (let i = 0; i < points.length - 1; i += 1) {
    const p0x = xs[Math.max(0, i - 1)];
    const p0y = ys[Math.max(0, i - 1)];
    const p1x = xs[i];
    const p1y = ys[i];
    const p2x = xs[i + 1];
    const p2y = ys[i + 1];
    const p3x = xs[Math.min(points.length - 1, i + 2)];
    const p3y = ys[Math.min(points.length - 1, i + 2)];

    const cp1x = p1x + (p2x - p0x) / 6;
    const cp1y = clampY(p1y + (p2y - p0y) / 6);
    const cp2x = p2x - (p3x - p1x) / 6;
    const cp2y = clampY(p2y - (p3y - p1y) / 6);

    parts.push(
      `C${cp1x.toFixed(2)},${cp1y.toFixed(2)} ${cp2x.toFixed(2)},${cp2y.toFixed(2)} ${p2x.toFixed(2)},${p2y.toFixed(2)}`,
    );
  }
  return parts.join(" ");
}

export function areaPath(
  base: string,
  points: Point[],
  x: (i: number) => number,
  bottom: number,
): string {
  const lastX = x(points.length - 1).toFixed(2);
  const firstX = x(0).toFixed(2);
  return `${base} L${lastX},${bottom} L${firstX},${bottom} Z`;
}

export function formatCompact(n: number): string {
  const abs = Math.abs(n);
  if (abs >= 1_000_000_000) return `${(n / 1_000_000_000).toFixed(1)}M`;
  if (abs >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}jt`;
  if (abs >= 1_000) return `${(n / 1_000).toFixed(abs >= 10_000 ? 0 : 1)}rb`;
  return String(n);
}
