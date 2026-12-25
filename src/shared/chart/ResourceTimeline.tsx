import { clsx } from "clsx";
import * as React from "react";
import { HEAT_STEPS, heatColor, heatLabel } from "@/shared/chart/heat";

export interface TimelineCell {
  /** Key baris (resource id). */
  rowId: string;
  /** Key kolom (tanggal ISO `YYYY-MM-DD`). */
  colId: string;
  booked: number;
  total: number;
  closed?: boolean;
}

export interface TimelineRow {
  id: string;
  label: string;
  /** Keterangan kecil di bawah label (mis. nama cabang). */
  meta?: string;
  /** Nama grup untuk pemisah baris per cabang. */
  group?: string;
}

export interface TimelineCol {
  id: string;
  /** Angka tanggal. */
  day: string;
  /** Nama hari singkat. */
  weekday: string;
  isToday?: boolean;
  isWeekend?: boolean;
  /** Awal minggu — dipakai untuk garis pemisah. */
  startsWeek?: boolean;
}

/** Lebar kolom tanggal (px). Tetap, supaya sel besar dan bisa di-scroll jauh. */
const COL_W = 124;
/** Lebar kolom label resource (px) — sticky saat scroll horizontal. */
const LABEL_W = 192;
/** Tinggi baris (px). */
const ROW_H = 48;
/** Jarak dari ujung (px) yang memicu permintaan hari tambahan. */
const EDGE_TRIGGER = 480;

/**
 * Timeline multi-resource dengan scroll horizontal menerus (ala Guesty/Airbnb).
 *
 * Kolom tanggal berlebar tetap sehingga bisa di-scroll tanpa batas; saat
 * mendekati ujung, `onNeedRange` dipanggil agar pemanggil menambah hari.
 * Kolom label resource `sticky left-0` sehingga nama lapangan tidak ikut
 * bergeser.
 *
 * Teks persen memakai `var(--fg)`: theme-aware, dan bersama batas alpha di
 * `heat.ts` selalu lolos kontras AA di kedua tema.
 */
export function ResourceTimeline({
  rows,
  cols,
  cells,
  todayId,
  focusTodayToken,
  stepScroll,
  onSelect,
  onNeedRange,
  className,
}: {
  rows: TimelineRow[];
  cols: TimelineCol[];
  cells: TimelineCell[];
  /** id kolom "hari ini" — untuk lompat ke hari ini. */
  todayId?: string;
  /** Naikkan nilainya untuk memicu lompat ke hari ini. */
  focusTodayToken?: number;
  /** Pemicu geser horizontal 1 minggu (← / →). */
  stepScroll?: { dir: -1 | 1; n: number } | null;
  onSelect?: (rowId: string, colId: string) => void;
  /** Dipanggil saat pengguna mendekati ujung kiri/kanan. */
  onNeedRange?: (direction: "past" | "future") => void;
  className?: string;
}) {
  const map = React.useMemo(() => {
    const m = new Map<string, TimelineCell>();
    for (const c of cells) m.set(`${c.rowId}|${c.colId}`, c);
    return m;
  }, [cells]);

  const scrollRef = React.useRef<HTMLDivElement>(null);
  const [hovered, setHovered] = React.useState<{
    row: TimelineRow;
    col: TimelineCol;
    cell: TimelineCell | undefined;
    rect: { left: number; top: number; width: number; height: number };
  } | null>(null);

  const grid: React.CSSProperties = {
    display: "grid",
    gridTemplateColumns: `${LABEL_W}px repeat(${cols.length}, ${COL_W}px)`,
    width: LABEL_W + cols.length * COL_W,
  };

  const stickyLabel = "sticky left-0 z-20 bg-elevated border-r border-hairline";

  /* ---- jangkar posisi saat hari BARU ditambahkan di kiri ----
     Menambah kolom di kiri akan menggeser seluruh konten ke kanan; scrollLeft
     dikompensasi sebesar lebar kolom baru agar tampilan tidak melompat. */
  const prevFirstId = React.useRef<string | null>(null);
  React.useLayoutEffect(() => {
    const el = scrollRef.current;
    const firstId = cols[0]?.id ?? null;
    const prev = prevFirstId.current;
    prevFirstId.current = firstId;
    if (!el || !prev || !firstId || prev === firstId) return;
    const prevIdx = cols.findIndex((c) => c.id === prev);
    if (prevIdx > 0) el.scrollLeft += prevIdx * COL_W;
  }, [cols]);

  /* ---- lompat ke hari ini ----
     Dijalankan sekali saat mount, lalu hanya bila `focusTodayToken` berubah
     (tombol "Hari ini"). Tanpa pelacakan token, efek ini akan selalu menarik
     scroll kembali dan melawan gestur pengguna. */
  const lastFocusToken = React.useRef<number | null>(null);
  React.useLayoutEffect(() => {
    const el = scrollRef.current;
    if (!el || !todayId) return;
    const idx = cols.findIndex((c) => c.id === todayId);
    if (idx < 0) return;

    const isFirst = lastFocusToken.current === null;
    const tokenChanged = lastFocusToken.current !== focusTodayToken;
    lastFocusToken.current = focusTodayToken ?? 0;
    if (!isFirst && !tokenChanged) return;

    /* Taruh hari ini agak ke kanan agar konteks sebelum hari ini terlihat. */
    el.scrollLeft = Math.max(0, (idx - 5) * COL_W);
  }, [cols, todayId, focusTodayToken]);

  /* ---- geser 1 minggu via tombol ← / → ---- */
  React.useEffect(() => {
    const el = scrollRef.current;
    if (!el || !stepScroll) return;
    el.scrollBy({ left: stepScroll.dir * 7 * COL_W, behavior: "smooth" });
  }, [stepScroll]);

  /* ---- minta hari tambahan saat mendekati ujung ---- */
  const lastAsk = React.useRef(0);

  function checkEdges() {
    const el = scrollRef.current;
    if (!el || !onNeedRange) return;
    const now = Date.now();
    if (now - lastAsk.current < 200) return;
    const maxScroll = el.scrollWidth - el.clientWidth;
    if (el.scrollLeft <= EDGE_TRIGGER) {
      lastAsk.current = now;
      onNeedRange("past");
    } else if (maxScroll - el.scrollLeft <= EDGE_TRIGGER) {
      lastAsk.current = now;
      onNeedRange("future");
    }
  }
  const checkEdgesRef = React.useRef(checkEdges);
  checkEdgesRef.current = checkEdges;

  /* Penting: saat hari ini jatuh di awal minggu, `scrollLeft` sudah 0 sehingga
     tidak ada event scroll ke kiri — tanpa pemeriksaan tepi ini tanggal lampau
     tidak akan pernah termuat. Ditunda sesaat agar halaman pertama selesai
     dimuat lebih dulu (mencegah permintaan beruntun saat mount). */
  React.useEffect(() => {
    const id = window.setTimeout(() => checkEdgesRef.current(), 300);
    return () => window.clearTimeout(id);
  }, []);

  return (
    <div className={clsx("flex flex-col", className)}>
      <div
        ref={scrollRef}
        onScroll={() => {
          setHovered(null);
          checkEdges();
        }}
        className="max-h-[calc(100vh-280px)] min-h-[280px] overflow-auto"
      >
        <div style={{ width: LABEL_W + cols.length * COL_W }}>
          {/* Header tanggal */}
          <div className="sticky top-0 z-30 bg-elevated" style={grid}>
            <span
              className={clsx(
                stickyLabel,
                "z-40 flex items-center border-b border-hairline px-3 text-[11px] font-medium text-muted",
              )}
            >
              Resource
            </span>
            {cols.map((c) => (
              <span
                key={c.id}
                className={clsx(
                  "flex flex-col items-center justify-center gap-0.5 border-b border-hairline py-2",
                  c.startsWeek && "border-l border-hairline",
                )}
                style={c.isToday ? { background: "var(--status-info-bg)" } : undefined}
              >
                <span className={clsx("meta-label", c.isWeekend && "opacity-70")}>{c.weekday}</span>
                <span
                  className={clsx(
                    "font-tabular font-display text-[13px] font-semibold",
                    c.isToday ? "text-primary" : c.isWeekend ? "text-muted" : "text-fg",
                  )}
                >
                  {c.day}
                </span>
              </span>
            ))}
          </div>

          {/* Baris per resource (dengan pemisah grup cabang bila ada) */}
          {rows.map((r, ri) => {
            const prevGroup = ri > 0 ? rows[ri - 1]?.group : undefined;
            const showGroup = Boolean(r.group) && r.group !== prevGroup;
            return (
              <React.Fragment key={r.id}>
                {showGroup ? (
                  <div
                    className="border-b border-hairline-soft bg-bg/70"
                    style={{ width: LABEL_W + cols.length * COL_W }}
                  >
                    <div
                      className="sticky left-0 z-20 inline-flex items-center px-3 py-1.5 text-[11px] font-semibold text-fg"
                      style={{ width: LABEL_W }}
                    >
                      <span className="truncate">{r.group}</span>
                    </div>
                  </div>
                ) : null}
                <div style={grid}>
                  <div
                    className={clsx(stickyLabel, "flex flex-col justify-center px-3")}
                    style={{ height: ROW_H, borderBottom: "1px solid var(--hairline-soft)" }}
                  >
                    <span className="truncate text-[12px] font-medium text-fg">{r.label}</span>
                    {r.meta ? (
                      <span className="truncate text-[11px] text-muted">{r.meta}</span>
                    ) : null}
                  </div>

                  {cols.map((c) => {
                    const cell = map.get(`${r.id}|${c.id}`);
                    const pct = cell && cell.total > 0 ? cell.booked / cell.total : 0;
                    const noSlots = !cell || cell.total === 0;
                    const closed = noSlots && !!cell?.closed;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => onSelect?.(r.id, c.id)}
                        disabled={!onSelect}
                        onMouseEnter={(e) => {
                          const rect = e.currentTarget.getBoundingClientRect();
                          setHovered({
                            row: r,
                            col: c,
                            cell,
                            rect: {
                              left: rect.left,
                              top: rect.top,
                              width: rect.width,
                              height: rect.height,
                            },
                          });
                        }}
                        onMouseLeave={() => setHovered(null)}
                        onFocus={(e) => {
                          const rect = e.currentTarget.getBoundingClientRect();
                          setHovered({
                            row: r,
                            col: c,
                            cell,
                            rect: {
                              left: rect.left,
                              top: rect.top,
                              width: rect.width,
                              height: rect.height,
                            },
                          });
                        }}
                        onBlur={() => setHovered(null)}
                        aria-label={
                          noSlots
                            ? `${r.label} ${c.weekday} ${c.day}: ${closed ? "ditutup" : "belum dibuat"}`
                            : `${r.label} ${c.weekday} ${c.day}: ${cell.booked}/${cell.total} terisi (${Math.round(pct * 100)}%)`
                        }
                        className={clsx(
                          "relative flex items-center justify-center border-b border-r transition-[box-shadow] ease-soft",
                          c.startsWeek && "border-l border-hairline",
                          "focus-visible:z-10",
                          onSelect &&
                            "cursor-pointer hover:z-10 hover:ring-1 hover:ring-inset hover:ring-accent",
                        )}
                        style={{
                          height: ROW_H,
                          borderBottomColor: "var(--hairline-soft)",
                          borderRightColor: "var(--hairline-soft)",
                        }}
                      >
                        <span
                          className="absolute inset-0"
                          style={{
                            background: noSlots
                              ? closed
                                ? "repeating-linear-gradient(45deg, var(--hairline-soft) 0 5px, transparent 5px 10px)"
                                : "transparent"
                              : heatColor(pct),
                          }}
                          aria-hidden="true"
                        />
                        {c.isToday ? (
                          <span
                            className="pointer-events-none absolute inset-0 ring-2 ring-inset ring-[rgb(29_78_216/0.45)]"
                            aria-hidden="true"
                          />
                        ) : null}
                        {!noSlots ? (
                          <span className="relative font-tabular text-[12px] font-semibold text-fg">
                            {Math.round(pct * 100)}%
                          </span>
                        ) : closed ? (
                          <span className="relative text-[10px] font-medium text-muted">
                            Ditutup
                          </span>
                        ) : (
                          <span className="relative text-[10px] text-muted/65">Belum dibuat</span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </React.Fragment>
            );
          })}
        </div>
      </div>

      {/* Legend — di luar area scroll agar tidak ikut bergeser */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-hairline-soft px-3.5 py-2.5">
        <span className="flex items-center gap-2">
          <span className="meta-label">Okupansi</span>
          <span className="meta-label">kosong</span>
          <span className="flex items-center gap-0.5">
            {HEAT_STEPS.map((step) => (
              <span
                key={step}
                className="h-3 w-5 rounded-[3px]"
                style={{ background: heatColor(step / 100) }}
              />
            ))}
          </span>
          <span className="meta-label">penuh</span>
        </span>
        <span className="flex items-center gap-1.5">
          <span
            className="h-3 w-5 rounded-[3px]"
            style={{
              background:
                "repeating-linear-gradient(45deg, var(--hairline-soft) 0 5px, transparent 5px 10px)",
            }}
          />
          <span className="meta-label">ditutup</span>
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-3 w-5 rounded-[3px] border border-hairline-soft bg-transparent" />
          <span className="meta-label">belum dibuat</span>
        </span>
        <span className="meta-label ml-auto hidden sm:inline">
          arahkan kursor untuk ringkasan · klik untuk detail jam
        </span>
      </div>

      {/* Hover preview popover (fixed agar tidak terpotong overflow scroll) */}
      {hovered ? (
        <div
          role="tooltip"
          className="pointer-events-none fixed z-50 w-52 -translate-x-1/2 rounded-[var(--control-radius)] border border-hairline bg-elevated px-3 py-2.5 shadow-[var(--shadow-ambient-strong)]"
          style={{
            left: Math.max(
              116,
              Math.min(window.innerWidth - 116, hovered.rect.left + hovered.rect.width / 2),
            ),
            top:
              hovered.rect.top > 120
                ? hovered.rect.top - 8
                : hovered.rect.top + hovered.rect.height + 8,
            transform: hovered.rect.top > 120 ? "translate(-50%, -100%)" : "translate(-50%, 0)",
          }}
        >
          <p className="truncate text-xs font-semibold text-fg">{hovered.row.label}</p>
          <p className="mt-0.5 truncate text-[11px] text-muted">
            {hovered.row.group ? `${hovered.row.group} · ` : ""}
            {hovered.col.weekday}, {hovered.col.day}
          </p>

          {hovered.cell && hovered.cell.total > 0 ? (
            <>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-hairline-soft">
                <span
                  className="block h-full rounded-full"
                  style={{
                    width: `${Math.round((hovered.cell.booked / hovered.cell.total) * 100)}%`,
                    background: heatColor(hovered.cell.booked / hovered.cell.total),
                  }}
                />
              </div>
              <div className="mt-1.5 flex items-center justify-between text-[11px]">
                <span className="font-tabular font-medium text-fg">
                  {hovered.cell.booked}/{hovered.cell.total} terisi
                </span>
                <span className="text-muted">
                  {Math.round((hovered.cell.booked / hovered.cell.total) * 100)}% ·{" "}
                  {heatLabel(hovered.cell.booked / hovered.cell.total)}
                </span>
              </div>
              <p className="mt-1.5 border-t border-hairline-soft pt-1.5 text-[10px] text-muted">
                Klik sel untuk detail per jam
              </p>
            </>
          ) : hovered.cell?.closed ? (
            <p className="mt-2 text-[11px] font-medium text-muted">Slot ditutup</p>
          ) : (
            <p className="mt-2 text-[11px] text-muted">Jadwal belum dibuat</p>
          )}
        </div>
      ) : null}
    </div>
  );
}
