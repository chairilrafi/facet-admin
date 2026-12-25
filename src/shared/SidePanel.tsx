import { clsx } from "clsx";
import * as React from "react";
import { createPortal } from "react-dom";
import { twMerge } from "tailwind-merge";
import { IconClose } from "@/shared/icons";

const FOCUSABLE =
  'a[href], button:not([disabled]), textarea, input, select, [tabindex]:not([tabindex="-1"])';

/**
 * Panel samping floating (slide-over dari kanan) — Calm Crystal.
 * Inset halus dengan sudut rounded, backdrop sangat tipis tanpa blur,
 * dan motion masuk/keluar yang hidup (`translate-x` + `scale` + `opacity`).
 */
export function SidePanel({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  width = "w-full sm:w-[400px]",
}: {
  open: boolean;
  onClose: () => void;
  title: React.ReactNode;
  description?: React.ReactNode;
  children?: React.ReactNode;
  footer?: React.ReactNode;
  width?: string;
}) {
  const panelRef = React.useRef<HTMLDivElement>(null);
  const titleId = React.useId();
  const descId = React.useId();

  const [mounted, setMounted] = React.useState(open);
  const [visible, setVisible] = React.useState(false);

  React.useEffect(() => {
    if (open) {
      setMounted(true);
      const id = window.requestAnimationFrame(() => setVisible(true));
      return () => window.cancelAnimationFrame(id);
    }
    setVisible(false);
    const id = window.setTimeout(() => setMounted(false), 180);
    return () => window.clearTimeout(id);
  }, [open]);

  React.useEffect(() => {
    if (!open) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const panel = panelRef.current;
    const focusables = panel ? Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE)) : [];
    (focusables[0] ?? panel)?.focus();

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key !== "Tab" || !panel) return;
      const list = Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE));
      if (list.length === 0) return;
      const first = list[0];
      const last = list[list.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }

    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      previouslyFocused?.focus?.();
    };
  }, [open, onClose]);

  if (!mounted) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex justify-end sm:p-2.5 sm:pt-[60px]"
      aria-hidden={!visible}
    >
      {/* Backdrop tipis tanpa shadow berat */}
      <button
        type="button"
        aria-label="Tutup panel"
        onClick={onClose}
        className={clsx(
          "absolute inset-0 cursor-default bg-[rgb(10_21_51/0.08)] transition-opacity",
          visible ? "duration-150 opacity-100" : "duration-120 opacity-0",
        )}
      />

      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descId : undefined}
        tabIndex={-1}
        className={twMerge(
          clsx(
            "relative flex h-full flex-col overflow-hidden border border-hairline bg-elevated shadow-[var(--shadow-ambient-strong)] sm:rounded-[var(--card-radius)]",
            "transition-transform ease-[cubic-bezier(0.2,0.9,0.3,1)]",
            visible ? "translate-x-0 duration-180" : "translate-x-full duration-140",
            width,
          ),
        )}
      >
        <header className="flex items-start justify-between gap-4 border-b border-hairline-soft px-5 py-4">
          <div className="min-w-0">
            <h2 id={titleId} className="truncate font-display text-sm font-semibold text-fg">
              {title}
            </h2>
            {description ? (
              <p id={descId} className="mt-0.5 text-[13px] text-muted">
                {description}
              </p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="shrink-0 rounded-[8px] p-1 text-muted transition-colors ease-soft hover:bg-hairline-soft hover:text-fg"
          >
            <IconClose size={16} />
          </button>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">{children}</div>

        {footer ? (
          <footer className="flex justify-end gap-2 border-t border-hairline-soft px-5 py-3.5">
            {footer}
          </footer>
        ) : null}
      </div>
    </div>,
    document.body,
  );
}
