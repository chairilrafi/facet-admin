import { clsx } from "clsx";
import type * as React from "react";
import { twMerge } from "tailwind-merge";

type Align = "left" | "right" | "center";

export function Table({
  head,
  children,
  className,
  align,
}: {
  head: string[];
  children: React.ReactNode;
  className?: string;
  /** Perataan per kolom; default semua kiri. */
  align?: Align[];
}) {
  const aligns: Align[] = align ?? head.map(() => "left");
  return (
    <div className={twMerge(clsx("overflow-x-auto rounded-[var(--bezel-radius)]", className))}>
      <table className="w-full min-w-[640px] text-left text-[14px]">
        <thead>
          <tr className="border-b border-hairline-soft">
            {head.map((h, i) => (
              <th
                key={h}
                className={clsx(
                  "meta-label whitespace-nowrap px-3 py-2.5 font-normal",
                  aligns[i] === "right" && "text-right",
                  aligns[i] === "center" && "text-center",
                )}
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-hairline-soft">{children}</tbody>
      </table>
    </div>
  );
}

export function Tr({
  children,
  className,
  onClick,
}: {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
}) {
  return (
    <tr
      onClick={onClick}
      className={twMerge(
        clsx(
          "group transition-colors ease-soft hover:bg-hairline-soft/60",
          onClick && "cursor-pointer",
          className,
        ),
      )}
    >
      {children}
    </tr>
  );
}

export function Td({
  children,
  className,
  align = "left",
  mono = false,
}: {
  children: React.ReactNode;
  className?: string;
  align?: Align;
  mono?: boolean;
}) {
  return (
    <td
      className={twMerge(
        clsx(
          "px-3 py-2 text-fg",
          align === "right" && "text-right font-tabular",
          align === "center" && "text-center",
          mono && "font-mono text-xs text-muted",
          className,
        ),
      )}
    >
      {children}
    </td>
  );
}

export function TableEmpty({ children }: { children: React.ReactNode }) {
  return (
    <tr>
      <td colSpan={99} className="px-3 py-8 text-center text-xs text-muted">
        {children}
      </td>
    </tr>
  );
}
