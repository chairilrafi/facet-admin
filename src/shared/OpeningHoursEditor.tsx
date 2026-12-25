import { Input } from "@/shared/Input";
import { IconClock } from "@/shared/icons";
import {
  countOpenDays,
  type DayHours,
  WEEK_DAYS,
  type WeekErrors,
  type WeekHours,
} from "@/shared/opening-hours";

/**
 * Editor jam operasional 7 hari (Senin–Minggu). Logika baca/tulis ada di
 * `opening-hours.ts` supaya halaman konten dan halaman pengaturan memakai
 * bentuk data yang sama.
 */
export function OpeningHoursEditor({
  value,
  onChange,
  errors,
  idPrefix,
  dense = false,
  showSummary = true,
}: {
  value: WeekHours;
  onChange: (next: WeekHours) => void;
  errors?: WeekErrors;
  idPrefix: string;
  dense?: boolean;
  showSummary?: boolean;
}) {
  function patchDay(key: string, patch: Partial<DayHours>) {
    const current = value[key] ?? { open: "", close: "", closed: false };
    onChange({ ...value, [key]: { ...current, ...patch } });
  }

  function copyFirstToAll() {
    const first = value[WEEK_DAYS[0].key];
    if (!first) return;
    const next: WeekHours = {};
    for (const d of WEEK_DAYS) next[d.key] = { ...first };
    onChange(next);
  }

  return (
    <div className="flex flex-col gap-2">
      {WEEK_DAYS.map((d) => {
        const row = value[d.key] ?? { open: "", close: "", closed: false };
        const error = errors?.[d.key];
        return (
          <div key={d.key} className="flex flex-col gap-1">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={
                  dense
                    ? "flex w-14 items-center gap-1 text-[12px] text-muted"
                    : "flex w-16 items-center gap-1 text-[13px] text-muted"
                }
              >
                <IconClock size={13} />
                {d.label}
              </span>
              <Input
                id={`${idPrefix}-${d.key}-open`}
                type="time"
                aria-label={`Jam buka ${d.label}`}
                className="w-28"
                disabled={row.closed}
                value={row.open}
                onChange={(e) => patchDay(d.key, { open: e.target.value })}
              />
              <span className="text-muted">–</span>
              <Input
                id={`${idPrefix}-${d.key}-close`}
                type="time"
                aria-label={`Jam tutup ${d.label}`}
                className="w-28"
                disabled={row.closed}
                value={row.close}
                onChange={(e) => patchDay(d.key, { close: e.target.value })}
              />
              <label className="flex cursor-pointer select-none items-center gap-1.5 text-[12px] text-muted">
                <input
                  type="checkbox"
                  className="h-3.5 w-3.5 accent-[var(--primary)]"
                  checked={row.closed}
                  onChange={(e) => patchDay(d.key, { closed: e.target.checked })}
                />
                Tutup
              </label>
            </div>
            {error ? <p className="ml-16 text-xs text-[var(--status-danger-fg)]">{error}</p> : null}
          </div>
        );
      })}
      <div className="mt-1 flex flex-wrap items-center justify-between gap-2 border-t border-hairline-soft pt-2">
        {showSummary ? (
          <p className="text-[12px] text-muted">
            {countOpenDays(value)} hari buka per minggu. Hari yang ditandai tutup tidak dihitung.
          </p>
        ) : (
          <span />
        )}
        <button
          type="button"
          onClick={copyFirstToAll}
          className="text-[12px] font-medium text-primary underline underline-offset-4 hover:text-primary-hover"
        >
          Samakan semua dengan Senin
        </button>
      </div>
    </div>
  );
}
