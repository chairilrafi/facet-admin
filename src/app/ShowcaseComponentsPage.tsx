import * as React from "react";
import { Badge } from "@/shared/Badge";
import { Banner } from "@/shared/Banner";
import { Button } from "@/shared/Button";
import { Card } from "@/shared/Card";
import { Dialog } from "@/shared/Dialog";
import { IconCheck, IconPlus, IconTrash } from "@/shared/icons";
import { PageHeader } from "@/shared/PageHeader";
import { SidePanel } from "@/shared/SidePanel";
import { EmptyState, ErrorState, LoadingState } from "@/shared/States";
import { Tabs } from "@/shared/Tabs";
import { useToast } from "@/shared/Toast";

const TOKENS = [
  { name: "--facet-100", label: "Crystal 100" },
  { name: "--facet-200", label: "Crystal 200" },
  { name: "--facet-300", label: "Crystal 300" },
  { name: "--facet-400", label: "Crystal 400" },
  { name: "--facet-500", label: "Crystal 500" },
  { name: "--facet-600", label: "Crystal 600" },
  { name: "--facet-700", label: "Crystal 700" },
  { name: "--facet-800", label: "Crystal 800" },
  { name: "--facet-900", label: "Crystal 900" },
];

export default function ShowcaseComponentsPage() {
  const { toast } = useToast();
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [panelOpen, setPanelOpen] = React.useState(false);

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Components Showcase"
        description="Crystal-themed UI primitives inspired by shadcn/ui and HeroUI — built with Tailwind v4 and CSS tokens."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={() => setPanelOpen(true)}>
              Open SidePanel
            </Button>
            <Button leadingIcon={<IconPlus size={14} />} onClick={() => setDialogOpen(true)}>
              Open Dialog
            </Button>
          </div>
        }
      />

      <Card>
        <Card.Header title="Crystal Color Scale" />
        <Card.Body>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-9">
            {TOKENS.map((t) => (
              <div key={t.name} className="flex flex-col gap-1.5">
                <div
                  className="h-12 w-full rounded-[var(--control-radius)] border border-hairline"
                  style={{ background: `var(${t.name})` }}
                />
                <span className="truncate font-mono text-[11px] text-fg">{t.name}</span>
                <span className="text-[11px] text-muted">{t.label}</span>
              </div>
            ))}
          </div>
        </Card.Body>
      </Card>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <Card>
          <Card.Header title="Buttons" />
          <Card.Body className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="primary">Primary</Button>
              <Button variant="secondary">Secondary</Button>
              <Button variant="accent">Accent</Button>
              <Button variant="ghost">Ghost</Button>
              <Button variant="danger" leadingIcon={<IconTrash size={14} />}>
                Danger
              </Button>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button size="xs">Extra Small</Button>
              <Button size="sm">Small</Button>
              <Button size="md">Medium</Button>
              <Button size="lg" trailingIcon={<IconCheck size={14} />}>
                Large
              </Button>
              <Button disabled>Disabled</Button>
            </div>
          </Card.Body>
        </Card>

        <Card>
          <Card.Header title="Badges & Toasts" />
          <Card.Body className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="ok">Active</Badge>
              <Badge tone="info">In Review</Badge>
              <Badge tone="warn">Pending</Badge>
              <Badge tone="danger">Failed</Badge>
              <Badge tone="neutral">Archived</Badge>
              <Badge tone="ok" dot={false}>
                No Dot
              </Badge>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                size="xs"
                variant="secondary"
                onClick={() => toast({ title: "Operation completed", tone: "ok" })}
              >
                Success Toast
              </Button>
              <Button
                size="xs"
                variant="secondary"
                onClick={() => toast({ title: "Synced with local mock store", tone: "info" })}
              >
                Info Toast
              </Button>
              <Button
                size="xs"
                variant="secondary"
                onClick={() => toast({ title: "Example error notification", tone: "danger" })}
              >
                Error Toast
              </Button>
            </div>
          </Card.Body>
        </Card>
      </div>

      <Card>
        <Card.Header title="Banners" />
        <Card.Body className="flex flex-col gap-3">
          <Banner tone="info" title="Crystal theme active">
            All components consume semantic CSS variables from <code>tokens.css</code> for instant
            light &amp; dark mode switching.
          </Banner>
          <Banner tone="ok" title="Offline-ready">
            No backend server or environment variables are needed to explore every screen.
          </Banner>
          <Banner tone="warn" title="Demo dataset">
            Records shown here are generated locally and reset on clear storage.
          </Banner>
          <Banner tone="danger" title="Validation example">
            Please verify required fields before submitting your changes.
          </Banner>
        </Card.Body>
      </Card>

      <Card>
        <Card.Header title="Tabs & View States" />
        <Card.Body>
          <Tabs
            items={[
              {
                value: "empty",
                label: "Empty State",
                content: (
                  <EmptyState
                    title="No records yet"
                    hint="Create your first item to see it appear in this list."
                    action={<Button size="sm">Create Item</Button>}
                  />
                ),
              },
              {
                value: "loading",
                label: "Loading State",
                content: <LoadingState rows={4} />,
              },
              {
                value: "error",
                label: "Error State",
                content: (
                  <ErrorState
                    hint="Simulated network error for testing fallback UI."
                    onRetry={() => toast({ title: "Retry triggered (demo)", tone: "info" })}
                  />
                ),
              },
            ]}
          />
        </Card.Body>
      </Card>

      <Dialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        title="Confirm action"
        description="This modal demonstrates the Facet Crystal dialog component with focus trap and ESC support."
        footer={
          <>
            <Button variant="secondary" onClick={() => setDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={() => {
                setDialogOpen(false);
                toast({ title: "Dialog confirmed!", tone: "ok" });
              }}
            >
              Confirm
            </Button>
          </>
        }
      >
        <p className="text-[13px] text-muted">
          You can drop any form, confirmation copy, or detail preview right inside this container.
        </p>
      </Dialog>

      <SidePanel
        open={panelOpen}
        onClose={() => setPanelOpen(false)}
        title="Quick Inspector"
        description="Floating slide-over panel with rounded edges and subtle backdrop."
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setPanelOpen(false)}>
              Close
            </Button>
            <Button
              onClick={() => {
                setPanelOpen(false);
                toast({ title: "Changes saved from SidePanel", tone: "ok" });
              }}
            >
              Apply
            </Button>
          </div>
        }
      >
        <div className="flex flex-col gap-3 text-[13px] text-muted">
          <p>
            Side panels are ideal for editing records, inspecting order details, or showing
            contextual filters without losing table context.
          </p>
          <div className="rounded-[var(--control-radius)] border border-hairline bg-surface p-3">
            <p className="font-medium text-fg">Status</p>
            <div className="mt-1.5 flex items-center gap-2">
              <Badge tone="ok">Published</Badge>
              <Badge tone="info">v1.0.0</Badge>
            </div>
          </div>
        </div>
      </SidePanel>
    </div>
  );
}
