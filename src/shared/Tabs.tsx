import { clsx } from "clsx";
import * as React from "react";
import { twMerge } from "tailwind-merge";

export interface TabItem {
  value: string;
  label: React.ReactNode;
  content: React.ReactNode;
}

export function Tabs({
  items,
  value,
  onChange,
  className,
}: {
  items: TabItem[];
  value?: string;
  onChange?: (value: string) => void;
  className?: string;
}) {
  const [internal, setInternal] = React.useState(items[0]?.value ?? "");
  const active = value ?? internal;
  const setActive = (next: string) => {
    setInternal(next);
    onChange?.(next);
  };

  return (
    <div className={twMerge(clsx("flex flex-col gap-3", className))}>
      <div role="tablist" className="flex gap-1 border-b border-hairline">
        {items.map((it) => {
          const on = it.value === active;
          return (
            <button
              key={it.value}
              type="button"
              role="tab"
              aria-selected={on}
              onClick={() => setActive(it.value)}
              className={clsx(
                "-mb-px border-b-2 px-3 py-2 text-xs font-medium transition-colors ease-soft",
                on ? "border-primary text-primary" : "border-transparent text-muted hover:text-fg",
              )}
            >
              {it.label}
            </button>
          );
        })}
      </div>
      <div role="tabpanel">{items.find((it) => it.value === active)?.content}</div>
    </div>
  );
}
