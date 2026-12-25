import { clsx } from "clsx";
import * as React from "react";
import { formatDate } from "@/lib/format";
import { Button } from "@/shared/Button";
import { DateCalendar } from "@/shared/DateCalendar";
import { IconCalendar, IconChevronDown } from "@/shared/icons";

/** Awal hari lokal → RFC3339; `to` = awal hari setelah tanggal akhir. */
export function rangeToIso(from: string | null, to: string | null): { from?: string; to?: string } {
  const start = (key: string | null, plusDays = 0) => {
    if (!key) return undefined;
    const [y, m, d] = key.split("-").map(Number);
    return new Date(y, (m ?? 1) - 1, (d ?? 1) + plusDays).toISOString();
  };
  return { from: start(from), to: start(to, 1) };
}

function todayKey(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function shiftKey(key: string, days: number): string {
  const [y, m, d] = key.split("-").map(Number);
  const next = new Date(y, (m ?? 1) - 1, (d ?? 1) + days);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${next.getFullYear()}-${pad(next.getMonth() + 1)}-${pad(next.getDate())}`;
}

function monthRange(): [string, string] {
  const [y, m] = todayKey().split("-").map(Number);
  const last = new Date(y, m, 0).getDate();
  const pad = (n: number) => String(n).padStart(2, "0");
  return [`${y}-${pad(m)}-01`, `${y}-${pad(m)}-${pad(last)}`];
}

function formatKeyDate(key: string): string {
  const [y, m, d] = key.split("-").map(Number);
  return formatDate(new Date(y, (m ?? 1) - 1, d ?? 1).toISOString());
}

/** Button filter rentang tanggal inline dengan popover kalender & preset. */
export function BookingDateFilter({
  from,
  to,
  onChange,
}: {
  from: string | null;
  to: string | null;
  onChange: (from: string | null, to: string | null) => void;
}) {
  const [open, setOpen] = React.useState(false);
  const rootRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const hasValue = Boolean(from || to);
  const label =
    from && to
      ? from === to
        ? formatKeyDate(from)
        : `${formatKeyDate(from)} – ${formatKeyDate(to)}`
      : from
        ? `Mulai ${formatKeyDate(from)}`
        : "Semua tanggal";

  const presets: { label: string; range: [string, string] }[] = [
    { label: "Hari ini", range: [todayKey(), todayKey()] },
    { label: "7 hari", range: [shiftKey(todayKey(), -6), todayKey()] },
    { label: "Bulan ini", range: monthRange() },
  ];

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="dialog"
        className={clsx(
          "inline-flex h-[30px] items-center gap-1.5 rounded-[9px] border px-2.5 text-xs transition-[background-color,border-color,color,box-shadow] ease-soft",
          "outline-none focus-visible:border-primary focus-visible:ring-[3px] focus-visible:ring-[rgb(79_125_240/0.28)]",
          hasValue
            ? "border-[color-mix(in_oklab,var(--primary)_40%,transparent)] bg-[var(--status-info-bg)] font-semibold text-primary"
            : open
              ? "border-accent/60 bg-control text-fg"
              : "border-hairline bg-control text-fg hover:border-accent/60",
        )}
      >
        <IconCalendar size={13} className={hasValue ? "text-primary" : "text-muted"} />
        <span className="whitespace-nowrap font-tabular">{label}</span>
        <IconChevronDown
          size={13}
          className={clsx(
            "shrink-0 transition-transform duration-[var(--dur-fast)] ease-soft",
            hasValue ? "text-primary" : "text-muted",
            open && "rotate-180",
          )}
        />
      </button>

      {open ? (
        <div
          role="dialog"
          aria-label="Pilih rentang tanggal booking"
          className="absolute left-0 top-[calc(100%+6px)] z-50 w-[296px] max-w-[calc(100vw-2rem)] rounded-[var(--card-radius)] border border-hairline bg-elevated p-3 shadow-[var(--shadow-ambient-strong)]"
        >
          <div className="mb-2.5 flex flex-wrap gap-1.5">
            {presets.map((p) => {
              const active = from === p.range[0] && to === p.range[1];
              return (
                <button
                  key={p.label}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onChange(p.range[0], p.range[1])}
                  className={
                    active
                      ? "rounded-[var(--pill-radius)] bg-primary px-2.5 py-1 text-[12px] font-medium text-on-primary"
                      : "rounded-[var(--pill-radius)] border border-hairline bg-control px-2.5 py-1 text-[12px] font-medium text-muted transition-colors ease-soft hover:border-accent hover:text-fg"
                  }
                >
                  {p.label}
                </button>
              );
            })}
          </div>

          <DateCalendar
            value={from}
            rangeEnd={to}
            onRangeChange={(nextFrom, nextTo) => onChange(nextFrom, nextTo)}
            ariaLabel="Pilih rentang tanggal booking"
          />

          <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-hairline-soft pt-2.5">
            <p className="min-w-0 truncate text-[12px] text-muted">
              {from
                ? `${formatKeyDate(from)}${to ? ` – ${formatKeyDate(to)}` : " – pilih akhir"}`
                : "Klik mulai, lalu akhir."}
            </p>
            <div className="flex shrink-0 items-center gap-1">
              {hasValue ? (
                <Button size="xs" variant="ghost" onClick={() => onChange(null, null)}>
                  Bersihkan
                </Button>
              ) : null}
              <Button size="xs" variant="secondary" onClick={() => setOpen(false)}>
                Selesai
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
