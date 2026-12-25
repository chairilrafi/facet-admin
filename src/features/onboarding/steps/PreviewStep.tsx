import { useQuery } from "@tanstack/react-query";
import { apiErrorMessage, fetchTenantSlug } from "@/features/content/service";
import type { OnboardingChecklist, SiteOption } from "@/features/onboarding/service";
import { publicSiteUrl } from "@/lib/public-site";
import { Banner } from "@/shared/Banner";
import { buttonClass } from "@/shared/Button";
import { IconExternal } from "@/shared/icons";

const ITEMS: { key: keyof OnboardingChecklist; label: string; href: string }[] = [
  { key: "resource", label: "Resource pertama", href: "/resources" },
  { key: "slot", label: "Slot pertama", href: "/calendar" },
  { key: "payment", label: "Instruksi pembayaran", href: "/payment" },
];

export function PreviewStep({
  checklist,
  sites,
}: {
  checklist: OnboardingChecklist;
  sites: SiteOption[];
}) {
  const primary = sites.find((s) => s.is_primary) ?? sites[0];
  const slugQ = useQuery({ queryKey: ["onb-slug"], queryFn: fetchTenantSlug });
  const tenantSlug = slugQ.data ?? "";
  const previewTarget = tenantSlug && primary ? `${tenantSlug}/${primary.slug}` : "";
  const previewUrl = previewTarget ? publicSiteUrl(previewTarget) : null;

  const pending = ITEMS.filter((it) => !checklist[it.key]);

  return (
    <div className="flex flex-col gap-3">
      {pending.length === 0 ? (
        <Banner tone="ok" title="Semua langkah inti selesai">
          Halaman publik siap dibagikan ke tamu.
        </Banner>
      ) : (
        <Banner tone="warn" title={`${pending.length} langkah belum selesai`}>
          <ul className="mt-1 flex flex-col gap-1">
            {pending.map((it) => (
              <li key={it.key}>
                <a href={it.href} className="underline underline-offset-2">
                  {it.label}
                </a>{" "}
                belum terisi.
              </li>
            ))}
          </ul>
        </Banner>
      )}

      <dl className="grid grid-cols-1 gap-2 text-[12px] sm:grid-cols-3">
        {ITEMS.map((it) => (
          <div
            key={it.key}
            className="rounded-[var(--control-radius)] border border-hairline px-3 py-2"
          >
            <dt className="text-muted">{it.label}</dt>
            <dd className="mt-0.5 font-medium text-fg">{checklist[it.key] ? "Siap" : "Belum"}</dd>
          </div>
        ))}
      </dl>

      <div className="flex flex-wrap items-center gap-2">
        {previewUrl ? (
          <a
            href={previewUrl}
            target="_blank"
            rel="noreferrer"
            className={buttonClass({ size: "md" })}
          >
            Buka halaman publik
            <IconExternal size={13} />
          </a>
        ) : (
          <span className="text-xs text-muted">
            {slugQ.isError
              ? apiErrorMessage(slugQ.error, "Slug tenant gagal dimuat")
              : "Memuat URL publik…"}
          </span>
        )}
      </div>
    </div>
  );
}
