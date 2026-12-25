import { clsx } from "clsx";
import * as React from "react";
import { IconCheck, IconChevronDown } from "@/shared/icons";

export interface FilterDropdownOption {
  value: string;
  label: string;
  /** Opsional: titik warna status (pakai var CSS, bukan hex). */
  dotColor?: string;
}

/**
 * Dropdown filter kustom (non-native) dengan tema light/dark Facet,
 * ikon tipe, chevron berputar, dot warna opsional, dan navigasi keyboard.
 */
export function FilterDropdown({
  value,
  onChange,
  options,
  placeholder,
  icon,
  ariaLabel,
  className,
  fullWidth = false,
  hideEmptyOption = false,
}: {
  value: string;
  onChange: (value: string) => void;
  options: FilterDropdownOption[];
  placeholder: string;
  icon?: React.ReactNode;
  ariaLabel?: string;
  className?: string;
  /** Mode form/panel: lebar penuh dengan tinggi kontrol form (36px). */
  fullWidth?: boolean;
  /** Sembunyikan opsi kosong (placeholder) di menu — cocok untuk selector wajib. */
  hideEmptyOption?: boolean;
}) {
  const [open, setOpen] = React.useState(false);
  const rootRef = React.useRef<HTMLDivElement>(null);
  const itemRefs = React.useRef<(HTMLButtonElement | null)[]>([]);

  const allItems = React.useMemo<FilterDropdownOption[]>(
    () => (hideEmptyOption ? options : [{ value: "", label: placeholder }, ...options]),
    [options, placeholder, hideEmptyOption],
  );

  React.useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        return;
      }
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        const current = itemRefs.current.findIndex((el) => el === document.activeElement);
        const delta = e.key === "ArrowDown" ? 1 : -1;
        const next = (current + delta + allItems.length) % allItems.length;
        itemRefs.current[next]?.focus();
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open, allItems.length]);

  const selected = options.find((o) => o.value === value);
  const hasValue = Boolean(selected);

  return (
    <div ref={rootRef} className={clsx("relative", fullWidth && "w-full", className)}>
      <button
        type="button"
        aria-label={ariaLabel ?? placeholder}
        aria-expanded={open}
        aria-haspopup="listbox"
        onClick={() => setOpen((v) => !v)}
        className={clsx(
          "inline-flex items-center gap-1.5 border transition-[background-color,border-color,color,box-shadow] ease-soft",
          "outline-none focus-visible:border-primary focus-visible:ring-[3px] focus-visible:ring-[rgb(79_125_240/0.28)]",
          fullWidth
            ? "h-9 w-full justify-between rounded-[var(--control-radius)] bg-control px-3 text-[14px]"
            : "h-[32px] rounded-[9px] px-2.5 text-[13px]",
          !fullWidth &&
            (hasValue
              ? "border-[color-mix(in_oklab,var(--primary)_40%,transparent)] bg-[var(--status-info-bg)] font-semibold text-primary"
              : open
                ? "border-accent/60 bg-control text-fg"
                : "border-hairline bg-control text-fg hover:border-accent/60"),
          fullWidth &&
            (open
              ? "border-primary text-fg ring-[3px] ring-[rgb(79_125_240/0.28)]"
              : "border-hairline text-fg hover:border-accent/60"),
        )}
      >
        <span className="flex min-w-0 items-center gap-2">
          {selected?.dotColor ? (
            <span
              className="h-1.5 w-1.5 shrink-0 rounded-full"
              style={{ backgroundColor: selected.dotColor }}
              aria-hidden="true"
            />
          ) : icon ? (
            <span
              className={clsx("shrink-0", !fullWidth && hasValue ? "text-primary" : "text-muted")}
            >
              {icon}
            </span>
          ) : null}
          <span
            className={clsx("truncate whitespace-nowrap", fullWidth && !selected && "text-muted")}
          >
            {selected ? selected.label : placeholder}
          </span>
        </span>
        <IconChevronDown
          size={13}
          className={clsx(
            "shrink-0 transition-transform duration-[var(--dur-fast)] ease-soft",
            !fullWidth && hasValue ? "text-primary" : "text-muted",
            open && "rotate-180",
          )}
        />
      </button>

      {open ? (
        <div
          role="listbox"
          aria-label={ariaLabel ?? placeholder}
          className={clsx(
            "absolute left-0 top-[calc(100%+6px)] z-50 max-h-60 space-y-0.5 overflow-y-auto rounded-[var(--control-radius)] border border-hairline bg-elevated p-1.5 shadow-[var(--shadow-ambient-strong)]",
            fullWidth ? "w-full" : "min-w-[184px] max-w-[260px]",
          )}
        >
          {allItems.map((item, idx) => {
            const active = item.value === value;
            return (
              <button
                key={item.value || "__all__"}
                ref={(el) => {
                  itemRefs.current[idx] = el;
                }}
                type="button"
                role="option"
                aria-selected={active}
                onClick={() => {
                  onChange(item.value);
                  setOpen(false);
                }}
                className={clsx(
                  "flex w-full items-center gap-2.5 rounded-[8px] px-2.5 py-2 text-left text-xs transition-colors ease-soft",
                  "outline-none focus-visible:bg-hairline-soft",
                  active
                    ? "bg-hairline-soft/80 font-medium text-fg"
                    : "text-muted hover:bg-hairline-soft/60 hover:text-fg",
                )}
              >
                {item.dotColor ? (
                  <span
                    className="h-1.5 w-1.5 shrink-0 rounded-full"
                    style={{ backgroundColor: item.dotColor }}
                    aria-hidden="true"
                  />
                ) : null}
                <span className="min-w-0 flex-1 truncate">{item.label}</span>
                {active ? <IconCheck size={13} className="shrink-0 text-primary" /> : null}
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
