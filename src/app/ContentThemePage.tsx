import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouterState } from "@tanstack/react-router";
import { clsx } from "clsx";
import * as React from "react";
import { AdvancedSectionEditors } from "@/features/content/AdvancedSectionEditors";
import {
  type ContentForm,
  type ContentSectionName,
  defaultEnabledMap,
  emptyHarga,
  emptyHero,
  emptyInstruktur,
  emptyKelas,
  emptyPanduanPemula,
  emptySeo,
  emptyTestimoni,
  errorCount,
  type FieldErrors,
  firstError,
  ICON_CUSTOM,
  ICON_OPTIONS,
  type PhotoItem,
  rowId,
  VERTICAL_OPTIONS,
  validateContent,
} from "@/features/content/model";
import {
  apiErrorMessage,
  fetchContentTheme,
  fetchTenantSlug,
  saveSingleSection,
  saveThemeOnly,
} from "@/features/content/service";
import { WebsiteReadinessCard } from "@/features/content/WebsiteReadiness";
import { formatIDR } from "@/lib/format";
import { publicSectionUrl, publicSiteUrl } from "@/lib/public-site";
import { Banner } from "@/shared/Banner";
import { Button } from "@/shared/Button";
import { Card } from "@/shared/Card";
import { CrystalMark } from "@/shared/CrystalMark";
import { Dialog } from "@/shared/Dialog";
import { FilterDropdown } from "@/shared/FilterDropdown";
import { ImageField, ImageListField } from "@/shared/ImageDropzone";
import { Field, Input, Select, Textarea } from "@/shared/Input";
import {
  IconCheck,
  IconChevronDown,
  IconExternal,
  IconEye,
  IconGlobe,
  IconGrid,
  IconInbox,
  IconLayers,
  IconPalette,
  IconPlus,
  IconTrash,
} from "@/shared/icons";
import { parseWeekHours, type WeekHours } from "@/shared/opening-hours";
import { PageHeader } from "@/shared/PageHeader";
import { SegmentedControl } from "@/shared/SegmentedControl";
import { ErrorState, LoadingState } from "@/shared/States";
import { useToast } from "@/shared/Toast";

type TemplateId = "sporty" | "clinical" | "wellness";

const TEMPLATE_PRESET: Record<
  TemplateId,
  { color: string; font: string; label: string; vertical: string; mood: string }
> = {
  sporty: {
    color: "#16A34A",
    font: "Plus Jakarta Sans",
    label: "Sporty",
    vertical: "Padel, futsal",
    mood: "Tegas & energik",
  },
  clinical: {
    color: "#0EA5E9",
    font: "Manrope",
    label: "Clinical",
    vertical: "Klinik, dokter",
    mood: "Bersih & presisi",
  },
  wellness: {
    color: "#7D8F73",
    font: "Lora",
    label: "Wellness",
    vertical: "Pilates, yoga",
    mood: "Hangat & tenang",
  },
};

const COLOR_SWATCHES: { hex: string; label: string }[] = [
  { hex: "#16A34A", label: "Hijau Sporty" },
  { hex: "#0EA5E9", label: "Biru Clinical" },
  { hex: "#7D8F73", label: "Sage Wellness" },
  { hex: "#1D4ED8", label: "Facet Blue" },
  { hex: "#D97706", label: "Amber Hangat" },
  { hex: "#18181B", label: "Monokrom" },
];

const FONT_OPTIONS: { value: string; label: string }[] = [
  { value: "Plus Jakarta Sans", label: "Plus Jakarta Sans" },
  { value: "Lora", label: "Lora" },
  { value: "Playfair Display", label: "Playfair Display" },
  { value: "Manrope", label: "Manrope" },
  { value: "Inter", label: "Inter" },
];

interface FormState extends ContentForm {
  jadwal: WeekHours;
}

const EMPTY_FORM: FormState = {
  hero: emptyHero(),
  fasilitas: [],
  galeri: [],
  faq: [],
  jadwal: parseWeekHours(null),
  harga: emptyHarga(),
  seo: emptySeo(),
  instruktur: emptyInstruktur(),
  kelas: emptyKelas(),
  testimoni: emptyTestimoni(),
  kebijakan: [],
  panduan_pemula: emptyPanduanPemula(),
  enabled: defaultEnabledMap(),
};

type NavKey = "tema" | ContentSectionName;

interface NavItemDef {
  key: NavKey;
  label: string;
  icon: React.ReactNode;
  advanced?: boolean;
}

const CORE_NAV: NavItemDef[] = [
  { key: "tema", label: "Tampilan & Hero", icon: <IconPalette size={14} /> },
  { key: "galeri", label: "Galeri", icon: <IconGrid size={14} /> },
  { key: "faq", label: "FAQ", icon: <IconInbox size={14} /> },
  { key: "seo", label: "SEO", icon: <IconGlobe size={14} /> },
];

const EXTRA_NAV: NavItemDef[] = [
  { key: "kebijakan", label: "Kebijakan", icon: <IconLayers size={14} />, advanced: true },
  { key: "kelas", label: "Kelas", icon: <IconLayers size={14} />, advanced: true },
  { key: "testimoni", label: "Testimoni", icon: <IconLayers size={14} />, advanced: true },
  {
    key: "panduan_pemula",
    label: "Panduan pemula",
    icon: <IconLayers size={14} />,
    advanced: true,
  },
];

const NAV_LABEL: Record<NavKey, string> = Object.fromEntries(
  [...CORE_NAV, ...EXTRA_NAV].map((it) => [it.key, it.label]),
) as Record<NavKey, string>;

const VALID_NAV_KEYS = new Set<NavKey>([...CORE_NAV, ...EXTRA_NAV].map((it) => it.key));

export default function ContentThemePage() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const searchStr = useRouterState({ select: (s) => s.location.searchStr });
  const sectionFromUrl = React.useMemo<NavKey>(() => {
    const raw = new URLSearchParams(searchStr).get("section");
    if (raw && VALID_NAV_KEYS.has(raw as NavKey)) return raw as NavKey;
    return "tema";
  }, [searchStr]);

  const siteId = "";
  const [active, setActive] = React.useState<NavKey>(sectionFromUrl);

  React.useEffect(() => {
    setActive(sectionFromUrl);
    setBanner(null);
  }, [sectionFromUrl]);

  const query = useQuery({
    queryKey: ["content-theme", siteId],
    queryFn: () => fetchContentTheme(siteId),
  });

  // Slug tenant hidup di /settings, bukan di payload tema.
  const settingsQ = useQuery({
    queryKey: ["tenant-settings-slug"],
    queryFn: fetchTenantSlug,
    staleTime: 5 * 60_000,
  });

  const [template, setTemplate] = React.useState<TemplateId>("sporty");
  const [color, setColor] = React.useState(TEMPLATE_PRESET.sporty.color);
  const [font, setFont] = React.useState(TEMPLATE_PRESET.sporty.font);
  const [logoUrl, setLogoUrl] = React.useState("");
  const [form, setForm] = React.useState<FormState>(EMPTY_FORM);
  const formRef = React.useRef<FormState>(form);
  formRef.current = form;
  const galeriSaveTimerRef = React.useRef<number | null>(null);
  const faqSaveTimerRef = React.useRef<number | null>(null);
  const seoSaveTimerRef = React.useRef<number | null>(null);
  const skipNextQuerySyncRef = React.useRef(false);
  const [galeriSavedAt, setGaleriSavedAt] = React.useState(0);
  const [faqSavedAt, setFaqSavedAt] = React.useState(0);
  const [seoSavedAt, setSeoSavedAt] = React.useState(0);
  const [errors, setErrors] = React.useState<FieldErrors>({});
  const [banner, setBanner] = React.useState<{
    tone: "ok" | "danger" | "warn";
    title: string;
    detail?: string;
  } | null>(null);

  React.useEffect(() => {
    if (!query.data) return;
    if (skipNextQuerySyncRef.current) {
      skipNextQuerySyncRef.current = false;
      return;
    }
    const { theme, form: loaded } = query.data;
    const nextTemplate = (theme.template_id as TemplateId) ?? "sporty";
    setTemplate(nextTemplate);
    setColor(theme.primary_color || TEMPLATE_PRESET[nextTemplate].color);
    setFont(theme.font || TEMPLATE_PRESET[nextTemplate].font);
    setLogoUrl(theme.logo_url ?? "");
    setForm(loaded);
    setErrors({});
  }, [query.data]);

  const baseline = React.useMemo(() => {
    if (!query.data) return null;
    const { theme, form: loaded } = query.data;
    const nextTemplate = (theme.template_id as TemplateId) ?? "sporty";
    return {
      template: nextTemplate,
      color: theme.primary_color || TEMPLATE_PRESET[nextTemplate].color,
      font: theme.font || TEMPLATE_PRESET[nextTemplate].font,
      logoUrl: theme.logo_url ?? "",
      form: loaded,
    };
  }, [query.data]);

  const isDirty = React.useMemo(() => {
    if (!baseline) return false;
    if (active === "tema") {
      return (
        template !== baseline.template ||
        color.toUpperCase() !== baseline.color.toUpperCase() ||
        font !== baseline.font ||
        logoUrl !== baseline.logoUrl ||
        JSON.stringify(form.hero) !== JSON.stringify(baseline.form.hero)
      );
    }
    return JSON.stringify(form[active]) !== JSON.stringify(baseline.form[active]);
  }, [active, baseline, color, font, form, logoUrl, template]);

  function resetActive() {
    if (!baseline) return;
    if (active === "tema") {
      setTemplate(baseline.template);
      setColor(baseline.color);
      setFont(baseline.font);
      setLogoUrl(baseline.logoUrl);
      patchForm({ hero: baseline.form.hero });
    } else {
      patchForm({ [active]: baseline.form[active] } as Partial<FormState>);
    }
    setErrors({});
    setBanner(null);
  }

  function applyTemplate(next: TemplateId) {
    setTemplate(next);
    setColor(TEMPLATE_PRESET[next].color);
    setFont(TEMPLATE_PRESET[next].font);
  }

  function patchForm(patch: Partial<FormState>) {
    setForm((prev) => ({ ...prev, ...patch }));
  }

  function toggleSection(section: ContentSectionName, value: boolean) {
    setForm((prev) => ({ ...prev, enabled: { ...prev.enabled, [section]: value } }));
  }

  const saveGaleri = useMutation({
    mutationFn: async (nextGaleri: PhotoItem[]) => {
      await saveSingleSection(siteId, { ...formRef.current, galeri: nextGaleri }, "galeri");
      return nextGaleri;
    },
    onSuccess: (nextGaleri) => {
      skipNextQuerySyncRef.current = true;
      qc.setQueryData<typeof query.data>(["content-theme", siteId], (prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          form: { ...prev.form, galeri: nextGaleri },
        };
      });
      setGaleriSavedAt(Date.now());
      setBanner(null);
    },
    onError: (err) => {
      const message = apiErrorMessage(err, "Gagal menyimpan Galeri");
      toast({ title: "Gagal menyimpan galeri", description: message, tone: "danger" });
    },
  });

  function updateGaleri(nextGaleri: PhotoItem[], immediate = true) {
    formRef.current = { ...formRef.current, galeri: nextGaleri };
    patchForm({ galeri: nextGaleri });
    if (galeriSaveTimerRef.current !== null) {
      window.clearTimeout(galeriSaveTimerRef.current);
      galeriSaveTimerRef.current = null;
    }
    if (immediate) {
      saveGaleri.mutate(nextGaleri);
    } else {
      galeriSaveTimerRef.current = window.setTimeout(() => {
        saveGaleri.mutate(formRef.current.galeri);
        galeriSaveTimerRef.current = null;
      }, 600);
    }
  }

  const saveFaq = useMutation({
    mutationFn: async (nextFaq: FormState["faq"]) => {
      await saveSingleSection(siteId, { ...formRef.current, faq: nextFaq }, "faq");
      return nextFaq;
    },
    onSuccess: (nextFaq) => {
      skipNextQuerySyncRef.current = true;
      qc.setQueryData<typeof query.data>(["content-theme", siteId], (prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          form: { ...prev.form, faq: nextFaq },
        };
      });
      setFaqSavedAt(Date.now());
      setBanner(null);
    },
    onError: (err) => {
      const message = apiErrorMessage(err, "Gagal menyimpan FAQ");
      toast({ title: "Gagal menyimpan FAQ", description: message, tone: "danger" });
    },
  });

  function updateFaq(nextFaq: FormState["faq"], immediate = false) {
    formRef.current = { ...formRef.current, faq: nextFaq };
    patchForm({ faq: nextFaq });
    if (faqSaveTimerRef.current !== null) {
      window.clearTimeout(faqSaveTimerRef.current);
      faqSaveTimerRef.current = null;
    }
    const validFaq = nextFaq.filter((it) => it.q.trim() && it.a.trim());
    // Jangan kirim item yang masih kosong/setengah jadi ke API.
    const hasPartial = nextFaq.some(
      (it) => (it.q.trim() && !it.a.trim()) || (!it.q.trim() && it.a.trim()),
    );
    if (immediate) {
      if (!hasPartial) saveFaq.mutate(validFaq);
    } else {
      faqSaveTimerRef.current = window.setTimeout(() => {
        const latest = formRef.current.faq;
        const latestPartial = latest.some(
          (it) => (it.q.trim() && !it.a.trim()) || (!it.q.trim() && it.a.trim()),
        );
        if (!latestPartial) {
          saveFaq.mutate(latest.filter((it) => it.q.trim() && it.a.trim()));
        }
        faqSaveTimerRef.current = null;
      }, 600);
    }
  }

  const saveSeo = useMutation({
    mutationFn: async (nextSeo: FormState["seo"]) => {
      await saveSingleSection(siteId, { ...formRef.current, seo: nextSeo }, "seo");
      return nextSeo;
    },
    onSuccess: (nextSeo) => {
      skipNextQuerySyncRef.current = true;
      qc.setQueryData<typeof query.data>(["content-theme", siteId], (prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          form: { ...prev.form, seo: nextSeo },
        };
      });
      setSeoSavedAt(Date.now());
      setBanner(null);
    },
    onError: (err) => {
      const message = apiErrorMessage(err, "Gagal menyimpan SEO");
      toast({ title: "Gagal menyimpan SEO", description: message, tone: "danger" });
    },
  });

  function updateSeo(nextSeo: FormState["seo"], immediate = false) {
    formRef.current = { ...formRef.current, seo: nextSeo };
    patchForm({ seo: nextSeo });
    if (seoSaveTimerRef.current !== null) {
      window.clearTimeout(seoSaveTimerRef.current);
      seoSaveTimerRef.current = null;
    }
    if (immediate) {
      saveSeo.mutate(nextSeo);
    } else {
      seoSaveTimerRef.current = window.setTimeout(() => {
        saveSeo.mutate(formRef.current.seo);
        seoSaveTimerRef.current = null;
      }, 600);
    }
  }

  React.useEffect(() => {
    return () => {
      if (galeriSaveTimerRef.current !== null) window.clearTimeout(galeriSaveTimerRef.current);
      if (faqSaveTimerRef.current !== null) window.clearTimeout(faqSaveTimerRef.current);
      if (seoSaveTimerRef.current !== null) window.clearTimeout(seoSaveTimerRef.current);
    };
  }, []);

  const saveActive = useMutation({
    mutationFn: async (target: NavKey) => {
      if (target === "tema") {
        await Promise.all([
          saveThemeOnly(siteId, {
            template_id: template,
            primary_color: color,
            font,
            logo_url: logoUrl,
          }),
          saveSingleSection(siteId, form, "hero"),
        ]);
      } else {
        await saveSingleSection(siteId, form, target);
      }
      return target;
    },
    onSuccess: (target) => {
      void qc.invalidateQueries({ queryKey: ["content-theme"] });
      const label = NAV_LABEL[target];
      setBanner(null);
      toast({ title: `${label} tersimpan`, tone: "ok" });
    },
    onError: (err) => {
      const message = apiErrorMessage(err, `Gagal menyimpan ${NAV_LABEL[active]}`);
      setBanner({ tone: "danger", title: "Gagal menyimpan.", detail: message });
      toast({ title: "Gagal menyimpan", description: message, tone: "danger" });
    },
  });

  function submitActive() {
    const checkKey = active === "tema" ? "hero" : active;
    const allErrors = validateContent(form);
    const sectionErrors: FieldErrors = {};
    for (const [k, v] of Object.entries(allErrors)) {
      if (k === checkKey || k.startsWith(`${checkKey}.`)) sectionErrors[k] = v;
    }
    setErrors((prev) => {
      const next: FieldErrors = {};
      for (const [k, v] of Object.entries(prev)) {
        if (k !== checkKey && !k.startsWith(`${checkKey}.`)) next[k] = v;
      }
      return { ...next, ...sectionErrors };
    });
    if (errorCount(sectionErrors) > 0) {
      setBanner({
        tone: "warn",
        title: `Ada ${errorCount(sectionErrors)} isian di ${NAV_LABEL[active]} yang belum benar.`,
        detail: firstError(sectionErrors) ?? "Periksa kolom yang ditandai merah.",
      });
      return;
    }
    setBanner(null);
    saveActive.mutate(active);
  }

  const tenantSlug = settingsQ.data ?? "";
  const previewBase = tenantSlug;

  if (query.isError) {
    return (
      <div className="flex flex-col gap-4">
        <PageHeader title="Website Booking" />
        <ErrorState onRetry={() => void query.refetch()} />
      </div>
    );
  }

  const activeIsAdvanced =
    active === "instruktur" ||
    active === "kelas" ||
    active === "testimoni" ||
    active === "kebijakan" ||
    active === "panduan_pemula";

  const isCenteredForm =
    active !== "tema" && active !== "galeri" && active !== "faq" && active !== "seo";

  return (
    <div className={clsx("flex flex-col gap-5", isCenteredForm && "mx-auto w-full max-w-[820px]")}>
      <PageHeader
        title={activeIsAdvanced ? NAV_LABEL[active] : "Website Booking"}
        description={
          activeIsAdvanced
            ? `Kelola ${NAV_LABEL[active].toLowerCase()} yang tampil di halaman booking.`
            : `${NAV_LABEL[active]} · atur tampilan dan konten situs self-booking milikmu.`
        }
        actions={<OpenSiteButton slug={previewBase} />}
      />

      {!query.isLoading && !activeIsAdvanced ? (
        <WebsiteReadinessCard
          override={{
            hasLogo: Boolean(logoUrl.trim()),
            hasHero: Boolean(form.hero.title.trim()),
            galeriCount: form.galeri.length,
            faqCount: form.faq.filter((f) => f.q.trim() && f.a.trim()).length,
          }}
          activeSection={active}
        />
      ) : null}

      {banner ? (
        <Banner tone={banner.tone} title={banner.title} onDismiss={() => setBanner(null)}>
          {banner.detail}
        </Banner>
      ) : null}

      {query.isLoading ? (
        <LoadingState rows={5} />
      ) : (
        <div className="flex flex-col gap-5">
          {/* Area editor — Tampilan, Galeri, FAQ & SEO full width, form tunggal rata tengah */}
          <div className="flex min-w-0 flex-col gap-4">
            {active === "tema" ? (
              <ThemeCard
                template={template}
                color={color}
                font={font}
                logoUrl={logoUrl}
                form={form}
                errors={errors}
                slug={previewBase}
                onTemplate={applyTemplate}
                onColor={setColor}
                onFont={setFont}
                onLogoUrl={setLogoUrl}
                onHero={(hero) => patchForm({ hero })}
              />
            ) : active === "seo" ? (
              <SeoCard
                seo={form.seo}
                heroTitle={form.hero.title}
                logoUrl={logoUrl}
                color={color}
                slug={previewBase}
                saving={saveSeo.isPending}
                savedAt={seoSavedAt}
                onChange={updateSeo}
              />
            ) : active === "fasilitas" ? (
              <FasilitasCard
                items={form.fasilitas}
                errors={errors}
                onChange={(fasilitas) => patchForm({ fasilitas })}
                slug={previewBase}
              />
            ) : active === "galeri" ? (
              <GaleriCard
                items={form.galeri}
                saving={saveGaleri.isPending}
                savedAt={galeriSavedAt}
                onChange={updateGaleri}
              />
            ) : active === "faq" ? (
              <FaqCard
                items={form.faq}
                color={color}
                font={font}
                saving={saveFaq.isPending}
                savedAt={faqSavedAt}
                onChange={updateFaq}
              />
            ) : activeIsAdvanced ? (
              <AdvancedSectionEditors
                only={active}
                vertical={form.seo.vertical}
                instruktur={form.instruktur}
                kelas={form.kelas}
                testimoni={form.testimoni}
                kebijakan={form.kebijakan}
                panduanPemula={form.panduan_pemula}
                enabled={form.enabled}
                errors={errors}
                slug={previewBase}
                onInstruktur={(instruktur) => patchForm({ instruktur })}
                onKelas={(kelas) => patchForm({ kelas })}
                onTestimoni={(testimoni) => patchForm({ testimoni })}
                onKebijakan={(kebijakan) => patchForm({ kebijakan })}
                onPanduanPemula={(panduan_pemula) => patchForm({ panduan_pemula })}
                onToggleSection={toggleSection}
              />
            ) : null}

            {/* Bar simpan mengambang — hanya muncul saat ada perubahan (galeri, faq & seo auto-save) */}
            {active !== "galeri" &&
            active !== "faq" &&
            active !== "seo" &&
            (isDirty || saveActive.isPending) ? (
              <div className="sticky bottom-4 z-10 mt-2 flex flex-wrap items-center justify-between gap-3 rounded-[16px] border border-hairline-soft bg-elevated/92 px-5 py-3 shadow-[var(--shadow-ambient-strong)] backdrop-blur-md">
                <div className="flex min-w-0 items-center gap-2.5">
                  <span
                    className="h-2 w-2 shrink-0 rounded-full bg-[var(--status-warn-fg)]"
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-[12.5px] font-semibold text-fg">
                      Perubahan belum disimpan
                    </p>
                    <p className="truncate text-[12px] text-muted">
                      {NAV_LABEL[active]} · simpan agar langsung tayang di situs booking.
                    </p>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={resetActive}
                    disabled={saveActive.isPending}
                  >
                    Batal
                  </Button>
                  <Button
                    size="md"
                    leadingIcon={<IconCheck size={14} />}
                    onClick={submitActive}
                    disabled={saveActive.isPending}
                    className="px-5"
                  >
                    {saveActive.isPending ? "Menyimpan…" : `Simpan ${NAV_LABEL[active]}`}
                  </Button>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}

/* ------------------------------ guide helpers ----------------------------- */

function SectionTip({ text }: { text: string }) {
  return (
    <p className="rounded-[10px] border border-hairline-soft bg-bg/60 px-3 py-2 text-[12px] leading-relaxed text-muted">
      <span className="font-semibold text-fg">Tips:</span> {text}
    </p>
  );
}

/* ------------------------------ header action ----------------------------- */

function OpenSiteButton({ slug }: { slug: string }) {
  const url = publicSiteUrl(slug);
  if (!url) {
    return (
      <Button size="sm" variant="secondary" disabled title="Slug tenant belum diketahui">
        Lihat halaman
      </Button>
    );
  }
  return (
    <Button
      size="sm"
      variant="secondary"
      leadingIcon={<IconExternal size={13} />}
      onClick={() => window.open(url, "_blank", "noopener,noreferrer")}
    >
      Lihat halaman
    </Button>
  );
}

/** Tautan pratinjau per section; nonaktif bila slug belum diketahui. */
function PreviewLink({ slug, anchor }: { slug: string; anchor: string }) {
  const url = publicSectionUrl(slug, anchor);
  if (!url) {
    return (
      <span className="text-[12px] text-muted" title="Slug tenant belum diketahui">
        Pratinjau
      </span>
    );
  }
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-1 text-[12px] font-medium text-primary underline underline-offset-4 hover:text-primary-hover"
    >
      <IconEye size={12} />
      Pratinjau #{anchor}
    </a>
  );
}

/* ----------------------------- section editors ---------------------------- */

function CardTitleRow({
  title,
  hint,
  anchor,
  slug,
}: {
  title: string;
  hint?: string;
  anchor?: string;
  slug: string;
}) {
  return (
    <Card.Header
      title={title}
      action={
        anchor ? (
          <div className="flex items-center gap-2">
            {hint ? <span className="text-[12px] text-muted">{hint}</span> : null}
            <PreviewLink slug={slug} anchor={anchor} />
          </div>
        ) : hint ? (
          <span className="text-[12px] text-muted">{hint}</span>
        ) : undefined
      }
    />
  );
}

function FasilitasCard({
  items,
  errors,
  onChange,
  slug,
}: {
  items: FormState["fasilitas"];
  errors: FieldErrors;
  onChange: (next: FormState["fasilitas"]) => void;
  slug: string;
}) {
  const [customIcon, setCustomIcon] = React.useState<Record<string, string>>({});

  function update(id: string, patch: Partial<FormState["fasilitas"][number]>) {
    onChange(items.map((it) => (it.id === id ? { ...it, ...patch } : it)));
  }

  function add() {
    onChange([
      ...items,
      { id: rowId("fas"), judul: "", deskripsi: "", ikon: ICON_OPTIONS[0]?.value ?? "" },
    ]);
  }

  function remove(id: string) {
    onChange(items.filter((it) => it.id !== id));
  }

  return (
    <Card>
      <CardTitleRow
        title="Fasilitas"
        hint={`${items.length} baris`}
        anchor="fasilitas"
        slug={slug}
      />
      <Card.Body className="flex flex-col gap-2.5">
        {items.length === 0 ? (
          <p className="rounded-[var(--control-radius)] border border-dashed border-hairline px-3 py-4 text-center text-[12px] text-muted">
            Belum ada fasilitas. Tambahkan mis. parkir, shower, atau wifi.
          </p>
        ) : null}
        {items.map((item, index) => {
          const known = ICON_OPTIONS.some((o) => o.value === item.ikon);
          const isCustom = customIcon[item.id] === ICON_CUSTOM || (item.ikon !== "" && !known);
          return (
            <div
              key={item.id}
              className="flex flex-col gap-2 rounded-[var(--control-radius)] border border-hairline bg-control p-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="meta-label font-tabular">Fasilitas {index + 1}</span>
                <Button
                  size="xs"
                  variant="ghost"
                  onClick={() => remove(item.id)}
                  aria-label={`Hapus fasilitas ${index + 1}`}
                  leadingIcon={<IconTrash size={12} />}
                >
                  Hapus
                </Button>
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                <Field label="Nama" required error={errors[`fasilitas.${index}.judul`]}>
                  <Input
                    value={item.judul}
                    aria-invalid={Boolean(errors[`fasilitas.${index}.judul`])}
                    onChange={(e) => update(item.id, { judul: e.target.value })}
                    placeholder="Parkir gratis"
                  />
                </Field>
                <Field label="Ikon">
                  <Select
                    className="w-full"
                    value={isCustom ? ICON_CUSTOM : item.ikon}
                    onChange={(value) => {
                      if (value === ICON_CUSTOM) {
                        setCustomIcon((prev) => ({ ...prev, [item.id]: ICON_CUSTOM }));
                        update(item.id, { ikon: known ? "" : item.ikon });
                      } else {
                        setCustomIcon((prev) => {
                          const next = { ...prev };
                          delete next[item.id];
                          return next;
                        });
                        update(item.id, { ikon: value });
                      }
                    }}
                    options={[...ICON_OPTIONS, { value: ICON_CUSTOM, label: "Nama ikon lain…" }]}
                  />
                </Field>
              </div>
              {isCustom ? (
                <Field
                  label="Nama ikon kustom"
                  hint="Huruf kecil dan tanda hubung, mis. ruang-laktasi."
                >
                  <Input
                    value={item.ikon}
                    onChange={(e) => update(item.id, { ikon: e.target.value })}
                    placeholder="ruang-laktasi"
                  />
                </Field>
              ) : null}
              <Field label="Deskripsi (opsional)">
                <Textarea
                  className="min-h-[48px]"
                  value={item.deskripsi}
                  onChange={(e) => update(item.id, { deskripsi: e.target.value })}
                  placeholder="Area parkir luas di dalam gedung."
                />
              </Field>
            </div>
          );
        })}
        <Button size="sm" variant="secondary" onClick={add} leadingIcon={<IconPlus size={12} />}>
          Tambah fasilitas
        </Button>
      </Card.Body>
    </Card>
  );
}

function GaleriCard({
  items,
  saving,
  savedAt,
  onChange,
}: {
  items: PhotoItem[];
  saving: boolean;
  savedAt: number;
  onChange: (next: PhotoItem[], immediate?: boolean) => void;
}) {
  const [showSaved, setShowSaved] = React.useState(false);

  React.useEffect(() => {
    if (!savedAt) return;
    setShowSaved(true);
    const t = window.setTimeout(() => setShowSaved(false), 2000);
    return () => window.clearTimeout(t);
  }, [savedAt]);

  function update(id: string, patch: Partial<PhotoItem>) {
    const next = items.map((it) => (it.id === id ? { ...it, ...patch } : it));
    onChange(next, "url" in patch);
  }
  function remove(id: string) {
    onChange(
      items.filter((it) => it.id !== id),
      true,
    );
  }
  function add(row: PhotoItem) {
    onChange([...items, row], true);
  }

  return (
    <Card>
      <Card.Header
        title="Galeri"
        action={
          saving ? (
            <span className="text-[12px] font-medium text-muted">Menyimpan…</span>
          ) : showSaved ? (
            <span className="inline-flex items-center gap-1 text-[12px] font-medium text-[var(--status-ok-fg)]">
              <IconCheck size={12} />
              Tersimpan
            </span>
          ) : undefined
        }
      />
      <Card.Body className="flex flex-col gap-2.5">
        <ImageListField
          items={items}
          onChange={update}
          onAdd={add}
          onRemove={remove}
          onReorder={(next) => onChange(next, true)}
          folder="galeri"
          addLabel="Tambah foto"
        />
        <SectionTip text="Foto pertama jadi sampul utama. Tarik foto untuk mengatur urutan, klik untuk menambah caption." />
      </Card.Body>
    </Card>
  );
}

function FaqCard({
  items,
  color,
  font,
  saving,
  savedAt,
  onChange,
}: {
  items: FormState["faq"];
  color: string;
  font: string;
  saving: boolean;
  savedAt: number;
  onChange: (next: FormState["faq"], immediate?: boolean) => void;
}) {
  const [expandedId, setExpandedId] = React.useState<string | null>(null);
  const [previewOpenId, setPreviewOpenId] = React.useState<string | null>(null);
  const [dragId, setDragId] = React.useState<string | null>(null);
  const [overId, setOverId] = React.useState<string | null>(null);
  const [showSaved, setShowSaved] = React.useState(false);

  React.useEffect(() => {
    if (!savedAt) return;
    setShowSaved(true);
    const t = window.setTimeout(() => setShowSaved(false), 2000);
    return () => window.clearTimeout(t);
  }, [savedAt]);

  function update(id: string, patch: Partial<FormState["faq"][number]>) {
    onChange(
      items.map((it) => (it.id === id ? { ...it, ...patch } : it)),
      false,
    );
  }
  function add() {
    const id = rowId("faq");
    onChange([...items, { id, q: "", a: "" }], false);
    setExpandedId(id);
  }
  function remove(id: string) {
    if (expandedId === id) setExpandedId(null);
    if (previewOpenId === id) setPreviewOpenId(null);
    onChange(
      items.filter((it) => it.id !== id),
      true,
    );
  }
  function moveItem(fromIndex: number, toIndex: number) {
    if (fromIndex === toIndex || toIndex < 0 || toIndex >= items.length) return;
    const next = [...items];
    const [moved] = next.splice(fromIndex, 1);
    next.splice(toIndex, 0, moved);
    onChange(next, true);
  }

  const previewItems = items.filter((it) => it.q.trim() || it.a.trim());

  return (
    <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_380px] xl:grid-cols-[minmax(0,1fr)_420px]">
      <Card>
        <Card.Header
          title="FAQ"
          action={
            <div className="flex items-center gap-3">
              {saving ? (
                <span className="text-[12px] font-medium text-muted">Menyimpan…</span>
              ) : showSaved ? (
                <span className="inline-flex items-center gap-1 text-[12px] font-medium text-[var(--status-ok-fg)]">
                  <IconCheck size={12} />
                  Tersimpan
                </span>
              ) : null}
              <Button
                size="sm"
                variant="secondary"
                onClick={add}
                leadingIcon={<IconPlus size={12} />}
              >
                Tambah FAQ
              </Button>
            </div>
          }
        />
        <Card.Body className="flex flex-col gap-2">
          {items.length === 0 ? (
            <div className="flex flex-col items-center gap-2 rounded-[12px] border border-dashed border-hairline px-4 py-8 text-center">
              <p className="text-[12.5px] font-medium text-fg">Belum ada FAQ</p>
              <p className="max-w-[300px] text-[12px] text-muted">
                Tambahkan pertanyaan yang sering ditanyakan pelanggan agar halaman booking lebih
                jelas.
              </p>
              <Button
                size="sm"
                variant="secondary"
                onClick={add}
                leadingIcon={<IconPlus size={12} />}
                className="mt-1"
              >
                Tambah FAQ pertama
              </Button>
            </div>
          ) : null}

          {items.map((item, index) => {
            const isOpen = expandedId === item.id;
            const isPartial =
              (item.q.trim() && !item.a.trim()) || (!item.q.trim() && item.a.trim());
            const isDragging = dragId === item.id;
            const isOver = overId === item.id && dragId !== null && dragId !== item.id;

            return (
              // biome-ignore lint/a11y/noStaticElementInteractions: HTML5 drag-and-drop reorder container
              <div
                key={item.id}
                draggable={!isOpen}
                onDragStart={(e) => {
                  setDragId(item.id);
                  e.dataTransfer.effectAllowed = "move";
                  e.dataTransfer.setData("text/plain", item.id);
                }}
                onDragOver={(e) => {
                  if (!dragId) return;
                  e.preventDefault();
                  e.dataTransfer.dropEffect = "move";
                  if (overId !== item.id) setOverId(item.id);
                }}
                onDragLeave={() => {
                  if (overId === item.id) setOverId(null);
                }}
                onDrop={(e) => {
                  if (!dragId) return;
                  e.preventDefault();
                  const fromIdx = items.findIndex((it) => it.id === dragId);
                  moveItem(fromIdx, index);
                  setDragId(null);
                  setOverId(null);
                }}
                onDragEnd={() => {
                  setDragId(null);
                  setOverId(null);
                }}
                className={clsx(
                  "overflow-hidden rounded-[12px] border transition-[border-color,background-color,box-shadow,opacity] duration-[var(--dur-fast)] ease-soft",
                  isDragging && "opacity-45",
                  isOver
                    ? "border-primary ring-2 ring-primary/30"
                    : isOpen
                      ? "border-hairline bg-elevated shadow-[var(--shadow-ambient)]"
                      : "border-hairline-soft bg-control hover:border-hairline",
                )}
              >
                <div className="flex items-center gap-2.5 px-3 py-2.5">
                  <button
                    type="button"
                    onClick={() => setExpandedId(isOpen ? null : item.id)}
                    aria-expanded={isOpen}
                    className="flex min-w-0 flex-1 items-center gap-3 text-left"
                  >
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-[7px] bg-hairline-soft font-tabular text-[12px] font-semibold text-muted">
                      {index + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p
                        className={clsx(
                          "truncate text-[13px] font-medium",
                          item.q.trim() ? "text-fg" : "text-muted",
                        )}
                      >
                        {item.q.trim() || "Pertanyaan baru…"}
                      </p>
                      {!isOpen && item.a.trim() ? (
                        <p className="truncate text-[12px] text-muted">{item.a}</p>
                      ) : !isOpen && isPartial ? (
                        <p className="text-[12px] text-[var(--status-warn-fg)]">
                          Lengkapi pertanyaan & jawaban untuk menyimpan
                        </p>
                      ) : null}
                    </div>
                  </button>

                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => remove(item.id)}
                      aria-label={`Hapus FAQ ${index + 1}`}
                      title="Hapus FAQ"
                      className="flex h-7 w-7 items-center justify-center rounded-[8px] text-muted transition-colors hover:bg-[var(--status-danger-bg)] hover:text-[var(--status-danger-fg)]"
                    >
                      <IconTrash size={13} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setExpandedId(isOpen ? null : item.id)}
                      aria-label={isOpen ? "Tutup FAQ" : "Buka FAQ"}
                      className="flex h-7 w-7 items-center justify-center rounded-[8px] text-muted transition-colors hover:bg-hairline-soft hover:text-fg"
                    >
                      <IconChevronDown
                        size={14}
                        className={clsx(
                          "transition-transform duration-[var(--dur-fast)] ease-soft",
                          isOpen && "rotate-180",
                        )}
                      />
                    </button>
                  </div>
                </div>

                {isOpen ? (
                  <div className="flex flex-col gap-3 border-t border-hairline-soft bg-bg/40 px-3.5 py-3">
                    <Field label="Pertanyaan">
                      <Input
                        value={item.q}
                        onChange={(e) => update(item.id, { q: e.target.value })}
                        placeholder="Bisa reschedule?"
                      />
                    </Field>
                    <Field label="Jawaban">
                      <Textarea
                        className="min-h-[64px]"
                        value={item.a}
                        onChange={(e) => update(item.id, { a: e.target.value })}
                        placeholder="Bisa, gratis sampai H-1 lewat WhatsApp admin."
                      />
                    </Field>
                    {isPartial ? (
                      <p className="text-[12px] text-[var(--status-warn-fg)]">
                        Lengkapi pertanyaan & jawaban agar tersimpan otomatis.
                      </p>
                    ) : null}
                  </div>
                ) : null}
              </div>
            );
          })}
        </Card.Body>
      </Card>

      {/* Kolom kanan: Live preview FAQ sticky */}
      <Card className="lg:sticky lg:top-20">
        <Card.Header title="Live preview" />
        <Card.Body>
          <div className="rounded-[12px] border border-hairline-soft bg-bg p-4">
            <p
              className="text-[13px] font-bold tracking-[-0.02em] text-fg"
              style={{ fontFamily: font }}
            >
              Pertanyaan umum
            </p>
            <div className="mt-3 flex flex-col divide-y divide-hairline-soft rounded-[10px] border border-hairline-soft bg-elevated">
              {previewItems.length === 0 ? (
                <p className="px-3.5 py-6 text-center text-[12px] text-muted">
                  Tampilan FAQ di situs booking akan muncul di sini.
                </p>
              ) : (
                previewItems.map((it) => {
                  const opened = previewOpenId === it.id;
                  return (
                    <div key={it.id} className="px-3.5 py-2.5">
                      <button
                        type="button"
                        onClick={() => setPreviewOpenId(opened ? null : it.id)}
                        className="flex w-full items-center justify-between gap-2 text-left"
                      >
                        <span
                          className="text-[12px] font-semibold text-fg"
                          style={{ fontFamily: font }}
                        >
                          {it.q.trim() || "Pertanyaan…"}
                        </span>
                        <span className="shrink-0" style={{ color }}>
                          <IconChevronDown
                            size={13}
                            className={clsx(
                              "transition-transform duration-[var(--dur-fast)] ease-soft",
                              opened && "rotate-180",
                            )}
                          />
                        </span>
                      </button>
                      {opened ? (
                        <p className="mt-1.5 text-[12px] leading-relaxed text-muted">
                          {it.a.trim() || "Jawaban belum diisi."}
                        </p>
                      ) : null}
                    </div>
                  );
                })
              )}
            </div>
          </div>
          <div className="mt-3">
            <SectionTip text="Tulis 3–5 pertanyaan tersering (reschedule, parkir, pembayaran) supaya admin tidak menjawab ulang di WhatsApp." />
          </div>
        </Card.Body>
      </Card>
    </div>
  );
}

/* -------------------------------- tema/SEO -------------------------------- */

const TEMPLATE_ORDER: TemplateId[] = ["sporty", "clinical", "wellness"];

const TEMPLATE_RADIUS: Record<TemplateId, string> = {
  sporty: "8px",
  clinical: "10px",
  wellness: "18px",
};

function TemplateMiniHero({
  id,
  presetColor,
  presetFont,
  title,
  logoUrl,
}: {
  id: TemplateId;
  presetColor: string;
  presetFont: string;
  title: string;
  logoUrl: string;
}) {
  const radius = TEMPLATE_RADIUS[id];
  const cardRadius = id === "wellness" ? "12px" : id === "clinical" ? "8px" : "6px";
  return (
    <div
      className="relative flex aspect-[16/10] w-full flex-col justify-between overflow-hidden rounded-[10px] border border-hairline-soft bg-elevated p-2.5"
      style={{
        backgroundImage: `linear-gradient(155deg, ${presetColor}16 0%, transparent 62%)`,
      }}
      aria-hidden="true"
    >
      {/* Mini header */}
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-1.5">
          {logoUrl ? (
            <img src={logoUrl} alt="" className="h-3 w-3 rounded-[3px] object-cover" />
          ) : (
            <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: presetColor }} />
          )}
          <span className="h-1.5 w-9 rounded-full bg-fg/20" />
        </span>
        <span className="flex items-center gap-1">
          <span className="h-1 w-3.5 rounded-full bg-fg/15" />
          <span className="h-1 w-3.5 rounded-full bg-fg/15" />
        </span>
      </div>

      {/* Mini hero copy */}
      <div className="my-auto pt-1.5">
        <span
          className="inline-block h-1 w-5 rounded-full"
          style={{ backgroundColor: presetColor }}
        />
        <p
          className="mt-1.5 line-clamp-2 text-[12px] font-bold leading-[1.18] tracking-[-0.02em] text-fg"
          style={{ fontFamily: presetFont }}
        >
          {title}
        </p>
        <p className="mt-1 line-clamp-1 text-[9px] text-muted">
          Booking slot real-time, langsung main.
        </p>
      </div>

      {/* Mini action row + accent card */}
      <div className="flex items-center justify-between gap-2 pt-1">
        <span
          className="inline-flex h-5 items-center px-2.5 text-[8.5px] font-semibold text-white"
          style={{ backgroundColor: presetColor, borderRadius: radius }}
        >
          Pilih jadwal
        </span>
        <span
          className="h-3.5 w-10 border border-hairline bg-elevated/90"
          style={{ borderRadius: cardRadius }}
        />
      </div>
    </div>
  );
}

function ThemeCard({
  template,
  color,
  font,
  logoUrl,
  form,
  errors,
  slug,
  onTemplate,
  onColor,
  onFont,
  onLogoUrl,
  onHero,
}: {
  template: TemplateId;
  color: string;
  font: string;
  logoUrl: string;
  form: FormState;
  errors: FieldErrors;
  slug: string;
  onTemplate: (next: TemplateId) => void;
  onColor: (next: string) => void;
  onFont: (next: string) => void;
  onLogoUrl: (next: string) => void;
  onHero: (next: FormState["hero"]) => void;
}) {
  const [previewId, setPreviewId] = React.useState<TemplateId | null>(null);
  const [viewport, setViewport] = React.useState<"desktop" | "mobile">("desktop");
  const previewPreset = previewId ? TEMPLATE_PRESET[previewId] : null;
  const previewColor = previewId === template ? color : (previewPreset?.color ?? color);
  const previewFont = previewId === template ? font : (previewPreset?.font ?? font);
  const price = Number(form.harga.per_jam);
  const activePreset = TEMPLATE_PRESET[template];

  return (
    <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_380px] xl:grid-cols-[minmax(0,1fr)_420px]">
      {/* Kolom kiri: template + brand + hero (compact) */}
      <div className="flex min-w-0 flex-col gap-3.5">
        <Card>
          <Card.Header title="Template halaman publik" meta="3 gaya visual" />
          <Card.Body className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {TEMPLATE_ORDER.map((id) => {
              const preset = TEMPLATE_PRESET[id];
              const selected = template === id;
              const displayColor = selected ? color : preset.color;
              const displayFont = selected ? font : preset.font;

              return (
                <article
                  key={id}
                  className={clsx(
                    "group flex flex-col gap-2.5 rounded-[var(--control-radius)] border p-2.5 transition-[border-color,background-color,box-shadow] ease-soft",
                    selected
                      ? "border-primary/60 bg-[var(--status-info-bg)]/30 shadow-[0_1px_2px_rgb(10_21_51/0.06)]"
                      : "border-hairline bg-control hover:border-accent/60",
                  )}
                >
                  <button
                    type="button"
                    onClick={() => onTemplate(id)}
                    aria-pressed={selected}
                    className="w-full rounded-[10px] text-left outline-none focus-visible:ring-[3px] focus-visible:ring-[rgb(79_125_240/0.28)]"
                  >
                    <TemplateMiniHero
                      id={id}
                      presetColor={displayColor}
                      presetFont={displayFont}
                      title={form.hero.title || "Booking lebih cepat"}
                      logoUrl={selected ? logoUrl : ""}
                    />
                  </button>

                  <div className="flex items-start justify-between gap-2 px-0.5">
                    <div className="min-w-0">
                      <p className="flex items-center gap-1.5 text-xs font-semibold text-fg">
                        {preset.label}
                        {selected ? (
                          <span className="inline-flex items-center gap-0.5 rounded-[var(--pill-radius)] bg-[var(--status-info-bg)] px-1.5 py-0.5 text-[10px] font-medium text-primary">
                            <IconCheck size={10} />
                            Dipakai
                          </span>
                        ) : null}
                      </p>
                      <p className="mt-0.5 truncate text-[12px] text-muted">{preset.mood}</p>
                      <p className="truncate text-[10.5px] text-muted/80">{preset.vertical}</p>
                    </div>

                    <button
                      type="button"
                      onClick={() => setPreviewId(id)}
                      title={`Pratinjau besar ${preset.label}`}
                      aria-label={`Pratinjau besar ${preset.label}`}
                      className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-[8px] border border-hairline bg-elevated text-muted transition-colors ease-soft hover:border-accent hover:text-fg"
                    >
                      <IconEye size={13} />
                    </button>
                  </div>
                </article>
              );
            })}
          </Card.Body>
        </Card>

        <Card>
          <Card.Header title="Identitas brand" />
          <Card.Body className="grid grid-cols-1 items-start gap-4 sm:grid-cols-2">
            {/* Kiri: Logo setengah lebar */}
            <ImageField
              label="Logo"
              hint="PNG/JPG/WebP maks 8 MB"
              value={logoUrl}
              alt="Logo"
              folder="logo"
              onChange={onLogoUrl}
            />

            {/* Kanan: Warna + Font stack compact */}
            <div className="flex flex-col gap-3">
              <div className="flex flex-col gap-2">
                <span className="text-xs font-medium text-fg">Warna primer</span>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={/^#[0-9a-fA-F]{6}$/.test(color) ? color : "#1D4ED8"}
                    onChange={(e) => onColor(e.target.value.toUpperCase())}
                    className="h-9 w-10 shrink-0 cursor-pointer rounded-[9px] border border-hairline bg-control p-0.5"
                    aria-label="Pilih warna primer"
                  />
                  <Input
                    value={color}
                    onChange={(e) => onColor(e.target.value)}
                    aria-label="Kode hex warna primer"
                    className="w-full font-mono text-xs uppercase"
                  />
                </div>
                <fieldset className="flex flex-wrap items-center gap-1.5" aria-label="Preset warna">
                  {COLOR_SWATCHES.map((swatch) => {
                    const isPicked = color.toUpperCase() === swatch.hex.toUpperCase();
                    return (
                      <button
                        key={swatch.hex}
                        type="button"
                        title={`${swatch.label} (${swatch.hex})`}
                        aria-label={`Pilih warna ${swatch.label}`}
                        aria-pressed={isPicked}
                        onClick={() => onColor(swatch.hex)}
                        className={clsx(
                          "relative flex h-6 w-6 items-center justify-center rounded-full border transition-transform duration-[var(--dur-fast)] ease-soft hover:scale-105",
                          isPicked ? "border-fg ring-2 ring-fg/15" : "border-black/10",
                        )}
                        style={{ backgroundColor: swatch.hex }}
                      >
                        {isPicked ? <IconCheck size={11} className="text-white" /> : null}
                      </button>
                    );
                  })}
                </fieldset>
              </div>

              <Field label="Font utama">
                <FilterDropdown
                  fullWidth
                  hideEmptyOption
                  ariaLabel="Pilih font"
                  placeholder="Pilih font…"
                  value={font}
                  onChange={onFont}
                  options={FONT_OPTIONS}
                />
              </Field>
            </div>
          </Card.Body>
        </Card>

        <Card>
          <Card.Header title="Teks hero" />
          <Card.Body className="flex flex-col gap-3">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field
                label="Eyebrow (opsional)"
                tooltip="Label kecil di atas judul utama. Contoh: Padel Club Jakarta Selatan."
              >
                <Input
                  value={form.hero.eyebrow}
                  onChange={(e) => onHero({ ...form.hero, eyebrow: e.target.value })}
                  placeholder="Studio Yoga di Bali"
                />
              </Field>
              <Field label="Judul utama" error={errors["hero.title"]}>
                <Input
                  value={form.hero.title}
                  aria-invalid={Boolean(errors["hero.title"])}
                  onChange={(e) => onHero({ ...form.hero, title: e.target.value })}
                  placeholder="Main padel di Kemang"
                />
              </Field>
            </div>
            <Field label="Subjudul" error={errors["hero.subtitle"]}>
              <Textarea
                className="min-h-[48px]"
                value={form.hero.subtitle}
                aria-invalid={Boolean(errors["hero.subtitle"])}
                onChange={(e) => onHero({ ...form.hero, subtitle: e.target.value })}
                placeholder="Lapangan indoor, buka setiap hari"
              />
            </Field>
          </Card.Body>
        </Card>
      </div>

      {/* Kolom kanan: Live preview sticky */}
      <Card className="lg:sticky lg:top-20">
        <Card.Header
          title="Live preview"
          action={
            <div className="flex items-center gap-1.5">
              <SegmentedControl
                size="sm"
                ariaLabel="Ukuran pratinjau"
                value={viewport}
                onChange={setViewport}
                options={[
                  { value: "desktop", label: "Desktop" },
                  { value: "mobile", label: "HP" },
                ]}
              />
              <button
                type="button"
                onClick={() => setPreviewId(template)}
                title="Perbesar pratinjau"
                aria-label="Perbesar pratinjau"
                className="inline-flex h-7 w-7 items-center justify-center rounded-[8px] border border-hairline bg-control text-muted transition-colors ease-soft hover:border-accent hover:text-fg"
              >
                <IconExternal size={12} />
              </button>
            </div>
          }
        />
        <Card.Body className="flex flex-col gap-3">
          {/* Canvas preview frame */}
          <div className="flex justify-center rounded-[12px] border border-hairline-soft bg-bg p-3">
            <div
              className={clsx(
                "w-full overflow-hidden rounded-[12px] border border-hairline bg-elevated shadow-[var(--shadow-ambient)] transition-[max-width] duration-[var(--dur-base)] ease-soft",
                viewport === "mobile" ? "max-w-[260px]" : "max-w-full",
              )}
            >
              {/* Mock browser chrome */}
              <div className="flex items-center gap-2 border-b border-hairline-soft bg-bg/70 px-3 py-1.5">
                <span className="flex items-center gap-1" aria-hidden="true">
                  <span className="h-1.5 w-1.5 rounded-full bg-fg/15" />
                  <span className="h-1.5 w-1.5 rounded-full bg-fg/15" />
                  <span className="h-1.5 w-1.5 rounded-full bg-fg/15" />
                </span>
                <span className="truncate font-mono text-[9.5px] text-muted">
                  {slug ? `/${slug}` : "/nama-tenant"}
                </span>
              </div>

              {/* Mock tenant navbar */}
              <div className="flex items-center justify-between gap-2 border-b border-hairline-soft px-3.5 py-2.5">
                <div className="flex min-w-0 items-center gap-2">
                  {logoUrl ? (
                    <img
                      src={logoUrl}
                      alt="Logo tenant"
                      className="h-5 w-5 shrink-0 rounded-[5px] object-cover"
                    />
                  ) : (
                    <span
                      className="flex h-5 w-5 shrink-0 items-center justify-center rounded-[5px] text-white"
                      style={{ backgroundColor: color }}
                    >
                      <CrystalMark size={11} />
                    </span>
                  )}
                  <span
                    className="truncate text-[12px] font-semibold text-fg"
                    style={{ fontFamily: font }}
                  >
                    {form.hero.eyebrow || activePreset.label}
                  </span>
                </div>
                {viewport === "desktop" ? (
                  <div className="flex items-center gap-2.5 text-[9.5px] text-muted">
                    <span>Fasilitas</span>
                    <span>Harga</span>
                    <span>FAQ</span>
                  </div>
                ) : (
                  <span className="h-3.5 w-3.5 rounded bg-fg/10" aria-hidden="true" />
                )}
              </div>

              {/* Mock hero */}
              <div
                className={clsx("text-center", viewport === "mobile" ? "px-4 py-7" : "px-5 py-9")}
                style={{
                  backgroundImage: `linear-gradient(180deg, ${color}18 0%, transparent 100%)`,
                }}
              >
                <p
                  className="mx-auto inline-flex rounded-[var(--pill-radius)] px-2.5 py-0.5 text-[9px] font-semibold"
                  style={{ backgroundColor: `${color}1f`, color }}
                >
                  {form.hero.eyebrow || activePreset.vertical}
                </p>
                <h3
                  className={clsx(
                    "mx-auto mt-3 font-bold leading-[1.18] tracking-[-0.025em] text-fg",
                    viewport === "mobile" ? "text-[16px]" : "text-[19px]",
                  )}
                  style={{ fontFamily: font }}
                >
                  {form.hero.title || "Booking Jadwal Lebih Cepat & Mudah"}
                </h3>
                <p className="mx-auto mt-2 max-w-[260px] text-[10.5px] leading-relaxed text-muted">
                  {form.hero.subtitle ||
                    "Lihat ketersediaan slot real-time, kunci jadwal favoritmu, dan langsung datang."}
                </p>
                <div className="mt-4 flex flex-col items-center justify-center gap-2">
                  <span
                    className="inline-flex h-8 items-center px-4 text-[10.5px] font-semibold text-white shadow-[0_1px_2px_rgb(10_21_51/0.14)]"
                    style={{
                      backgroundColor: color,
                      borderRadius: TEMPLATE_RADIUS[template],
                    }}
                  >
                    {form.hero.cta_text || "Pilih Jadwal"}
                  </span>
                  {price > 0 ? (
                    <span className="font-tabular text-[10px] text-muted">
                      Mulai {formatIDR(price)} / {form.harga.unit_label.trim() || "jam"}
                    </span>
                  ) : null}
                </div>
              </div>

              {/* Mini fasilitas strip */}
              {form.fasilitas.length > 0 ? (
                <div
                  className={clsx(
                    "grid gap-2 border-t border-hairline-soft bg-bg/40 p-3",
                    viewport === "mobile" ? "grid-cols-1" : "grid-cols-2",
                  )}
                >
                  {form.fasilitas.slice(0, 2).map((item, i) => (
                    <div
                      key={item.id ?? i}
                      className="rounded-[8px] border border-hairline-soft bg-elevated px-2.5 py-2"
                    >
                      <span
                        className="inline-block h-1 w-4 rounded-full"
                        style={{ backgroundColor: color }}
                        aria-hidden="true"
                      />
                      <p
                        className="mt-1.5 truncate text-[10px] font-semibold text-fg"
                        style={{ fontFamily: font }}
                      >
                        {item.judul || `Fasilitas ${i + 1}`}
                      </p>
                    </div>
                  ))}
                </div>
              ) : null}
            </div>
          </div>
          <div className="mt-3">
            <SectionTip text="Pakai judul singkat 3–6 kata agar rapi di layar HP dan mudah dibaca pelanggan." />
          </div>
        </Card.Body>
      </Card>

      {/* Modal preview template besar */}
      <Dialog
        open={previewId !== null}
        onClose={() => setPreviewId(null)}
        size="xl"
        title={previewPreset ? `Pratinjau template ${previewPreset.label}` : "Pratinjau template"}
        description={
          previewPreset
            ? `Menampilkan teks & logo asli tenant kamu (${previewPreset.vertical}).`
            : undefined
        }
        footer={
          <div className="flex w-full items-center justify-end gap-2">
            <Button variant="secondary" size="sm" onClick={() => setPreviewId(null)}>
              Tutup
            </Button>
            {previewId && previewId !== template ? (
              <Button
                size="sm"
                onClick={() => {
                  onTemplate(previewId);
                  setPreviewId(null);
                }}
              >
                Gunakan {previewPreset?.label}
              </Button>
            ) : null}
          </div>
        }
      >
        {previewId && previewPreset ? (
          <div className="overflow-hidden rounded-[var(--card-radius)] border border-hairline bg-elevated">
            {/* Mock navbar */}
            <div className="flex items-center justify-between border-b border-hairline-soft px-6 py-3.5">
              <div className="flex items-center gap-2.5">
                {logoUrl ? (
                  <img
                    src={logoUrl}
                    alt="Logo tenant"
                    className="h-7 w-7 rounded-[7px] object-cover"
                  />
                ) : (
                  <span
                    className="flex h-7 w-7 items-center justify-center rounded-[7px] text-white"
                    style={{ backgroundColor: previewColor }}
                  >
                    <CrystalMark size={14} />
                  </span>
                )}
                <span className="text-xs font-semibold text-fg" style={{ fontFamily: previewFont }}>
                  {form.hero.eyebrow || previewPreset.label}
                </span>
              </div>
              <div className="hidden items-center gap-5 text-[12px] text-muted sm:flex">
                <span>Fasilitas</span>
                <span>Harga</span>
                <span>Jadwal</span>
                <span>FAQ</span>
              </div>
            </div>

            {/* Mock hero */}
            <div
              className="px-6 py-12 text-center sm:px-10 sm:py-16"
              style={{
                background: `linear-gradient(180deg, ${previewColor}16 0%, transparent 100%)`,
              }}
            >
              <p
                className="mx-auto inline-flex rounded-[var(--pill-radius)] px-3 py-1 text-[10px] font-semibold"
                style={{ backgroundColor: `${previewColor}1c`, color: previewColor }}
              >
                {form.hero.eyebrow || previewPreset.vertical}
              </p>
              <h3
                className="mx-auto mt-4 max-w-xl text-2xl font-bold leading-tight tracking-[-0.025em] text-fg sm:text-3xl"
                style={{ fontFamily: previewFont }}
              >
                {form.hero.title || "Booking Jadwal Lebih Cepat & Mudah"}
              </h3>
              <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-muted">
                {form.hero.subtitle ||
                  "Lihat ketersediaan slot real-time, kunci jadwal favoritmu, dan langsung datang bermain."}
              </p>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <span
                  className="inline-flex h-10 items-center px-6 text-xs font-semibold text-white"
                  style={{
                    backgroundColor: previewColor,
                    borderRadius: TEMPLATE_RADIUS[previewId],
                  }}
                >
                  {form.hero.cta_text || "Pilih Jadwal"}
                </span>
                {price > 0 ? (
                  <span className="font-tabular text-xs text-muted">
                    Mulai {formatIDR(price)} / {form.harga.unit_label.trim() || "jam"}
                  </span>
                ) : null}
              </div>
            </div>

            {/* Mock fasilitas strip */}
            {form.fasilitas.length > 0 ? (
              <div className="grid grid-cols-1 gap-3 border-t border-hairline-soft bg-bg/40 p-6 sm:grid-cols-3">
                {form.fasilitas.slice(0, 3).map((item, i) => (
                  <div
                    key={item.id ?? i}
                    className="rounded-[10px] border border-hairline-soft bg-elevated p-3.5"
                  >
                    <span
                      className="inline-block h-1.5 w-6 rounded-full"
                      style={{ backgroundColor: previewColor }}
                      aria-hidden="true"
                    />
                    <p
                      className="mt-2.5 text-xs font-semibold text-fg"
                      style={{ fontFamily: previewFont }}
                    >
                      {item.judul || `Fasilitas ${i + 1}`}
                    </p>
                    <p className="mt-1 line-clamp-2 text-[12px] text-muted">{item.deskripsi}</p>
                  </div>
                ))}
              </div>
            ) : null}
          </div>
        ) : null}
      </Dialog>
    </div>
  );
}

function SeoCard({
  seo,
  heroTitle,
  logoUrl,
  color,
  slug,
  saving,
  savedAt,
  onChange,
}: {
  seo: FormState["seo"];
  heroTitle: string;
  logoUrl: string;
  color: string;
  slug: string;
  saving: boolean;
  savedAt: number;
  onChange: (next: FormState["seo"], immediate?: boolean) => void;
}) {
  const [showSaved, setShowSaved] = React.useState(false);

  React.useEffect(() => {
    if (!savedAt) return;
    setShowSaved(true);
    const t = window.setTimeout(() => setShowSaved(false), 2000);
    return () => window.clearTimeout(t);
  }, [savedAt]);

  const titleLen = seo.title.trim().length;
  const descLen = seo.description.trim().length;
  const previewTitle = seo.title.trim() || heroTitle.trim() || "Booking Online — Nama Bisnismu";
  const previewDesc =
    seo.description.trim() ||
    "Lihat jadwal tersedia secara real-time, pilih slot favoritmu, dan bayar langsung tanpa antre.";
  const displayUrl = slug ? `facet.app/${slug}` : "facet.app/nama-tenant";

  return (
    <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_380px] xl:grid-cols-[minmax(0,1fr)_420px]">
      <Card>
        <Card.Header
          title="SEO"
          action={
            saving ? (
              <span className="text-[12px] font-medium text-muted">Menyimpan…</span>
            ) : showSaved ? (
              <span className="inline-flex items-center gap-1 text-[12px] font-medium text-[var(--status-ok-fg)]">
                <IconCheck size={12} />
                Tersimpan
              </span>
            ) : undefined
          }
        />
        <Card.Body className="flex flex-col gap-3.5">
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <Field
              label="Meta title"
              tooltip="Judul biru yang muncul di hasil pencarian Google dan saat tautan dibagikan di WhatsApp."
            >
              <div className="flex flex-col gap-1">
                <Input
                  value={seo.title}
                  onChange={(e) => onChange({ ...seo, title: e.target.value }, false)}
                  placeholder="Padel Kemang — Booking Lapangan Online"
                />
                <span
                  className={clsx(
                    "self-end font-tabular text-[10.5px]",
                    titleLen > 60 ? "text-[var(--status-warn-fg)]" : "text-muted",
                  )}
                >
                  {titleLen} / 60 karakter
                </span>
              </div>
            </Field>
            <Field
              label="Vertikal bisnis (opsional)"
              tooltip="Kategori utama usahamu agar mesin pencari lebih mudah mengenali jenis layanan."
            >
              <FilterDropdown
                fullWidth
                ariaLabel="Pilih vertikal bisnis"
                placeholder="Pilih vertikal…"
                value={seo.vertical}
                onChange={(vertical) => onChange({ ...seo, vertical }, true)}
                options={VERTICAL_OPTIONS}
              />
            </Field>
          </div>
          <Field
            label="Meta description"
            tooltip="Ringkasan singkat 1–2 kalimat di bawah judul Google. Jelaskan lokasi, layanan, dan keunggulan."
          >
            <div className="flex flex-col gap-1">
              <Textarea
                className="min-h-[84px]"
                value={seo.description}
                onChange={(e) => onChange({ ...seo, description: e.target.value }, false)}
                placeholder="Lapangan padel indoor di Kemang. Booking per jam, bayar QRIS."
              />
              <span
                className={clsx(
                  "self-end font-tabular text-[10.5px]",
                  descLen > 160 ? "text-[var(--status-warn-fg)]" : "text-muted",
                )}
              >
                {descLen} / 160 karakter
              </span>
            </div>
          </Field>
        </Card.Body>
      </Card>

      {/* Kolom kanan: Live preview Google & WhatsApp sticky */}
      <Card className="lg:sticky lg:top-20">
        <Card.Header title="Live preview" />
        <Card.Body className="flex flex-col gap-4">
          {/* Google Search preview */}
          <div className="flex flex-col gap-1.5">
            <span className="meta-label">Google Search</span>
            <div className="rounded-[12px] border border-hairline-soft bg-elevated p-3.5">
              <div className="flex items-center gap-2">
                {logoUrl ? (
                  <img
                    src={logoUrl}
                    alt=""
                    className="h-5 w-5 shrink-0 rounded-full object-cover"
                  />
                ) : (
                  <span
                    className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-white"
                    style={{ backgroundColor: color }}
                  >
                    <CrystalMark size={10} />
                  </span>
                )}
                <span className="truncate text-[12px] text-muted">{displayUrl}</span>
              </div>
              <p className="mt-1.5 line-clamp-1 text-[14.5px] font-medium text-[#1a0dab] dark:text-[#8ab4f8]">
                {previewTitle}
              </p>
              <p className="mt-0.5 line-clamp-2 text-[12px] leading-relaxed text-muted">
                {previewDesc}
              </p>
            </div>
          </div>

          {/* WhatsApp / link share preview */}
          <div className="flex flex-col gap-1.5">
            <span className="meta-label">Share WhatsApp</span>
            <div className="overflow-hidden rounded-[12px] border border-hairline-soft bg-elevated">
              <div className="flex items-center gap-3 p-3">
                {logoUrl ? (
                  <img
                    src={logoUrl}
                    alt=""
                    className="h-11 w-11 shrink-0 rounded-[8px] object-cover"
                  />
                ) : (
                  <span
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[8px] text-white"
                    style={{ backgroundColor: color }}
                  >
                    <CrystalMark size={18} />
                  </span>
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[12px] font-semibold text-fg">{previewTitle}</p>
                  <p className="line-clamp-1 text-[12px] text-muted">{previewDesc}</p>
                  <p className="mt-0.5 truncate font-mono text-[9.5px] text-muted/80">
                    {displayUrl}
                  </p>
                </div>
              </div>
            </div>
          </div>
          <SectionTip text="Meta title ideal 50–60 karakter dan deskripsi 120–160 karakter agar tidak terpotong di hasil Google." />
        </Card.Body>
      </Card>
    </div>
  );
}
