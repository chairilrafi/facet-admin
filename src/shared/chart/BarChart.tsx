import * as React from "react";
import type { Point } from "@/shared/chart/geometry";
import { formatCompact, niceTicks, scaleLinear } from "@/shared/chart/geometry";

export function BarChart({
  data,
  height = 180,
  color = "var(--chart-1)",
  formatValue = formatCompact,
  horizontal = false,
}: {
  data: Point[];
  height?: number;
  color?: string;
  formatValue?: (value: number) => string;
  horizontal?: boolean;
}) {
  const wrapRef = React.useRef<HTMLDivElement>(null);
  const [width, setWidth] = React.useState(640);
  const [hover, setHover] = React.useState<number | null>(null);

  React.useEffect(() => {
    const el = wrapRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(([entry]) => setWidth(Math.max(240, entry.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const values = data.map((d) => d.value);
  const max = values.length ? Math.max(...values) : 1;
  const ticks = niceTicks(0, max, 4);
  const top = ticks[ticks.length - 1] || 1;

  if (horizontal) {
    const rowH = 26;
    const chartH = Math.max(24, data.length * rowH);
    const labelW = 84;
    const trackW = width - labelW - 48;
    return (
      <div ref={wrapRef} className="w-full">
        <svg width={width} height={chartH} role="img" aria-label="Grafik batang">
          {data.map((d, i) => {
            const w = Math.max(2, (d.value / top) * trackW);
            const y = i * rowH + 5;
            return (
              <g key={d.label} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
                <text
                  x={labelW - 8}
                  y={y + 12}
                  textAnchor="end"
                  fontSize={10}
                  fill="var(--chart-axis)"
                >
                  {d.label}
                </text>
                <rect x={labelW} y={y} width={trackW} height={14} rx={4} fill="var(--chart-grid)" />
                <rect
                  x={labelW}
                  y={y}
                  width={w}
                  height={14}
                  rx={4}
                  fill={color}
                  fillOpacity={hover === null || hover === i ? 1 : 0.45}
                />
                <text
                  x={labelW + w + 6}
                  y={y + 11}
                  fontSize={9.5}
                  fill="var(--chart-axis)"
                  className="font-tabular"
                >
                  {formatValue(d.value)}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    );
  }

  const padL = 42;
  const padR = 10;
  const padT = 10;
  const padB = 22;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;
  const y = scaleLinear([0, top], [padT + plotH, padT]);
  const slot = plotW / Math.max(1, data.length);
  const barW = Math.max(4, Math.min(28, slot * 0.6));

  return (
    <div ref={wrapRef} className="w-full">
      <svg
        width={width}
        height={height}
        role="img"
        aria-label="Grafik batang"
        onMouseLeave={() => setHover(null)}
      >
        {ticks.map((t) => (
          <g key={t}>
            <line
              x1={padL}
              x2={width - padR}
              y1={y(t)}
              y2={y(t)}
              stroke="var(--chart-grid)"
              strokeWidth={1}
            />
            <text x={padL - 6} y={y(t) + 3} textAnchor="end" fontSize={9} fill="var(--chart-axis)">
              {formatValue(t)}
            </text>
          </g>
        ))}
        {data.map((d, i) => {
          const cx = padL + slot * i + slot / 2;
          const h = padT + plotH - y(d.value);
          return (
            <g key={`${d.label}-${i}`} onMouseEnter={() => setHover(i)}>
              <rect
                x={padL + slot * i}
                y={padT}
                width={slot}
                height={plotH}
                fill={hover === i ? "var(--chart-grid)" : "transparent"}
              />
              <rect
                x={cx - barW / 2}
                y={y(d.value)}
                width={barW}
                height={Math.max(1, h)}
                rx={3}
                fill={color}
                fillOpacity={hover === null || hover === i ? 1 : 0.5}
              />
              <text x={cx} y={height - 6} textAnchor="middle" fontSize={9} fill="var(--chart-axis)">
                {d.label}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
