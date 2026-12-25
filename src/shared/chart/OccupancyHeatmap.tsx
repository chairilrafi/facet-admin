import { clsx } from "clsx";
import * as React from "react";
import { HEAT_STEPS, heatColor } from "@/shared/chart/heat";

export interface HeatCell {
  /** Baris (mis. jam "08"). */
  row: string;
  /** Kolom (mis. "Sen 15"). */
  col: string;
  /** Nilai terisi. */
  value: number;
  /** Kapasitas; 0 berarti tidak ada slot. */
  max: number;
}

/**
 * Heatmap okupansi — jam × hari.
 *
 * Sel tanpa slot (`max === 0`) digambar netral dengan garis putus-putus agar
 * jelas "tidak ada data", bukan "kosong".
 */
export function OccupancyHeatmap({
  cells,
  rows,
  cols,
  rowLabel,
  className,
}: {
  cells: HeatCell[];
  rows: string[];
  cols: string[];
  rowLabel?: string;
  className?: string;
}) {
  const map = React.useMemo(() => {
    const m = new Map<string, HeatCell>();
    for (const c of cells) m.set(`${c.row}|${c.col}`, c);
    return m;
  }, [cells]);

  const grid: React.CSSProperties = {
    gridTemplateColumns: `auto repeat(${cols.length}, minmax(0, 1fr))`,
  };

  return (
    <div className={clsx("w-full overflow-x-auto", className)}>
      <div className="min-w-[420px]">
        {rowLabel ? <p className="meta-label mb-2">{rowLabel}</p> : null}

        <div className="grid gap-[3px]" style={grid}>
          <span aria-hidden="true" />
          {cols.map((c) => (
            <span key={c} className="meta-label font-tabular truncate pb-1 text-center">
              {c}
            </span>
          ))}

          {rows.map((r) => (
            <React.Fragment key={r}>
              <span className="meta-label font-tabular flex items-center justify-end pr-1.5 text-right">
                {r}
              </span>
              {cols.map((c) => {
                const cell = map.get(`${r}|${c}`);
                if (!cell || cell.max === 0) {
                  return (
                    <span
                      key={`${r}|${c}`}
                      className="h-5 rounded-[3px] border border-dashed border-hairline"
                      title={`${c} ${r} · tidak ada slot`}
                    />
                  );
                }
                const pct = cell.value / cell.max;
                return (
                  <span
                    key={`${r}|${c}`}
                    className="h-5 rounded-[3px] transition-colors ease-soft"
                    style={{ background: heatColor(pct) }}
                    title={`${c} ${r} · ${cell.value}/${cell.max} terisi (${Math.round(pct * 100)}%)`}
                  />
                );
              })}
            </React.Fragment>
          ))}
        </div>

        <div className="mt-2.5 flex items-center gap-1.5">
          <span className="meta-label">Kosong</span>
          {HEAT_STEPS.map((step) => (
            <span
              key={step}
              className="h-2.5 w-4 rounded-[2px]"
              style={{ background: heatColor(step / 100) }}
            />
          ))}
          <span className="meta-label">Penuh</span>
        </div>
      </div>
    </div>
  );
}
