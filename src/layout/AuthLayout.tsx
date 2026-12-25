import { Outlet } from "@tanstack/react-router";
import type * as React from "react";
import { CrystalMark } from "@/shared/CrystalMark";
import { FacetLattice } from "@/shared/FacetLattice";
import { ThemeFab } from "@/shared/ThemeFab";

const BRAND_POINTS = [
  "Kelola lapangan, slot, dan harga dari satu tempat.",
  "Pantau booking masuk, check-in, dan pembayaran real-time.",
  "Statistik okupansi per situs, tanpa ekspor manual.",
];

export function AuthLayout({ children }: { children?: React.ReactNode }) {
  return (
    <div className="grain relative min-h-[100dvh] bg-bg">
      <div className="relative z-[1] grid min-h-[100dvh] grid-cols-1 lg:grid-cols-[1.05fr_0.95fr]">
        <BrandPanel />

        <div className="relative flex items-center justify-center overflow-hidden px-4 py-10 sm:px-8">
          <FormCanvas />
          <div className="relative w-full max-w-[440px]">
            <div className="rise mb-6 flex items-center gap-2.5 lg:hidden">
              <span className="text-primary">
                <CrystalMark size={30} />
              </span>
              <span className="font-display text-sm font-semibold tracking-[-0.02em] text-fg">
                Facet
              </span>
            </div>
            {children ?? <Outlet />}
          </div>
        </div>
      </div>

      <ThemeFab />
    </div>
  );
}

/**
 * Kanvas kolom form — kalibrasi grid halus + jaring facet samar + satu
 * pita refraksi ter-clip. Semua dekorasi di lapisan `pointer-events-none`
 * sehingga tidak pernah berebut dengan kontrol form.
 */
function FormCanvas() {
  return (
    <div className="pointer-events-none absolute inset-0" aria-hidden="true">
      <div className="rhythm-lines absolute inset-0 opacity-70" />
      <div className="facet-mesh absolute inset-0 opacity-60" />
      <div
        className="facet-band absolute inset-x-0 top-0 h-[42%]"
        style={{ transform: "rotate(-6deg)" }}
      />
      <FacetLattice className="absolute -right-16 -top-20 h-[340px] w-[340px] opacity-[0.55] sm:-right-8 sm:h-[420px] sm:w-[420px]" />
      <FacetLattice className="absolute -bottom-24 -left-20 h-[280px] w-[280px] rotate-180 opacity-[0.3] sm:h-[320px] sm:w-[320px]" />
    </div>
  );
}

function BrandPanel() {
  return (
    <aside className="relative hidden overflow-hidden lg:block">
      <div
        className="absolute inset-0"
        style={{
          background: "linear-gradient(160deg, var(--auth-panel-from), var(--auth-panel-to) 62%)",
        }}
        aria-hidden="true"
      />
      <div className="facet-mesh absolute inset-0 opacity-70" aria-hidden="true" />
      <div
        className="pointer-events-none absolute inset-0 opacity-50"
        style={{
          background:
            "repeating-linear-gradient(90deg, var(--auth-panel-hairline) 0 1px, transparent 1px 96px)",
          WebkitMaskImage: "linear-gradient(180deg, transparent, black 40%, transparent)",
          maskImage: "linear-gradient(180deg, transparent, black 40%, transparent)",
        }}
        aria-hidden="true"
      />
      <div
        className="facet-band absolute inset-y-0 left-0 w-[70%]"
        style={{ transform: "rotate(105deg)" }}
        aria-hidden="true"
      />

      <div className="relative flex h-full flex-col justify-between p-12 xl:p-16">
        <div className="rise flex items-center gap-2.5">
          <span style={{ color: "var(--facet-300)" }}>
            <CrystalMark size={32} />
          </span>
          <span
            className="font-display text-[15px] font-semibold tracking-[-0.02em]"
            style={{ color: "var(--auth-panel-fg)" }}
          >
            Facet
          </span>
        </div>

        <div className="max-w-[460px]">
          <h1
            className="rise font-display text-[38px] font-semibold leading-[1.08] tracking-[-0.03em] xl:text-[44px]"
            style={{ animationDelay: "90ms", color: "var(--auth-panel-fg)" }}
          >
            Operasional venue,
            <br />
            terlihat dalam satu layar.
          </h1>
          <ul className="mt-8 flex flex-col gap-3.5">
            {BRAND_POINTS.map((point, i) => (
              <li
                key={point}
                className="rise flex items-start gap-3"
                style={{
                  animationDelay: `${180 + i * 90}ms`,
                  color: "var(--auth-panel-muted)",
                }}
              >
                <span
                  className="mt-[6px] h-[5px] w-[5px] shrink-0 rotate-45"
                  style={{ background: "var(--facet-300)" }}
                  aria-hidden="true"
                />
                <span className="text-[13px] leading-relaxed">{point}</span>
              </li>
            ))}
          </ul>
        </div>

        <div
          className="rise flex items-center justify-between border-t pt-5"
          style={{ animationDelay: "470ms", borderColor: "var(--auth-panel-hairline)" }}
        >
          <p className="meta-label" style={{ color: "var(--auth-panel-muted)" }}>
            Facet Crystal
          </p>
          <div className="prism-band w-24 opacity-70" />
        </div>
      </div>
    </aside>
  );
}

export function AuthCard({ children }: { children: React.ReactNode }) {
  return (
    <div className="bezel">
      <div className="bezel-core bg-elevated p-6 sm:p-7">{children}</div>
    </div>
  );
}
