import { clsx } from "clsx";
import * as React from "react";
import { createPortal } from "react-dom";
import { IconCheck, IconClose } from "@/shared/icons";

type ToastTone = "ok" | "danger" | "info";
type ToastItem = { id: number; title: string; description?: string; tone: ToastTone };

interface ToastContextValue {
  toast: (input: { title: string; description?: string; tone?: ToastTone }) => void;
}

const ToastContext = React.createContext<ToastContextValue | null>(null);

const toneRing: Record<ToastTone, string> = {
  ok: "border-l-[3px] border-l-[var(--status-ok-fg)]",
  danger: "border-l-[3px] border-l-[var(--status-danger-fg)]",
  info: "border-l-[3px] border-l-[var(--status-info-fg)]",
};

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = React.useState<ToastItem[]>([]);
  const counter = React.useRef(0);

  const remove = React.useCallback((id: number) => {
    setItems((list) => list.filter((t) => t.id !== id));
  }, []);

  const toast = React.useCallback<ToastContextValue["toast"]>(
    ({ title, description, tone = "ok" }) => {
      counter.current += 1;
      const id = counter.current;
      setItems((list) => [...list, { id, title, description, tone }]);
      setTimeout(() => remove(id), 4200);
    },
    [remove],
  );

  const value = React.useMemo(() => ({ toast }), [toast]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      {createPortal(
        <div className="pointer-events-none fixed bottom-4 right-4 z-[60] flex w-[320px] flex-col gap-2">
          {items.map((t) => (
            <div
              key={t.id}
              role="status"
              className={clsx(
                "bezel pointer-events-auto animate-[toastIn_320ms_cubic-bezier(0.32,0.72,0,1)]",
                toneRing[t.tone],
              )}
            >
              <div className="bezel-core flex items-start gap-2.5 bg-elevated px-3 py-2.5">
                <span className="mt-0.5 text-muted">
                  {t.tone === "danger" ? <IconClose size={14} /> : <IconCheck size={14} />}
                </span>
                <div className="flex-1">
                  <p className="font-display text-xs font-semibold text-fg">{t.title}</p>
                  {t.description ? (
                    <p className="mt-0.5 text-[12px] text-muted">{t.description}</p>
                  ) : null}
                </div>
                <button
                  type="button"
                  onClick={() => remove(t.id)}
                  aria-label="Tutup notifikasi"
                  className="rounded p-0.5 text-muted transition-colors hover:text-fg"
                >
                  <IconClose size={12} />
                </button>
              </div>
            </div>
          ))}
        </div>,
        document.body,
      )}
      <style>{`@keyframes toastIn{from{opacity:0;transform:translateY(10px) scale(.98)}to{opacity:1;transform:none}}`}</style>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const ctx = React.useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used within ToastProvider");
  return ctx;
}
