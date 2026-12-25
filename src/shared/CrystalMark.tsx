export function CrystalMark({ size = 20, className }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 20 20"
      fill="none"
      className={className}
      aria-hidden="true"
      role="img"
    >
      <polygon
        points="6,1 19,1 19,13.5 13.5,19 1,19 1,5.5"
        fill="currentColor"
        fillOpacity="0.1"
        stroke="currentColor"
        strokeOpacity="0.5"
        strokeWidth="0.9"
      />
      <polygon points="6,1 19,1 13.5,6" fill="var(--facet-300)" />
      <polygon points="13.5,19 13.5,6 19,13.5" fill="var(--facet-500)" />
      <polygon points="1,5.5 6,1 6,8" fill="var(--facet-200)" fillOpacity="0.8" />
    </svg>
  );
}
