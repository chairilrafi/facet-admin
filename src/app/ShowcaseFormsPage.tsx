import * as React from "react";
import { Banner } from "@/shared/Banner";
import { Button } from "@/shared/Button";
import { Card } from "@/shared/Card";
import { DateCalendar } from "@/shared/DateCalendar";
import { FilterDropdown } from "@/shared/FilterDropdown";
import { IconCheck, IconHistory } from "@/shared/icons";
import { ImageField } from "@/shared/ImageDropzone";
import { Input, Select, Textarea } from "@/shared/Input";
import { OpeningHoursEditor } from "@/shared/OpeningHoursEditor";
import { emptyWeek, type WeekHours } from "@/shared/opening-hours";
import { PageHeader } from "@/shared/PageHeader";
import { SegmentedControl } from "@/shared/SegmentedControl";
import { useToast } from "@/shared/Toast";

export default function ShowcaseFormsPage() {
  const { toast } = useToast();
  const [name, setName] = React.useState("Acme Studio");
  const [email, setEmail] = React.useState("hello@facet.app");
  const [role, setRole] = React.useState("admin");
  const [region, setRegion] = React.useState("apac");
  const [billing, setBilling] = React.useState<"monthly" | "yearly">("yearly");
  const [notes, setNotes] = React.useState("Multi-purpose workspace configured for demo previews.");
  const [selectedDate, setSelectedDate] = React.useState("2026-12-25");
  const [hours, setHours] = React.useState<WeekHours>(() => emptyWeek());
  const [cover, setCover] = React.useState("");
  const [emailUpdates, setEmailUpdates] = React.useState(true);
  const [weeklyDigest, setWeeklyDigest] = React.useState(false);
  const [plan, setPlan] = React.useState<"starter" | "pro" | "enterprise">("pro");
  const [submitted, setSubmitted] = React.useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    toast({
      title: "Form submitted locally",
      description: "No API call was made — all state is stored in memory.",
      tone: "ok",
    });
  };

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Forms Showcase"
        description="Complete interactive form patterns using Facet Crystal components with local state only."
        actions={
          <Button
            variant="secondary"
            leadingIcon={<IconHistory size={14} />}
            onClick={() => {
              setName("Acme Studio");
              setEmail("hello@facet.app");
              setRole("admin");
              setRegion("apac");
              setSubmitted(false);
              toast({ title: "Form reset", description: "Restored default values.", tone: "info" });
            }}
          >
            Reset Form
          </Button>
        }
      />

      {submitted ? (
        <Banner tone="ok" title="Saved locally" onDismiss={() => setSubmitted(false)}>
          Workspace <strong>{name}</strong> ({email}) with role <strong>{role}</strong> and{" "}
          <strong>{billing}</strong> billing was captured in local component state.
        </Banner>
      ) : null}

      <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <Card.Header title="General Information" />
          <Card.Body className="flex flex-col gap-4">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <label className="flex flex-col gap-1.5 text-[13px] font-medium">
                <span>Workspace Name</span>
                <Input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Acme Inc."
                  required
                />
              </label>
              <label className="flex flex-col gap-1.5 text-[13px] font-medium">
                <span>Contact Email</span>
                <Input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="team@company.com"
                  required
                />
              </label>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <label className="flex flex-col gap-1.5 text-[13px] font-medium">
                <span>Default Role</span>
                <Select
                  value={role}
                  onChange={setRole}
                  options={[
                    { value: "admin", label: "Administrator" },
                    { value: "manager", label: "Manager" },
                    { value: "editor", label: "Editor" },
                    { value: "viewer", label: "Viewer" },
                  ]}
                />
              </label>
              <div className="flex flex-col gap-1.5 text-[13px] font-medium">
                <span>Region (Custom Dropdown)</span>
                <FilterDropdown
                  placeholder="Select region"
                  fullWidth
                  value={region}
                  onChange={setRegion}
                  options={[
                    { value: "apac", label: "Asia Pacific (APAC)" },
                    { value: "emea", label: "Europe & Middle East" },
                    { value: "na", label: "North America" },
                  ]}
                />
              </div>
            </div>

            <div className="flex flex-col gap-1.5 text-[13px] font-medium">
              <span>Billing Cycle</span>
              <div>
                <SegmentedControl<"monthly" | "yearly">
                  value={billing}
                  onChange={setBilling}
                  options={[
                    { value: "monthly", label: "Monthly" },
                    { value: "yearly", label: "Yearly (Save 20%)" },
                  ]}
                />
              </div>
            </div>

            <label className="flex flex-col gap-1.5 text-[13px] font-medium">
              <span>Description</span>
              <Textarea
                rows={4}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Write a short summary…"
              />
            </label>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="flex flex-col gap-2 rounded-[var(--control-radius)] border border-hairline bg-surface p-3">
                <span className="text-[12px] font-semibold uppercase tracking-[0.06em] text-muted">
                  Preferences (Checkboxes)
                </span>
                <label className="flex cursor-pointer items-center gap-2 text-[13px]">
                  <input
                    type="checkbox"
                    checked={emailUpdates}
                    onChange={(e) => setEmailUpdates(e.target.checked)}
                    className="h-4 w-4 accent-[var(--primary)]"
                  />
                  <span>Product updates &amp; announcements</span>
                </label>
                <label className="flex cursor-pointer items-center gap-2 text-[13px]">
                  <input
                    type="checkbox"
                    checked={weeklyDigest}
                    onChange={(e) => setWeeklyDigest(e.target.checked)}
                    className="h-4 w-4 accent-[var(--primary)]"
                  />
                  <span>Weekly analytics digest email</span>
                </label>
              </div>

              <div className="flex flex-col gap-2 rounded-[var(--control-radius)] border border-hairline bg-surface p-3">
                <span className="text-[12px] font-semibold uppercase tracking-[0.06em] text-muted">
                  Plan Tier (Radio Group)
                </span>
                {(["starter", "pro", "enterprise"] as const).map((tier) => (
                  <label
                    key={tier}
                    className="flex cursor-pointer items-center gap-2 text-[13px] capitalize"
                  >
                    <input
                      type="radio"
                      name="plan"
                      checked={plan === tier}
                      onChange={() => setPlan(tier)}
                      className="h-4 w-4 accent-[var(--primary)]"
                    />
                    <span>{tier}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-hairline pt-4">
              <Button
                variant="secondary"
                type="button"
                onClick={() => toast({ title: "Draft saved locally", tone: "info" })}
              >
                Save Draft
              </Button>
              <Button type="submit" leadingIcon={<IconCheck />}>
                Save Changes
              </Button>
            </div>
          </Card.Body>
        </Card>

        <div className="flex flex-col gap-4">
          <Card>
            <Card.Header title="Date Picker" />
            <Card.Body className="flex flex-col gap-2">
              <DateCalendar value={selectedDate} onChange={setSelectedDate} />
              <p className="text-[12px] text-muted">
                Selected date: <span className="font-mono text-fg">{selectedDate}</span>
              </p>
            </Card.Body>
          </Card>

          <Card>
            <Card.Header title="Media Upload" />
            <Card.Body>
              <ImageField
                value={cover}
                onChange={setCover}
                folder="demo"
                label="Workspace Cover"
                hint="Drag & drop an image or click to preview locally."
              />
            </Card.Body>
          </Card>
        </div>

        <Card className="xl:col-span-3">
          <Card.Header title="Operating Hours Editor" />
          <Card.Body>
            <OpeningHoursEditor idPrefix="showcase-hours" value={hours} onChange={setHours} />
          </Card.Body>
        </Card>
      </form>
    </div>
  );
}
