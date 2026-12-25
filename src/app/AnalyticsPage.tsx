import * as React from "react";
import { Badge } from "@/shared/Badge";
import { Button } from "@/shared/Button";
import { Card } from "@/shared/Card";
import { BarChart, BarMeter, DonutChart, LineChart, OccupancyHeatmap } from "@/shared/chart";
import {
  IconArrowUpRight,
  IconDownload,
  IconGlobe,
  IconTrendUp,
  IconUsers,
  IconWallet,
} from "@/shared/icons";
import { PageHeader } from "@/shared/PageHeader";
import { SegmentedControl } from "@/shared/SegmentedControl";
import { StatCard } from "@/shared/StatCard";
import { Table, Td, Tr } from "@/shared/Table";
import { useToast } from "@/shared/Toast";

type RangeKey = "7d" | "30d" | "90d";

const SERIES_BY_RANGE: Record<
  RangeKey,
  {
    revenue: { label: string; value: number }[];
    orders: { label: string; value: number }[];
    kpis: {
      mrr: string;
      mrrDelta: number;
      users: string;
      usersDelta: number;
      conv: string;
      convDelta: number;
      arpu: string;
      arpuDelta: number;
    };
  }
> = {
  "7d": {
    kpis: {
      mrr: "$18,420",
      mrrDelta: 12.4,
      users: "3,482",
      usersDelta: 8.1,
      conv: "4.62%",
      convDelta: 0.9,
      arpu: "$52.90",
      arpuDelta: 3.2,
    },
    revenue: [
      { label: "Mon", value: 2100 },
      { label: "Tue", value: 2480 },
      { label: "Wed", value: 2290 },
      { label: "Thu", value: 2840 },
      { label: "Fri", value: 3120 },
      { label: "Sat", value: 2790 },
      { label: "Sun", value: 2800 },
    ],
    orders: [
      { label: "Mon", value: 140 },
      { label: "Tue", value: 168 },
      { label: "Wed", value: 152 },
      { label: "Thu", value: 194 },
      { label: "Fri", value: 215 },
      { label: "Sat", value: 186 },
      { label: "Sun", value: 190 },
    ],
  },
  "30d": {
    kpis: {
      mrr: "$74,860",
      mrrDelta: 18.6,
      users: "14,290",
      usersDelta: 14.3,
      conv: "4.95%",
      convDelta: 1.4,
      arpu: "$54.10",
      arpuDelta: 5.1,
    },
    revenue: [
      { label: "W1", value: 16200 },
      { label: "W2", value: 18400 },
      { label: "W3", value: 19120 },
      { label: "W4", value: 21140 },
    ],
    orders: [
      { label: "W1", value: 1120 },
      { label: "W2", value: 1280 },
      { label: "W3", value: 1340 },
      { label: "W4", value: 1490 },
    ],
  },
  "90d": {
    kpis: {
      mrr: "$218,540",
      mrrDelta: 26.2,
      users: "38,940",
      usersDelta: 21.8,
      conv: "5.14%",
      convDelta: 2.1,
      arpu: "$56.20",
      arpuDelta: 6.8,
    },
    revenue: [
      { label: "Oct", value: 64200 },
      { label: "Nov", value: 71480 },
      { label: "Dec", value: 82860 },
    ],
    orders: [
      { label: "Oct", value: 4210 },
      { label: "Nov", value: 4820 },
      { label: "Dec", value: 5640 },
    ],
  },
};

const CHANNELS = [
  {
    name: "Organic Search",
    visitors: "18,420",
    rate: "6.2%",
    revenue: "$32,140",
    share: 43,
    tone: "ok" as const,
  },
  {
    name: "Direct",
    visitors: "9,810",
    rate: "5.4%",
    revenue: "$18,920",
    share: 25,
    tone: "info" as const,
  },
  {
    name: "Social & Referral",
    visitors: "6,240",
    rate: "3.8%",
    revenue: "$12,680",
    share: 17,
    tone: "info" as const,
  },
  {
    name: "Email Campaigns",
    visitors: "4,120",
    rate: "4.9%",
    revenue: "$8,420",
    share: 11,
    tone: "warn" as const,
  },
  {
    name: "Paid Ads",
    visitors: "2,180",
    rate: "2.1%",
    revenue: "$2,700",
    share: 4,
    tone: "neutral" as const,
  },
];

const HEAT_ROWS = ["08:00", "10:00", "12:00", "14:00", "16:00", "18:00"];
const HEAT_COLS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const HEAT_CELLS = HEAT_ROWS.flatMap((row, rIdx) =>
  HEAT_COLS.map((col, cIdx) => ({
    row,
    col,
    value: Math.min(20, ((rIdx * 5 + cIdx * 3 + 4) % 19) + 1),
    max: 20,
  })),
);

export default function AnalyticsPage() {
  const { toast } = useToast();
  const [range, setRange] = React.useState<RangeKey>("30d");
  const current = SERIES_BY_RANGE[range];

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Analytics"
        description="Domain-neutral performance metrics, acquisition channels, and activity heatmap backed by local dummy data."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <SegmentedControl<RangeKey>
              value={range}
              onChange={setRange}
              options={[
                { value: "7d", label: "7D" },
                { value: "30d", label: "30D" },
                { value: "90d", label: "90D" },
              ]}
            />
            <Button
              variant="secondary"
              leadingIcon={<IconDownload size={14} />}
              onClick={() =>
                toast({
                  title: "Export started",
                  description: "Demo CSV generated locally.",
                  tone: "info",
                })
              }
            >
              Export CSV
            </Button>
          </div>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Revenue"
          value={current.kpis.mrr}
          delta={{ value: current.kpis.mrrDelta, label: `vs prev ${range}` }}
          icon={<IconWallet size={14} />}
          spark={current.revenue.map((p) => p.value)}
        />
        <StatCard
          label="Active Users"
          value={current.kpis.users}
          delta={{ value: current.kpis.usersDelta, label: `vs prev ${range}` }}
          icon={<IconUsers size={14} />}
          bars={[42, 68, 54, 84, 72]}
        />
        <StatCard
          label="Conversion Rate"
          value={current.kpis.conv}
          delta={{ value: current.kpis.convDelta, label: "pts" }}
          icon={<IconTrendUp size={14} />}
          progress={72}
        />
        <StatCard
          label="Avg. Revenue / User"
          value={current.kpis.arpu}
          delta={{ value: current.kpis.arpuDelta, label: `vs prev ${range}` }}
          icon={<IconGlobe size={14} />}
          dots={{ filled: 9, total: 12 }}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <Card.Header
            title="Revenue Trend"
            action={<Badge tone="ok">+{current.kpis.mrrDelta}%</Badge>}
          />
          <Card.Body>
            <LineChart
              height={240}
              series={[
                { name: "Revenue ($)", data: current.revenue, color: "var(--chart-1)" },
                {
                  name: "Projected ($)",
                  data: current.revenue.map((p) => ({
                    label: p.label,
                    value: Math.round(p.value * 1.12),
                  })),
                  color: "var(--chart-3)",
                  dashed: true,
                },
              ]}
            />
          </Card.Body>
        </Card>

        <Card>
          <Card.Header title="Plan Distribution" meta={range} />
          <Card.Body className="flex flex-col items-center justify-center gap-4">
            <DonutChart
              size={180}
              thickness={20}
              centerLabel="MRR"
              centerValue={current.kpis.mrr}
              slices={[
                { label: "Enterprise", value: 44, color: "var(--chart-1)" },
                { label: "Pro", value: 33, color: "var(--chart-2)" },
                { label: "Starter", value: 16, color: "var(--chart-3)" },
                { label: "Free Trial", value: 7, color: "var(--chart-4)" },
              ]}
            />
          </Card.Body>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <Card>
          <Card.Header title="Orders Volume" meta={`Period: ${range}`} />
          <Card.Body>
            <BarChart height={210} data={current.orders} />
          </Card.Body>
        </Card>

        <Card>
          <Card.Header title="Usage Heatmap" meta="Sessions by day & hour" />
          <Card.Body>
            <OccupancyHeatmap rows={HEAT_ROWS} cols={HEAT_COLS} cells={HEAT_CELLS} rowLabel="Hour" />
          </Card.Body>
        </Card>
      </div>

      <Card>
        <Card.Header
          title="Acquisition Channels"
          action={
            <Button
              variant="ghost"
              size="xs"
              trailingIcon={<IconArrowUpRight size={13} />}
              onClick={() =>
                toast({
                  title: "Simulated report",
                  description: "All channel metrics are generated locally.",
                  tone: "info",
                })
              }
            >
              View report
            </Button>
          }
        />
        <Card.Body className="p-0">
          <Table head={["Channel", "Visitors", "Conversion", "Revenue", "Share", "Status"]}>
            {CHANNELS.map((ch) => (
              <Tr key={ch.name}>
                <Td className="font-medium text-fg">{ch.name}</Td>
                <Td className="font-tabular text-muted">{ch.visitors}</Td>
                <Td className="font-tabular">{ch.rate}</Td>
                <Td className="font-tabular font-medium">{ch.revenue}</Td>
                <Td className="w-[180px]">
                  <BarMeter value={ch.share} />
                </Td>
                <Td>
                  <Badge tone={ch.tone}>
                    {ch.tone === "ok"
                      ? "Strong"
                      : ch.tone === "warn"
                        ? "Watch"
                        : ch.tone === "neutral"
                          ? "Low"
                          : "Steady"}
                  </Badge>
                </Td>
              </Tr>
            ))}
          </Table>
        </Card.Body>
      </Card>
    </div>
  );
}
