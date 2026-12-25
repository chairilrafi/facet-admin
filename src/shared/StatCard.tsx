import type * as React from "react";
import { Sparkline } from "@/shared/chart/Sparkline";
import { IconTrendDown, IconTrendUp } from "@/shared/icons";

/**
 * Calm Crystal Stat Tile (global SSOT):
 * permukaan soft single-shadow + hairline 1px, icon chip 26×26,
 * angka besar tabular, serta micro-visual hidup opsional (dot matrix / mini bars).
 */
export function StatCard({
  label,
  value,
  unit,
  delta,
  hint,
  icon,
  progress,
  dots,
  bars,
  spark,
  tone = "default",
}: {
  label: string;
  value: React.ReactNode;
  unit?: string;
  delta?: { value: number; label?: string };
  hint?: string;
  /** Ikon garis tipis di dalam chip netral 26×26 pojok kanan atas. */
  icon?: React.ReactNode;
  /** Rasio jujur 0–100 untuk bar kalibrasi tipis di bawah kartu. */
  progress?: number;
  /** Matrix dot 2 baris (default 12 dot) untuk hitungan / rasio hidup. */
  dots?: { filled: number; total?: number; color?: string };
  /** 5 mini bar vertikal (nilai 0–100) untuk distribusi harga/nilai. */
  bars?: number[];
  spark?: number[];
  tone?: "default" | "primary";
}) {
  const up = (delta?.value ?? 0) >= 0;
  const pct =
    typeof progress === "number" && Number.isFinite(progress)
      ? Math.max(0, Math.min(100, progress))
      : null;

  const dotTotal = Math.max(1, Math.min(12, dots?.total ?? 12));
  const dotFilled = dots ? Math.max(0, Math.min(dotTotal, Math.round(dots.filled))) : 0;
  const dotColor = dots?.color ?? (tone === "primary" ? "var(--primary)" : "var(--accent)");

  return (
    <section
      className="relative flex min-h-[118px] flex-col justify-between overflow-hidden rounded-[var(--card-radius)] border border-hairline bg-elevated p-4"
      style={{ boxShadow: "var(--shadow-ambient)" }}
    >
      {/* Head: label + icon chip */}
      <div className="flex items-center justify-between gap-2">
        <span className="truncate text-[12.5px] font-medium text-muted">{label}</span>
        {icon ? (
          <span
            className={
              tone === "primary"
                ? "flex h-[26px] w-[26px] shrink-0 items-center justify-center rounded-[8px] bg-[var(--status-info-bg)] text-primary"
                : "flex h-[26px] w-[26px] shrink-0 items-center justify-center rounded-[8px] bg-hairline-soft text-muted"
            }
            aria-hidden="true"
          >
            {icon}
          </span>
        ) : null}
      </div>

      {/* Value row */}
      <p className="mt-2 font-display text-[26px] font-bold leading-none tracking-[-0.04em] font-tabular text-fg sm:text-[28px]">
        {value}
        {unit ? (
          <span className="ml-1.5 font-body text-[13px] font-normal tracking-normal text-muted">
            {unit}
          </span>
        ) : null}
      </p>

      {/* Foot: hint / delta + micro-visual */}
      <div className="mt-2.5 flex items-end justify-between gap-2">
        <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-[12px] text-muted">
          {delta ? (
            <span
              className="inline-flex items-center gap-1 rounded-[var(--pill-radius)] px-1.5 py-0.5 font-medium"
              style={{
                background: up ? "var(--status-ok-bg)" : "var(--status-danger-bg)",
                color: up ? "var(--status-ok-fg)" : "var(--status-danger-fg)",
              }}
            >
              {up ? <IconTrendUp size={11} /> : <IconTrendDown size={11} />}
              {up ? "+" : ""}
              {delta.value}%
            </span>
          ) : null}
          {hint ? <span className="truncate font-tabular">{hint}</span> : null}
        </div>

        {dots ? (
          <div className="grid shrink-0 grid-cols-6 gap-[3px]" aria-hidden="true">
            {Array.from({ length: dotTotal }).map((_, i) => (
              <span
                key={i}
                className="h-[5px] w-[5px] rounded-full transition-colors duration-[var(--dur-base)] ease-soft"
                style={{
                  backgroundColor: i < dotFilled ? dotColor : "var(--hairline-c)",
                }}
              />
            ))}
          </div>
        ) : bars && bars.length > 0 ? (
          <div className="flex h-[20px] shrink-0 items-end gap-[3px]" aria-hidden="true">
            {bars.slice(0, 5).map((h, i) => (
              <span
                key={i}
                className="w-[4px] rounded-[2px]"
                style={{
                  height: `${Math.max(20, Math.min(100, h))}%`,
                  backgroundColor: i === bars.length - 1 ? "var(--primary)" : "var(--hairline-c)",
                }}
              />
            ))}
          </div>
        ) : null}
      </div>

      {spark && spark.length > 1 ? (
        <div className="pointer-events-none absolute bottom-0 right-0 opacity-60">
          <Sparkline data={spark} width={68} height={30} stroke="var(--chart-3)" />
        </div>
      ) : null}

      {pct !== null && !dots && !bars ? (
        <div className="absolute inset-x-0 bottom-0 h-[2px] bg-hairline-soft" aria-hidden="true">
          <span
            className="block h-full transition-[width] duration-[var(--dur-base)] ease-soft"
            style={{
              width: `${pct}%`,
              background: tone === "primary" ? "var(--primary)" : "var(--accent)",
            }}
          />
        </div>
      ) : null}
    </section>
  );
}
