import { clsx } from "clsx";
import type { InputHTMLAttributes, TextareaHTMLAttributes } from "react";
import * as React from "react";
import { twMerge } from "tailwind-merge";

export function Input({ className, ...rest }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={twMerge(
        clsx(
          "w-full rounded-[var(--control-radius)] border border-hairline bg-control px-3 py-2 text-[14px] text-fg outline-none transition-[border-color,box-shadow] ease-soft",
          "placeholder:text-muted",
          "focus:border-primary focus:ring-[3px] focus:ring-[rgb(79_125_240/0.28)]",
          className,
        ),
      )}
      {...rest}
    />
  );
}

export function Textarea({ className, ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={twMerge(
        clsx(
          "w-full min-h-[56px] rounded-[var(--control-radius)] border border-hairline bg-control px-3 py-2 text-[14px] text-fg outline-none transition-[border-color,box-shadow] ease-soft resize-y",
          "placeholder:text-muted",
          "focus:border-primary focus:ring-[3px] focus:ring-[rgb(79_125_240/0.28)]",
          className,
        ),
      )}
      {...rest}
    />
  );
}

interface SelectOption {
  value: string;
  label: string;
}

export function Select({
  className,
  options,
  value,
  onChange,
  placeholder,
  ariaLabel,
}: {
  className?: string;
  options: SelectOption[];
  value?: string;
  onChange?: (value: string) => void;
  placeholder?: string;
  ariaLabel?: string;
}) {
  return (
    <select
      className={twMerge(
        clsx(
          "cursor-pointer rounded-[var(--control-radius)] border border-hairline bg-control px-3 py-2 text-[14px] text-fg outline-none transition-[border-color,box-shadow] ease-soft",
          "appearance-none bg-[url('data:image/svg+xml;utf8,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%2212%22 height=%2212%22 viewBox=%220 0 24 24%22 fill=%22none%22 stroke=%22%236b7a99%22 stroke-width=%221.5%22 stroke-linecap=%22round%22%3E%3Cpath d=%22m6 9 6 6 6-6%22/%3E%3C/svg%3E')] bg-[length:12px] bg-[right_10px] bg-no-repeat",
          "focus:border-primary focus:ring-[3px] focus:ring-[rgb(79_125_240/0.28)]",
          className,
        ),
      )}
      value={value}
      onChange={(e) => onChange?.(e.target.value)}
      aria-label={ariaLabel}
    >
      {placeholder ? <option value="">{placeholder}</option> : null}
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}

interface FieldProps {
  label: string;
  hint?: string;
  tooltip?: string;
  error?: string;
  required?: boolean;
  /** Id kontrol di dalam field; dipakai label + tautan "lengkapi isian". */
  htmlFor?: string;
  children: React.ReactNode;
}

export function Field({ label, hint, tooltip, error, required, htmlFor, children }: FieldProps) {
  const id = htmlFor ?? label.replace(/\s+/g, "-").toLowerCase();
  return (
    <label htmlFor={id} className="block text-[13.5px] font-medium text-fg">
      <span className="mb-1.5 flex items-center gap-1.5">
        <span>
          {label}
          {required ? <span className="ml-1 text-primary">*</span> : null}
        </span>
        {tooltip ? <FieldTooltip text={tooltip} label={label} /> : null}
      </span>
      {children}
      {hint ? <span className="mt-1 block text-[12px] font-normal text-muted">{hint}</span> : null}
      {error ? <p className="mt-1 text-xs text-[var(--status-danger-fg)]">{error}</p> : null}
    </label>
  );
}

function FieldTooltip({ text, label }: { text: string; label: string }) {
  const [open, setOpen] = React.useState(false);
  const ref = React.useRef<HTMLSpanElement>(null);

  React.useEffect(() => {
    if (!open) return;
    function onDown(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <span ref={ref} className="group relative inline-flex shrink-0 items-center">
      <button
        type="button"
        aria-label={`Penjelasan ${label}`}
        aria-expanded={open}
        onMouseEnter={() => setOpen(true)}
        onMouseLeave={() => setOpen(false)}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setOpen((v) => !v);
        }}
        className="flex h-4 w-4 items-center justify-center rounded-full border border-hairline bg-control font-sans text-[10px] font-semibold leading-none text-muted transition-colors hover:border-primary/50 hover:text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
      >
        ?
      </button>
      {open ? (
        <span
          role="tooltip"
          className="absolute bottom-full left-1/2 z-40 mb-1.5 w-60 -translate-x-1/2 rounded-[10px] border border-hairline bg-elevated px-3 py-2 text-[12px] font-normal leading-relaxed text-fg shadow-[var(--shadow-ambient-strong)]"
        >
          {text}
        </span>
      ) : null}
    </span>
  );
}
