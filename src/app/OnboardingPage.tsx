import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import * as React from "react";
import {
  fetchOnboardingStatus,
  fetchSites,
  type OnboardingStatus,
  saveOnboardingStep,
} from "@/features/onboarding/service";
import { PaymentStep } from "@/features/onboarding/steps/PaymentStep";
import { PreviewStep } from "@/features/onboarding/steps/PreviewStep";
import { ResourceStep } from "@/features/onboarding/steps/ResourceStep";
import { SlotStep } from "@/features/onboarding/steps/SlotStep";
import { Banner } from "@/shared/Banner";
import { Button } from "@/shared/Button";
import { Card } from "@/shared/Card";
import { PageHeader } from "@/shared/PageHeader";
import { LoadingState } from "@/shared/States";

const STEPS = [
  { title: "Resource pertama", hint: "Apa yang bisa dipesan tamu (lapangan, ruangan, kelas)." },
  { title: "Slot pertama", hint: "Jam yang bisa dibooking untuk resource itu." },
  { title: "Instruksi pembayaran", hint: "Ke mana tamu transfer saat bayar manual." },
  { title: "Pratinjau", hint: "Cek halaman publik dan bagikan ke tamu." },
];

function highestDoneChecklist(status: OnboardingStatus): number {
  const c = status.checklist;
  if (!c.resource) return 0;
  if (!c.slot) return 1;
  if (!c.payment) return 2;
  return 4;
}

export default function OnboardingPage() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const statusQ = useQuery({ queryKey: ["onboarding"], queryFn: fetchOnboardingStatus });
  const sitesQ = useQuery({ queryKey: ["onb-sites"], queryFn: fetchSites });
  const [current, setCurrent] = React.useState<number | null>(null);

  const status = statusQ.data;
  const sites = sitesQ.data ?? [];

  // Langkah aktif: pilihan user, atau langkah pertama yang checklist-nya belum selesai.
  const active = React.useMemo(() => {
    if (current !== null) return current;
    if (!status) return 0;
    const c = status.checklist;
    if (!c.resource) return 0;
    if (!c.slot) return 1;
    if (!c.payment) return 2;
    return 3;
  }, [current, status]);

  const setStep = useMutation({
    mutationFn: (step: number) => saveOnboardingStep(step),
    onSuccess: (next) => {
      qc.setQueryData(["onboarding"], next);
    },
  });

  function goTo(step: number) {
    setCurrent(step);
    setStep.mutate(step);
  }

  function handleDone() {
    void qc.invalidateQueries({ queryKey: ["onboarding"] });
    void qc.invalidateQueries({ queryKey: ["onb-resources"] });
    const next = Math.min(active + 1, 3);
    setCurrent(next);
    setStep.mutate(next);
  }

  function finish() {
    void qc.invalidateQueries({ queryKey: ["onboarding"] });
    setStep.mutate(4);
    void navigate({ to: "/overview" });
  }

  if (statusQ.isLoading) {
    return (
      <div className="flex flex-col gap-4">
        <PageHeader title="Siapkan venue Anda" />
        <LoadingState rows={4} />
      </div>
    );
  }

  if (statusQ.isError || !status) {
    return (
      <div className="flex flex-col gap-4">
        <PageHeader title="Siapkan venue Anda" />
        <Banner tone="danger" title="Status onboarding tidak dapat dimuat">
          Muat ulang halaman atau coba beberapa saat lagi.
        </Banner>
      </div>
    );
  }

  const checklistDone =
    status.checklist.resource && status.checklist.slot && status.checklist.payment;
  const canFinish = active === 3 && checklistDone;

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Siapkan venue Anda"
        description="Empat langkah singkat supaya tamu bisa booking. Bisa ditinggal dan dilanjutkan kapan saja."
        actions={
          <Button variant="ghost" size="sm" onClick={() => void navigate({ to: "/overview" })}>
            Lewati dulu
          </Button>
        }
      />

      <ol className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {STEPS.map((s, i) => {
          const done =
            i === 0
              ? status.checklist.resource
              : i === 1
                ? status.checklist.slot
                : i === 2
                  ? status.checklist.payment
                  : highestDoneChecklist(status) === 4;
          const isActive = i === active;
          return (
            <li key={s.title}>
              <button
                type="button"
                onClick={() => goTo(i)}
                aria-current={isActive ? "step" : undefined}
                className={`flex w-full items-start gap-2 rounded-[var(--control-radius)] border px-3 py-2 text-left transition-colors ease-soft ${
                  isActive ? "border-primary bg-elevated" : "border-hairline hover:border-accent"
                }`}
              >
                <span
                  className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[12px] font-semibold ${
                    done
                      ? "bg-[var(--status-ok-bg)] text-[var(--status-ok-fg)]"
                      : "bg-hairline-soft text-muted"
                  }`}
                  aria-hidden="true"
                >
                  {done ? "✓" : i + 1}
                </span>
                <span className="min-w-0">
                  <span className="block text-[12px] font-medium text-fg">{s.title}</span>
                  <span className="mt-0.5 block text-[12px] leading-snug text-muted">{s.hint}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ol>

      <Card>
        <Card.Header title={`Langkah ${active + 1} — ${STEPS[active]?.title}`} />
        <Card.Body className="flex flex-col gap-3">
          {active === 0 ? (
            <ResourceStep sites={sites} done={status.checklist.resource} onDone={handleDone} />
          ) : null}
          {active === 1 ? <SlotStep done={status.checklist.slot} onDone={handleDone} /> : null}
          {active === 2 ? (
            <PaymentStep done={status.checklist.payment} onDone={handleDone} />
          ) : null}
          {active === 3 ? <PreviewStep checklist={status.checklist} sites={sites} /> : null}

          <div className="flex items-center justify-between gap-2 border-t border-hairline-soft pt-3">
            <Button
              variant="ghost"
              size="sm"
              disabled={active === 0}
              onClick={() => goTo(Math.max(active - 1, 0))}
            >
              ← Sebelumnya
            </Button>
            {active === 3 ? (
              <Button size="sm" disabled={!canFinish} onClick={finish}>
                Selesai → ringkasan
              </Button>
            ) : (
              <Button
                variant="secondary"
                size="sm"
                disabled={setStep.isPending}
                onClick={() => goTo(Math.min(active + 1, 3))}
              >
                Lanjut →
              </Button>
            )}
          </div>
        </Card.Body>
      </Card>
    </div>
  );
}
