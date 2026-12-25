import * as React from "react";
import { Badge } from "@/shared/Badge";
import { Card } from "@/shared/Card";
import { BarChart, BarMeter, DonutChart, LineChart, OccupancyHeatmap } from "@/shared/chart";
import { FilterDropdown } from "@/shared/FilterDropdown";
import { PageHeader } from "@/shared/PageHeader";
import { Pagination } from "@/shared/Pagination";
import { SearchInput } from "@/shared/SearchInput";
import { Table, TableEmpty, Td, Tr } from "@/shared/Table";

interface DemoOrder {
  id: string;
  customer: string;
  email: string;
  plan: "Starter" | "Pro" | "Enterprise";
  amount: number;
  status: "paid" | "pending" | "refunded";
  date: string;
}

const DEMO_ORDERS: DemoOrder[] = [
  { id: "ORD-1041", customer: "Raka Pratama", email: "raka@northstar.io", plan: "Enterprise", amount: 1200, status: "paid", date: "2026-12-24" },
  { id: "ORD-1040", customer: "Sinta Dewi", email: "sinta@lumina.co", plan: "Pro", amount: 240, status: "paid", date: "2026-12-24" },
  { id: "ORD-1039", customer: "Budi Santoso", email: "budi@karsa.dev", plan: "Starter", amount: 49, status: "pending", date: "2026-12-23" },
  { id: "ORD-1038", customer: "Maya Lin", email: "maya@verve.studio", plan: "Pro", amount: 240, status: "paid", date: "2026-12-22" },
  { id: "ORD-1037", customer: "Andi Wijaya", email: "andi@atelier.id", plan: "Starter", amount: 49, status: "refunded", date: "2026-12-21" },
  { id: "ORD-1036", customer: "Nadia Putri", email: "nadia@solstice.app", plan: "Enterprise", amount: 1200, status: "paid", date: "2026-12-20" },
  { id: "ORD-1035", customer: "Dimas Arya", email: "dimas@orbit.xyz", plan: "Pro", amount: 240, status: "pending", date: "2026-12-19" },
  { id: "ORD-1034", customer: "Elena Rostova", email: "elena@monolith.io", plan: "Enterprise", amount: 1200, status: "paid", date: "2026-12-18" },
  { id: "ORD-1033", customer: "Fajar Nugroho", email: "fajar@prism.tech", plan: "Starter", amount: 49, status: "paid", date: "2026-12-17" },
  { id: "ORD-1032", customer: "Clara Chen", email: "clara@canvas.design", plan: "Pro", amount: 240, status: "paid", date: "2026-12-16" },
];

const PAGE_SIZE = 5;

export default function ShowcaseDataPage() {
  const [search, setSearch] = React.useState("");
  const [status, setStatus] = React.useState("all");
  const [page, setPage] = React.useState(1);

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return DEMO_ORDERS.filter((row) => {
      if (status !== "all" && row.status !== status) return false;
      if (!q) return true;
      return (
        row.id.toLowerCase().includes(q) ||
        row.customer.toLowerCase().includes(q) ||
        row.email.toLowerCase().includes(q) ||
        row.plan.toLowerCase().includes(q)
      );
    });
  }, [search, status]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * PAGE_SIZE;
  const pageRows = filtered.slice(start, start + PAGE_SIZE);

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Tables & Charts"
        description="Searchable, filterable, paginated table paired with Facet's lightweight custom SVG chart suite."
      />

      <Card>
        <Card.Header
          title="Transactions Table"
          action={
            <div className="flex flex-wrap items-center gap-2">
              <SearchInput
                value={search}
                onChange={(v) => {
                  setSearch(v);
                  setPage(1);
                }}
                placeholder="Search order, customer…"
              />
              <FilterDropdown
                placeholder="All statuses"
                value={status}
                onChange={(v) => {
                  setStatus(v || "all");
                  setPage(1);
                }}
                options={[
                  { value: "all", label: "All statuses" },
                  { value: "paid", label: "Paid" },
                  { value: "pending", label: "Pending" },
                  { value: "refunded", label: "Refunded" },
                ]}
              />
            </div>
          }
        />
        <Card.Body className="p-0">
          <Table head={["Order ID", "Customer", "Plan", "Date", "Amount", "Status"]}>
            {pageRows.length ? (
              pageRows.map((row) => (
                <Tr key={row.id}>
                  <Td mono>{row.id}</Td>
                  <Td>
                    <div className="flex flex-col">
                      <span className="font-medium text-fg">{row.customer}</span>
                      <span className="text-[12px] text-muted">{row.email}</span>
                    </div>
                  </Td>
                  <Td>{row.plan}</Td>
                  <Td className="font-tabular text-muted">{row.date}</Td>
                  <Td className="font-tabular font-medium">${row.amount.toLocaleString()}</Td>
                  <Td>
                    <Badge
                      tone={
                        row.status === "paid"
                          ? "ok"
                          : row.status === "pending"
                            ? "warn"
                            : "danger"
                      }
                    >
                      {row.status}
                    </Badge>
                  </Td>
                </Tr>
              ))
            ) : (
              <TableEmpty>No matching orders found.</TableEmpty>
            )}
          </Table>
          <Pagination
            page={safePage}
            totalPages={totalPages}
            info={
              filtered.length
                ? `${start + 1}–${Math.min(start + PAGE_SIZE, filtered.length)} of ${filtered.length} orders`
                : "0 orders"
            }
            onPageChange={setPage}
          />
        </Card.Body>
      </Card>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <Card>
          <Card.Header title="Monthly Growth (LineChart)" />
          <Card.Body>
            <LineChart
              height={200}
              series={[
                {
                  name: "2026",
                  data: [
                    { label: "Jul", value: 42 },
                    { label: "Aug", value: 58 },
                    { label: "Sep", value: 53 },
                    { label: "Oct", value: 74 },
                    { label: "Nov", value: 89 },
                    { label: "Dec", value: 104 },
                  ],
                },
              ]}
            />
          </Card.Body>
        </Card>

        <Card>
          <Card.Header title="Category Volume (BarChart)" />
          <Card.Body>
            <BarChart
              height={200}
              data={[
                { label: "Design", value: 84 },
                { label: "Eng", value: 122 },
                { label: "Sales", value: 64 },
                { label: "Ops", value: 49 },
                { label: "Support", value: 71 },
              ]}
            />
          </Card.Body>
        </Card>

        <Card>
          <Card.Header title="Distribution (DonutChart & BarMeter)" />
          <Card.Body className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <DonutChart
              size={150}
              thickness={16}
              centerLabel="Total"
              centerValue="100%"
              slices={[
                { label: "Web", value: 52, color: "var(--chart-1)" },
                { label: "Mobile", value: 31, color: "var(--chart-2)" },
                { label: "API", value: 17, color: "var(--chart-3)" },
              ]}
            />
            <div className="flex flex-1 flex-col gap-3">
              <BarMeter label="Storage quota" value={68} />
              <BarMeter label="API usage" value={42} tone="ok" />
              <BarMeter label="Seat capacity" value={87} tone="warn" />
            </div>
          </Card.Body>
        </Card>

        <Card>
          <Card.Header title="Activity Matrix (OccupancyHeatmap)" />
          <Card.Body>
            <OccupancyHeatmap
              rows={["AM", "PM", "EVE"]}
              cols={["Mon", "Tue", "Wed", "Thu", "Fri"]}
              rowLabel="Shift"
              cells={["AM", "PM", "EVE"].flatMap((row, r) =>
                ["Mon", "Tue", "Wed", "Thu", "Fri"].map((col, c) => ({
                  row,
                  col,
                  value: ((r * 4 + c * 3 + 2) % 10) + 1,
                  max: 10,
                })),
              )}
            />
          </Card.Body>
        </Card>
      </div>
    </div>
  );
}
