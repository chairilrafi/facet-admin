import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import { Input } from "@/shared/Input";
import { IconClose, IconSearch } from "@/shared/icons";

/** Input cari dengan ikon dan tombol bersihkan. SSOT untuk toolbar list. */
export function SearchInput({
  value,
  onChange,
  placeholder = "Cari…",
  ariaLabel,
  className,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  ariaLabel?: string;
  className?: string;
}) {
  return (
    <div className={twMerge(clsx("relative", className))}>
      <IconSearch
        size={14}
        className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-muted"
      />
      <Input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={ariaLabel ?? placeholder}
        className="h-[32px] rounded-[9px] border-hairline-soft bg-bg py-0 pl-8 pr-8 text-[13px] hover:border-hairline"
      />
      {value ? (
        <button
          type="button"
          onClick={() => onChange("")}
          aria-label="Bersihkan pencarian"
          className="absolute right-1.5 top-1/2 flex h-5 w-5 -translate-y-1/2 items-center justify-center rounded-[6px] text-muted transition-colors ease-soft hover:bg-hairline-soft hover:text-fg"
        >
          <IconClose size={12} />
        </button>
      ) : null}
    </div>
  );
}
