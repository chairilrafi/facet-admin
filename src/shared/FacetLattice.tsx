import type { SVGProps } from "react";
import * as React from "react";

/**
 * Jaring facet kristal — garis kalibrasi facet untuk kanvas auth.
 * Bukan ornamen: siluet octagonal + garis facet konvergen mengikuti
 * bahasa "Crystal Precision" (facet-ui DESIGN.md §1.2 & §5).
 */
export function FacetLattice({ ...rest }: SVGProps<SVGSVGElement>) {
  const uid = React.useId();
  const edgeId = `facet-edge-${uid}`;
  const clipId = `facet-clip-${uid}`;

  const center = "160 160";
  const outer = "96,4 224,4 316,96 316,224 224,316 96,316 4,224 4,96";
  const inner = "120,44 200,44 276,120 276,200 200,276 120,276 44,200 44,120";

  return (
    <svg viewBox="0 0 320 320" fill="none" aria-hidden="true" {...rest}>
      <defs>
        <linearGradient id={edgeId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="var(--facet-700)" stopOpacity="0.85" />
          <stop offset="55%" stopColor="var(--facet-400)" stopOpacity="0.5" />
          <stop offset="100%" stopColor="var(--facet-300)" stopOpacity="0.22" />
        </linearGradient>
        <clipPath id={clipId}>
          <polygon points={outer} />
        </clipPath>
      </defs>

      <polygon points={outer} stroke={`url(#${edgeId})`} strokeWidth="1.25" />
      <polygon points={inner} stroke="var(--crystal-line)" strokeWidth="1" />

      {/* Garis facet konvergen — dipotong oleh siluet luar */}
      <g clipPath={`url(#${clipId})`} stroke="var(--crystal-line)" strokeWidth="1">
        <path d="M4 96 316 224M316 96 4 224" />
        <path d="M96 4 224 316M224 4 96 316" />
        <path d={`M96 4 ${center}M224 4 ${center}M316 96 ${center}M316 224 ${center}`} />
        <path d={`M224 316 ${center}M96 316 ${center}M4 224 ${center}M4 96 ${center}`} />
      </g>

      {/* Dua facet terisi — momen refraksi */}
      <polygon points={`96,4 224,4 ${center}`} fill="var(--crystal-fill)" />
      <polygon points={`316,96 316,224 ${center}`} fill="var(--crystal-fill)" />
    </svg>
  );
}
