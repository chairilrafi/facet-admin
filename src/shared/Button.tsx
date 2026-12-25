import { cva, type VariantProps } from "class-variance-authority";
import { clsx } from "clsx";
import type { ButtonHTMLAttributes } from "react";
import { twMerge } from "tailwind-merge";

const buttonVariants = cva(
  [
    "group inline-flex select-none items-center justify-center gap-2 font-medium",
    "rounded-[var(--pill-radius)]",
    "transition-[background-color,color,box-shadow,transform] ease-soft",
    "focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-40",
    "active:scale-[0.98]",
  ].join(" "),
  {
    variants: {
      variant: {
        primary:
          "bg-primary text-on-primary shadow-[0_1px_0_rgb(255_255_255/0.18)_inset] hover:bg-primary-hover",
        secondary:
          "border border-hairline bg-elevated text-fg hover:border-accent hover:text-primary",
        ghost: "text-muted hover:bg-hairline-soft hover:text-fg",
        danger: "bg-[var(--status-danger-bg)] text-[var(--status-danger-fg)] hover:brightness-95",
        accent: "bg-accent text-on-primary hover:brightness-105",
      },
      size: {
        xs: "h-7 px-2.5 text-[12px]",
        sm: "h-8 px-3.5 text-[13px]",
        md: "h-9 px-4 text-[14px]",
        lg: "h-10 px-5 text-[14px]",
      },
      block: {
        true: "w-full",
        false: "",
      },
    },
    defaultVariants: { variant: "primary", size: "sm", block: false },
  },
);

type Props = ButtonHTMLAttributes<HTMLButtonElement> &
  VariantProps<typeof buttonVariants> & {
    /** Ikon di dalam lingkaran, flush kanan (button-in-button). */
    trailingIcon?: React.ReactNode;
    leadingIcon?: React.ReactNode;
  };

export function buttonClass(
  opts?: VariantProps<typeof buttonVariants> & { className?: string },
): string {
  const { className, ...variants } = opts ?? {};
  return twMerge(clsx(buttonVariants(variants), className));
}

/** Chip ikon "button-in-button": lingkaran flush kanan, ikon bergeser saat hover. */
export function IconChip({ children }: { children: React.ReactNode }) {
  return (
    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[color-mix(in_oklab,currentColor_14%,transparent)] text-current transition-[transform,background-color] duration-[var(--dur-base)] ease-soft group-hover:translate-x-0.5 group-hover:-translate-y-[1px] group-hover:scale-105 group-hover:bg-[color-mix(in_oklab,currentColor_22%,transparent)]">
      {children}
    </span>
  );
}

export function Button({
  className,
  variant,
  size,
  block,
  trailingIcon,
  leadingIcon,
  children,
  ...rest
}: Props) {
  return (
    <button
      type="button"
      className={twMerge(clsx(buttonVariants({ variant, size, block }), className))}
      {...rest}
    >
      {leadingIcon}
      {children}
      {trailingIcon ? <IconChip>{trailingIcon}</IconChip> : null}
    </button>
  );
}
