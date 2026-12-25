import { scaleLinear } from "@/shared/chart/geometry";

export function Sparkline({
  data,
  width = 80,
  height = 30,
  stroke = "var(--chart-1)",
  fill = true,
  className,
}: {
  data: number[];
  width?: number;
  height?: number;
  stroke?: string;
  fill?: boolean;
  className?: string;
}) {
  if (data.length < 2) return null;
  const pad = 3;
  const x = scaleLinear([0, data.length - 1], [pad, width - pad]);
  const max = Math.max(...data);
  const min = Math.min(...data);
  const y = scaleLinear([min, max], [height - pad, pad]);

  const line = data
    .map((v, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)},${y(v).toFixed(1)}`)
    .join(" ");
  const area = `${line} L${x(data.length - 1).toFixed(1)},${height} L${x(0).toFixed(1)},${height} Z`;

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      className={className}
      aria-hidden="true"
    >
      {fill ? <path d={area} fill={stroke} fillOpacity={0.1} /> : null}
      <path
        d={line}
        fill="none"
        stroke={stroke}
        strokeWidth={1.5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
