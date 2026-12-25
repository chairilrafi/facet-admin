export function BarMeter({
  value,
  max = 100,
  label,
  showValue = true,
  tone = "primary",
}: {
  value: number;
  max?: number;
  label?: string;
  showValue?: boolean;
  tone?: "primary" | "ok" | "warn";
}) {
  const pct = Math.max(0, Math.min(100, max > 0 ? (value / max) * 100 : 0));
  const color =
    tone === "ok"
      ? "var(--status-ok-fg)"
      : tone === "warn"
        ? "var(--status-warn-fg)"
        : "var(--primary)";

  return (
    <div className="flex flex-col gap-1">
      {label || showValue ? (
        <div className="flex items-center justify-between text-[11px]">
          {label ? <span className="text-muted">{label}</span> : <span />}
          {showValue ? (
            <span className="font-tabular text-fg">
              {value}
              {max === 100 ? "%" : ` / ${max}`}
            </span>
          ) : null}
        </div>
      ) : null}
      <div className="h-1.5 w-full overflow-hidden rounded-[var(--pill-radius)] bg-hairline-soft">
        <div
          className="h-full rounded-[var(--pill-radius)] transition-[width] duration-500 ease-soft"
          style={{ width: `${pct}%`, background: color }}
        />
      </div>
    </div>
  );
}
