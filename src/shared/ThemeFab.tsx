import { clsx } from "clsx";
import { useTheme } from "@/lib/theme";
import { IconMoon, IconSun } from "@/shared/icons";

/**
 * FAB tema — satu klik langsung berpindah terang ⇄ gelap, tanpa menu.
 * Bila mode sedang "system", klik pertama mengunci ke kebalikan tema
 * yang sedang tampil. Mode "system" tetap bisa dipilih di rail dashboard.
 */
export function ThemeFab({ className }: { className?: string }) {
  const { resolved, setMode } = useTheme();
  const next = resolved === "dark" ? "light" : "dark";

  return (
    <button
      type="button"
      onClick={() => setMode(next)}
      title={next === "dark" ? "Ganti ke tema gelap" : "Ganti ke tema terang"}
      aria-label={next === "dark" ? "Ganti ke tema gelap" : "Ganti ke tema terang"}
      className={clsx(
        "group fixed bottom-5 right-5 z-50 grid h-11 w-11 place-items-center rounded-full",
        "border border-hairline bg-elevated text-fg shadow-[var(--shadow-ambient-strong)]",
        "transition-[transform,background-color,border-color,color] duration-[var(--dur-base)] ease-soft",
        "hover:border-accent hover:text-primary active:scale-[0.94]",
        className,
      )}
    >
      <span className="transition-transform duration-[var(--dur-slow)] ease-soft group-hover:rotate-[18deg]">
        {resolved === "dark" ? <IconMoon size={17} /> : <IconSun size={17} />}
      </span>
    </button>
  );
}
