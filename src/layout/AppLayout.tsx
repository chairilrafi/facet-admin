import { Link, Outlet, useRouterState } from "@tanstack/react-router";
import { clsx } from "clsx";
import * as React from "react";
import { useWebsiteReadiness } from "@/features/content/WebsiteReadiness";
import { NAV, type NavGroup, type NavItem } from "@/layout/nav";
import { Topbar } from "@/layout/Topbar";
import { type Role, useAuth } from "@/lib/auth";
import { useTheme } from "@/lib/theme";
import { usePersistentFlag } from "@/lib/ui-state";
import { CrystalMark } from "@/shared/CrystalMark";
import { IconChevronDown, IconChevronRight, IconMoon, IconSun } from "@/shared/icons";

const RAIL_KEY = "booking.rail.collapsed";

const RAIL_EXPANDED = 248;
const RAIL_COLLAPSED = 68;

export function AppLayout() {
  const { user } = useAuth();
  const [drawerOpen, setDrawerOpen] = React.useState(false);
  const [collapsed, setCollapsed] = usePersistentFlag(RAIL_KEY, false);
  const role: Role = user?.role ?? "staff";
  const groups = NAV[role] ?? [];
  const readiness = useWebsiteReadiness(role === "owner");
  const badges = React.useMemo<Record<string, number>>(() => {
    const map: Record<string, number> = {};
    if (readiness.remaining > 0) map["/content"] = readiness.remaining;
    return map;
  }, [readiness.remaining]);

  return (
    <div className="flex min-h-screen bg-bg">
      <aside
        className="sticky top-0 hidden h-screen shrink-0 overflow-hidden lg:block"
        style={{
          width: collapsed ? RAIL_COLLAPSED : RAIL_EXPANDED,
          transition: "width var(--dur-slow) var(--ease-out-soft)",
        }}
      >
        <Rail collapsed={collapsed} groups={groups} badges={badges} />
      </aside>

      {drawerOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-[rgb(10_21_53/0.5)] backdrop-blur-[2px]"
            onClick={() => setDrawerOpen(false)}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full overflow-y-auto" style={{ width: RAIL_EXPANDED }}>
            <Rail
              collapsed={false}
              groups={groups}
              badges={badges}
              onNavigate={() => setDrawerOpen(false)}
            />
          </div>
        </div>
      ) : null}

      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar
          onOpenDrawer={() => setDrawerOpen(true)}
          onToggleRail={() => setCollapsed(!collapsed)}
          railCollapsed={collapsed}
        />

        <main className="mx-auto w-full max-w-[1640px] flex-1 px-3 py-4 md:px-5 md:py-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

function Rail({
  collapsed,
  groups,
  badges,
  onNavigate,
}: {
  collapsed: boolean;
  groups: NavGroup[];
  badges?: Record<string, number>;
  onNavigate?: () => void;
}) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const searchStr = useRouterState({ select: (s) => s.location.searchStr });

  return (
    <div
      className="relative flex h-full flex-col border-r"
      style={{
        background: "linear-gradient(178deg, var(--rail-from), var(--rail-to))",
        borderColor: "var(--rail-hairline)",
        color: "var(--rail-fg)",
      }}
    >
      <div
        className="pointer-events-none absolute inset-0"
        style={{ background: "var(--rail-sheen)" }}
        aria-hidden="true"
      />

      <div
        className={clsx(
          "relative z-[1] flex h-14 items-center gap-2.5 border-b",
          collapsed ? "justify-center px-2" : "px-4",
        )}
        style={{ borderColor: "var(--rail-hairline)" }}
      >
        <span className="shrink-0" style={{ color: "var(--accent)" }}>
          <CrystalMark size={collapsed ? 20 : 22} />
        </span>
        {!collapsed ? (
          <span className="truncate font-display text-[14px] font-semibold tracking-[-0.015em]">
            Facet
          </span>
        ) : null}
      </div>

      <nav className="relative z-[1] flex flex-1 flex-col gap-1 overflow-y-auto px-2.5 py-3">
        {groups.map((group, gi) => (
          <div key={group.label ?? gi} className="flex flex-col gap-0.5">
            {group.label ? (
              collapsed ? (
                <span
                  className="mx-auto my-1.5 h-px w-5"
                  style={{ background: "var(--rail-hairline)" }}
                  aria-hidden="true"
                />
              ) : (
                <span
                  className="mt-3 px-2.5 pb-1 text-[12px] font-medium"
                  style={{ color: "var(--rail-muted)" }}
                >
                  {group.label}
                </span>
              )
            ) : null}

            {group.items.map((it) => {
              if (it.children?.length) {
                return (
                  <RailParentItem
                    key={`${it.to}-${it.label}`}
                    item={it}
                    collapsed={collapsed}
                    pathname={pathname}
                    searchStr={searchStr}
                    badge={badges?.[it.to]}
                    onNavigate={onNavigate}
                  />
                );
              }
              const itemKey = `${it.to}-${it.search?.section ?? ""}`;
              const currentSection = new URLSearchParams(searchStr).get("section");
              const isExactSearchActive = it.search?.section
                ? pathname === it.to && currentSection === it.search.section
                : undefined;
              return (
                <Link
                  key={itemKey}
                  to={it.to}
                  search={it.search}
                  onClick={onNavigate}
                  title={collapsed ? it.label : undefined}
                  activeOptions={it.search?.section ? { exact: false } : undefined}
                  className={clsx(
                    "group relative flex items-center rounded-[10px] text-[13.5px] transition-[background-color,color] ease-soft",
                    isExactSearchActive !== undefined
                      ? isExactSearchActive
                        ? "bg-[var(--rail-active-bg)] font-medium text-[color:var(--rail-active-fg)]"
                        : "text-[color:var(--rail-muted)] hover:bg-[var(--rail-hover-bg)] hover:text-[color:var(--rail-fg)]"
                      : "app-rail-link text-[color:var(--rail-muted)]",
                    collapsed ? "h-10 justify-center px-0" : "gap-2.5 py-1.5 pl-1.5 pr-2.5",
                  )}
                >
                  <span
                    className={clsx(
                      "app-rail-icon h-7 w-7 shrink-0 rounded-[7px]",
                      isExactSearchActive &&
                        "bg-[var(--rail-icon-active-bg)] text-[color:var(--rail-active-fg)]",
                    )}
                  >
                    {it.icon}
                  </span>
                  {!collapsed ? <span className="truncate">{it.label}</span> : null}
                  {!collapsed ? (
                    <span className="ml-auto opacity-0 transition-opacity ease-soft group-hover:opacity-50">
                      <IconChevronRight size={12} />
                    </span>
                  ) : null}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>

      <div
        className="relative z-[1] border-t p-2.5"
        style={{ borderColor: "var(--rail-hairline)" }}
      >
        <ThemeQuickToggle collapsed={collapsed} />
      </div>
    </div>
  );
}

function RailParentItem({
  item,
  collapsed,
  pathname,
  searchStr,
  badge,
  onNavigate,
}: {
  item: NavItem;
  collapsed: boolean;
  pathname: string;
  searchStr: string;
  badge?: number;
  onNavigate?: () => void;
}) {
  const currentParams = React.useMemo(() => new URLSearchParams(searchStr), [searchStr]);
  const urlSection = currentParams.get("section");
  const childSections = React.useMemo(
    () =>
      new Set(
        (item.children ?? []).map((c) => c.search?.section).filter((s): s is string => Boolean(s)),
      ),
    [item.children],
  );
  const isActiveRoute =
    (pathname === item.to || pathname.startsWith(`${item.to}/`)) &&
    (!urlSection || childSections.has(urlSection));
  const [open, setOpen] = React.useState(isActiveRoute);

  React.useEffect(() => {
    if (isActiveRoute) setOpen(true);
  }, [isActiveRoute]);

  if (collapsed) {
    return (
      <Link
        to={item.to}
        onClick={onNavigate}
        title={item.label}
        className="app-rail-link group relative flex h-10 items-center justify-center rounded-[10px] px-0 text-[13.5px] text-[color:var(--rail-muted)]"
      >
        <span className="app-rail-icon relative h-7 w-7 shrink-0 rounded-[7px]">
          {item.icon}
          {badge && badge > 0 ? (
            <span
              aria-hidden="true"
              className="absolute right-0.5 top-0.5 h-2 w-2 rounded-full bg-primary ring-2 ring-[var(--rail-from)]"
            />
          ) : null}
        </span>
      </Link>
    );
  }

  return (
    <div className="flex flex-col">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className={clsx(
          "app-rail-link group relative flex w-full items-center gap-2.5 rounded-[10px] py-1.5 pl-1.5 pr-2.5 text-left text-[13.5px] transition-[background-color,color] ease-soft",
          isActiveRoute
            ? "font-medium text-[color:var(--rail-active-fg)]"
            : "text-[color:var(--rail-muted)]",
        )}
      >
        <span
          className={clsx(
            "app-rail-icon h-7 w-7 shrink-0 rounded-[7px]",
            isActiveRoute && "bg-[var(--rail-icon-active-bg)] text-[color:var(--rail-active-fg)]",
          )}
        >
          {item.icon}
        </span>
        <span className="truncate">{item.label}</span>
        {badge && badge > 0 ? (
          <span
            title={`${badge} langkah belum selesai`}
            className="ml-auto inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[var(--rail-active-bg)] px-1.5 font-tabular text-[11px] font-semibold text-[color:var(--rail-active-fg)]"
          >
            {badge}
            <span className="sr-only"> langkah belum selesai</span>
          </span>
        ) : null}
        <span
          className={clsx(
            "transition-transform duration-[var(--dur-fast)] ease-soft",
            !(badge && badge > 0) && "ml-auto",
            open ? "rotate-0 opacity-70" : "-rotate-90 opacity-50",
          )}
        >
          <IconChevronDown size={13} />
        </span>
      </button>

      {open ? (
        <div
          className="ml-[21px] mt-0.5 flex flex-col gap-0.5 border-l pl-3"
          style={{ borderColor: "var(--rail-hairline)" }}
        >
          {item.children?.map((child, idx) => {
            const childSection = child.search?.section;
            const urlSection = currentParams.get("section");
            const isChildActive =
              isActiveRoute &&
              (childSection
                ? urlSection === childSection || (!urlSection && idx === 0)
                : !urlSection);
            return (
              <Link
                key={`${child.to}-${child.label}`}
                to={child.to}
                search={child.search}
                onClick={onNavigate}
                activeOptions={{ exact: false }}
                className={clsx(
                  "flex items-center gap-2 rounded-[8px] px-2.5 py-1.5 text-[13px] transition-[background-color,color] ease-soft",
                  isChildActive
                    ? "bg-[var(--rail-active-bg)] font-semibold text-[color:var(--rail-active-fg)]"
                    : "text-[color:var(--rail-muted)] hover:bg-[var(--rail-hover-bg)] hover:text-[color:var(--rail-fg)]",
                )}
              >
                {child.icon ? (
                  <span className="shrink-0 opacity-85" aria-hidden="true">
                    {child.icon}
                  </span>
                ) : null}
                <span className="truncate">{child.label}</span>
              </Link>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}

/** Toggle ringkas di kaki rail — ikon saja, langsung ganti terang/gelap. */
function ThemeQuickToggle({ collapsed }: { collapsed: boolean }) {
  const { resolved, setMode } = useTheme();
  const next = resolved === "dark" ? "light" : "dark";
  return (
    <button
      type="button"
      onClick={() => setMode(next)}
      title={next === "dark" ? "Ke tema gelap" : "Ke tema terang"}
      aria-label={next === "dark" ? "Ganti ke tema gelap" : "Ganti ke tema terang"}
      className={clsx(
        "flex items-center gap-2.5 rounded-[10px] text-[13px] text-[color:var(--rail-muted)] transition-[background-color,color] ease-soft hover:bg-[var(--rail-hover-bg)] hover:text-[color:var(--rail-fg)]",
        collapsed ? "h-10 w-full justify-center" : "py-1.5 pl-1.5 pr-2.5",
      )}
    >
      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[7px]">
        {resolved === "dark" ? <IconMoon size={15} /> : <IconSun size={15} />}
      </span>
      {!collapsed ? <span className="truncate">Ganti tema</span> : null}
    </button>
  );
}
