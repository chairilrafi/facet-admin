import { clsx } from "clsx";
import * as React from "react";
import { twMerge } from "tailwind-merge";
import { IconChevronRight } from "@/shared/icons";

/** Senin–Minggu (awal minggu Senin). */
const WEEKDAYS = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

function toKey(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function parseKey(key: string): Date {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, (m ?? 1) - 1, d ?? 1);
}

function monthStart(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), 1);
}

function weekdayLong(d: Date): string {
  return d.toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export interface DateCalendarProps {
  /** Tanggal terpilih, format `YYYY-MM-DD`. Pada mode rentang ini adalah tanggal awal. */
  value: string | null;
  onChange?: (value: string) => void;
  /** Mode rentang: tanggal akhir `YYYY-MM-DD` (opsional). */
  rangeEnd?: string | null;
  /** Mode rentang: dipanggil dengan `(awal, akhir)`; klik pertama = awal, kedua = akhir. */
  onRangeChange?: (from: string | null, to: string | null) => void;
  /** Tanggal paling awal yang bisa dipilih (`YYYY-MM-DD`). */
  minDate?: string;
  /**
   * Peta ketersediaan per tanggal `YYYY-MM-DD` → jumlah slot tersedia.
   * Bila diberikan, tanggal tanpa nilai > 0 dianggap non-available (disabled),
   * kecuali tanggal yang sedang terpilih.
   */
  availability?: Record<string, number>;
  loading?: boolean;
  disabled?: boolean;
  className?: string;
  /** Label aksesibilitas untuk grup kalender. */
  ariaLabel?: string;
}

/**
 * Pemilih tanggal bergaya kalender bulanan (SSOT untuk semua form tanggal).
 * Grid Senin–Minggu, navigasi bulan prev/next, navigasi keyboard panah,
 * penanda hari ini dan titik ketersediaan.
 */
export function DateCalendar({
  value,
  onChange,
  rangeEnd = null,
  onRangeChange,
  minDate,
  availability,
  loading = false,
  disabled = false,
  className,
  ariaLabel = "Pilih tanggal",
}: DateCalendarProps) {
  const todayKey = React.useMemo(() => toKey(new Date()), []);
  const [viewMonth, setViewMonth] = React.useState<Date>(() =>
    monthStart(value ? parseKey(value) : new Date()),
  );
  const [focusedKey, setFocusedKey] = React.useState<string>(
    () => value ?? (minDate && minDate > todayKey ? minDate : todayKey),
  );
  const refs = React.useRef(new Map<string, HTMLButtonElement | null>());
  const shouldFocus = React.useRef(false);

  // Sinkron ke bulan tanggal terpilih saat value berubah dari luar (mis. prefill edit).
  React.useEffect(() => {
    if (!value) return;
    const d = parseKey(value);
    setViewMonth((prev) =>
      prev.getFullYear() === d.getFullYear() && prev.getMonth() === d.getMonth()
        ? prev
        : monthStart(d),
    );
    setFocusedKey(value);
  }, [value]);

  React.useEffect(() => {
    if (!shouldFocus.current) return;
    const el = refs.current.get(focusedKey);
    if (el) {
      el.focus();
      shouldFocus.current = false;
    }
  }, [focusedKey]);

  const isRange = Boolean(onRangeChange);
  const pickDay = (key: string) => {
    if (isRange && onRangeChange) {
      if (!value || rangeEnd) {
        onRangeChange(key, null);
      } else if (key < value) {
        onRangeChange(key, value);
      } else {
        onRangeChange(value, key);
      }
      return;
    }
    onChange?.(key);
  };

  const isDisabledDay = React.useCallback(
    (key: string) => {
      if (disabled) return true;
      if (minDate && key < minDate) return true;
      if (availability && key !== value && key !== rangeEnd) return (availability[key] ?? 0) <= 0;
      return false;
    },
    [disabled, minDate, availability, value, rangeEnd],
  );

  const cells = React.useMemo(() => {
    const first = monthStart(viewMonth);
    const last = new Date(viewMonth.getFullYear(), viewMonth.getMonth() + 1, 0);
    // Senin = 0 … Minggu = 6
    const leading = (first.getDay() + 6) % 7;
    const keys: (string | null)[] = [];
    for (let i = 0; i < leading; i += 1) keys.push(null);
    for (let d = 1; d <= last.getDate(); d += 1) {
      keys.push(toKey(new Date(viewMonth.getFullYear(), viewMonth.getMonth(), d)));
    }
    while (keys.length % 7 !== 0) keys.push(null);
    const weeks: (string | null)[][] = [];
    for (let i = 0; i < keys.length; i += 7) weeks.push(keys.slice(i, i + 7));
    return weeks;
  }, [viewMonth]);

  const enabledKeys = React.useMemo(
    () => cells.flat().filter((k): k is string => Boolean(k) && !isDisabledDay(k as string)),
    [cells, isDisabledDay],
  );

  const tabbableKey = React.useMemo(() => {
    if (value) {
      const d = parseKey(value);
      if (d.getFullYear() === viewMonth.getFullYear() && d.getMonth() === viewMonth.getMonth()) {
        return value;
      }
    }
    const inMonth = enabledKeys.find((k) => {
      const d = parseKey(k);
      return d.getMonth() === viewMonth.getMonth() && d.getFullYear() === viewMonth.getFullYear();
    });
    return inMonth ?? enabledKeys[0] ?? null;
  }, [value, enabledKeys, viewMonth]);

  const onGridKeyDown = (e: React.KeyboardEvent<HTMLElement>) => {
    const active = document.activeElement as HTMLElement | null;
    const currentKey = active?.dataset?.date;
    if (!currentKey) return;
    let delta = 0;
    if (e.key === "ArrowLeft") delta = -1;
    else if (e.key === "ArrowRight") delta = 1;
    else if (e.key === "ArrowUp") delta = -7;
    else if (e.key === "ArrowDown") delta = 7;
    else return;
    e.preventDefault();
    const next = parseKey(currentKey);
    next.setDate(next.getDate() + delta);
    const nextKey = toKey(next);
    const nextMonth = monthStart(next);
    if (nextMonth.getTime() !== viewMonth.getTime()) setViewMonth(nextMonth);
    shouldFocus.current = true;
    setFocusedKey(nextKey);
  };

  const monthLabel = viewMonth.toLocaleDateString("id-ID", { month: "long", year: "numeric" });

  return (
    <fieldset
      className={twMerge(clsx("flex flex-col gap-2 select-none", className))}
      aria-label={ariaLabel}
      onKeyDown={onGridKeyDown}
    >
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          aria-label="Bulan sebelumnya"
          onClick={() =>
            setViewMonth(new Date(viewMonth.getFullYear(), viewMonth.getMonth() - 1, 1))
          }
          className="flex h-8 w-8 items-center justify-center rounded-[8px] text-muted transition-colors ease-soft hover:bg-hairline-soft hover:text-fg"
        >
          <IconChevronRight size={14} className="rotate-180" />
        </button>
        <p aria-live="polite" className="font-display text-[13px] font-semibold capitalize text-fg">
          {monthLabel}
        </p>
        <button
          type="button"
          aria-label="Bulan berikutnya"
          onClick={() =>
            setViewMonth(new Date(viewMonth.getFullYear(), viewMonth.getMonth() + 1, 1))
          }
          className="flex h-8 w-8 items-center justify-center rounded-[8px] text-muted transition-colors ease-soft hover:bg-hairline-soft hover:text-fg"
        >
          <IconChevronRight size={14} />
        </button>
      </div>

      <div>
        <div className="grid grid-cols-7 gap-1">
          {WEEKDAYS.map((w) => (
            <div
              key={w}
              aria-hidden="true"
              className="py-1 text-center text-[12px] font-medium text-muted"
            >
              {w}
            </div>
          ))}
        </div>
        <div className="flex flex-col gap-1">
          {cells.map((week, wi) => (
            <div key={wi} className="grid grid-cols-7 gap-1">
              {week.map((key, di) => {
                if (!key) {
                  return <div key={`blank-${wi}-${di}`} aria-hidden="true" />;
                }
                const d = parseKey(key);
                const isSelected = value === key || rangeEnd === key;
                const isInRange = Boolean(value && rangeEnd && key > value && key < rangeEnd);
                const isToday = todayKey === key;
                const dayDisabled = isDisabledDay(key);
                const count = availability?.[key] ?? 0;
                return (
                  <div key={key} className="flex justify-center">
                    <button
                      type="button"
                      ref={(el) => {
                        refs.current.set(key, el);
                      }}
                      data-date={key}
                      tabIndex={key === tabbableKey ? 0 : -1}
                      aria-pressed={isSelected}
                      aria-disabled={dayDisabled || undefined}
                      aria-label={`${weekdayLong(d)}${
                        availability ? `, ${count} slot tersedia` : ""
                      }${isToday ? ", hari ini" : ""}`}
                      onClick={() => {
                        if (!dayDisabled) pickDay(key);
                      }}
                      className={clsx(
                        "relative flex h-10 w-full flex-col items-center justify-center gap-0.5 rounded-[var(--control-radius)] text-[13px] font-medium font-tabular transition-colors ease-soft",
                        dayDisabled && "cursor-not-allowed text-muted opacity-35",
                        !dayDisabled &&
                          !isSelected &&
                          !isInRange &&
                          "text-fg hover:bg-hairline-soft",
                        !dayDisabled &&
                          !isSelected &&
                          !isInRange &&
                          isToday &&
                          "ring-1 ring-inset ring-primary",
                        isInRange && "bg-[var(--status-info-bg)] text-fg",
                        isSelected && "bg-primary text-on-primary",
                      )}
                    >
                      {d.getDate()}
                      {availability ? (
                        <span
                          aria-hidden="true"
                          className={clsx(
                            "h-1 w-1 rounded-full",
                            count > 0
                              ? isSelected
                                ? "bg-on-primary"
                                : "bg-primary"
                              : "bg-transparent",
                          )}
                        />
                      ) : null}
                    </button>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {loading ? (
        <p className="text-[12px] text-muted" aria-live="polite">
          Memuat ketersediaan…
        </p>
      ) : null}
    </fieldset>
  );
}
