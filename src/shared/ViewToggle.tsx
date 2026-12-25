import { IconGrid, IconList } from "@/shared/icons";
import { SegmentedControl } from "@/shared/SegmentedControl";

export type ViewMode = "grid" | "list";

/** Toggle tampilan grid/list. SSOT untuk halaman berisi koleksi. */
export function ViewToggle({
  value,
  onChange,
  className,
}: {
  value: ViewMode;
  onChange: (value: ViewMode) => void;
  className?: string;
}) {
  return (
    <SegmentedControl<ViewMode>
      ariaLabel="Tampilan daftar"
      value={value}
      onChange={onChange}
      size="md"
      className={className}
      options={[
        { value: "grid", label: <IconGrid size={14} />, title: "Tampilan grid" },
        { value: "list", label: <IconList size={14} />, title: "Tampilan list" },
      ]}
    />
  );
}
