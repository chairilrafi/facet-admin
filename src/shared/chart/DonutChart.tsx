import { formatCompact } from "@/shared/chart/geometry";

export interface DonutSlice {
  label: string;
  value: number;
  color?: string;
}

export function DonutChart({
  slices,
  size = 160,
  thickness = 18,
  centerLabel,
  centerValue,
}: {
  slices: DonutSlice[];
  size?: number;
  thickness?: number;
  centerLabel?: string;
  centerValue?: string;
}) {
  const total = slices.reduce((s, x) => s + x.value, 0);
  const radius = (size - thickness) / 2;
  const circumference = 2 * Math.PI * radius;
  const cx = size / 2;
  const cy = size / 2;

  let offset = 0;

  return (
    <div className="flex items-center gap-4">
      <svg width={size} height={size} role="img" aria-label="Grafik donat" className="shrink-0">
        <g transform={`rotate(-90 ${cx} ${cy})`}>
          <circle
            cx={cx}
            cy={cy}
            r={radius}
            fill="none"
            stroke="var(--chart-grid)"
            strokeWidth={thickness}
          />
          {slices.map((s, i) => {
            const frac = total > 0 ? s.value / total : 0;
            const dash = frac * circumference;
            const el = (
              <circle
                key={s.label}
                cx={cx}
                cy={cy}
                r={radius}
                fill="none"
                stroke={s.color ?? `var(--chart-${Math.min(i + 1, 4)})`}
                strokeWidth={thickness}
                strokeDasharray={`${dash} ${circumference - dash}`}
                strokeDashoffset={-offset}
                strokeLinecap="butt"
              />
            );
            offset += dash;
            return el;
          })}
        </g>
        {centerValue ? (
          <>
            <text
              x={cx}
              y={cy - 1}
              textAnchor="middle"
              fontSize={19}
              fontWeight={600}
              fill="var(--fg)"
              className="font-display"
            >
              {centerValue}
            </text>
            {centerLabel ? (
              <text x={cx} y={cy + 14} textAnchor="middle" fontSize={9} fill="var(--chart-axis)">
                {centerLabel}
              </text>
            ) : null}
          </>
        ) : null}
      </svg>

      <ul className="flex flex-col gap-2">
        {slices.map((s, i) => (
          <li key={s.label} className="flex items-center gap-2 text-[11px] text-muted">
            <span
              className="h-2 w-2 shrink-0 rounded-[2px]"
              style={{ background: s.color ?? `var(--chart-${Math.min(i + 1, 4)})` }}
            />
            <span className="text-fg">{s.label}</span>
            <span className="font-tabular">{formatCompact(s.value)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
