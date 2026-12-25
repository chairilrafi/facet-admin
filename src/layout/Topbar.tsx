import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { clsx } from "clsx";
import * as React from "react";
import { fetchBooking } from "@/features/bookings/service";
import { fetchSites } from "@/features/site/service";
import { crumbsFor } from "@/layout/nav";
import { homeForRole, type Role, useAuth } from "@/lib/auth";
import { useTheme } from "@/lib/theme";
import {
  IconChevronDown,
  IconChevronRight,
  IconLogout,
  IconMenu,
  IconMoon,
  IconPanelLeft,
  IconSun,
} from "@/shared/icons";

const ROLE_LABEL: Record<Role, string> = {
  superadmin: "Superadmin",
  owner: "Owner",
  staff: "Staff",
};

function displayName(email: string): string {
  const local = email.split("@")[0] ?? "";
  return local
    .split(/[._-]/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function initials(email: string): string {
  const name = email.split("@")[0] ?? "";
  return name.slice(0, 2).toUpperCase() || "?";
}

export function Topbar({
  onOpenDrawer,
  onToggleRail,
  railCollapsed,
}: {
  onOpenDrawer: () => void;
  onToggleRail: () => void;
  railCollapsed: boolean;
}) {
  const { user, logout } = useAuth();
  const { resolved, setMode } = useTheme();
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const role: Role = user?.role ?? "staff";
  const siteEditId = /^\/sites\/([^/]+)\/edit$/.exec(pathname)?.[1];
  const sitesQ = useQuery({
    queryKey: ["sites"],
    queryFn: fetchSites,
    enabled: Boolean(siteEditId),
  });
  const bookingEditId = /^\/bookings\/([^/]+)\/edit$/.exec(pathname)?.[1];
  const bookingQ = useQuery({
    queryKey: ["booking", "tenant", bookingEditId],
    queryFn: () => fetchBooking("tenant", bookingEditId as string),
    enabled: Boolean(bookingEditId),
  });
  const entityName =
    (siteEditId ? sitesQ.data?.find((s) => s.id === siteEditId)?.name : undefined) ??
    (bookingEditId ? (bookingQ.data?.customer_name ?? undefined) : undefined);
  const crumbs = crumbsFor(pathname, role, entityName);

  const [menuOpen, setMenuOpen] = React.useState(false);
  const rootRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (!menuOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setMenuOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [menuOpen]);

  return (
    <header className="sticky top-0 z-40 border-b border-hairline bg-elevated/90 backdrop-blur">
      <div className="flex h-14 items-center gap-3 px-4 py-2.5 md:px-6">
        {/* Drawer (mobile) */}
        <button
          type="button"
          onClick={onOpenDrawer}
          aria-label="Buka menu"
          className="rounded-[8px] p-1.5 text-muted transition-colors ease-soft hover:bg-hairline-soft hover:text-fg lg:hidden"
        >
          <IconMenu size={18} />
        </button>

        {/* Rail collapse (desktop) */}
        <button
          type="button"
          onClick={onToggleRail}
          aria-label={railCollapsed ? "Lebarkan sidebar" : "Persempit sidebar"}
          aria-pressed={railCollapsed}
          className="hidden rounded-[8px] p-1.5 text-muted transition-colors ease-soft hover:bg-hairline-soft hover:text-fg lg:inline-flex"
        >
          <IconPanelLeft size={18} />
        </button>

        <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1.5">
          {crumbs.map((c, i) => (
            <React.Fragment key={`${c.label}-${i}`}>
              {i > 0 ? (
                <span className="text-muted opacity-50" aria-hidden="true">
                  <IconChevronRight size={12} />
                </span>
              ) : null}
              {i < crumbs.length - 1 && c.to ? (
                <Link
                  to={c.to}
                  className="meta-label hidden truncate transition-colors ease-soft hover:text-fg sm:inline"
                >
                  {c.label}
                </Link>
              ) : (
                <span
                  className={clsx(
                    "truncate",
                    i === crumbs.length - 1
                      ? "font-display text-[14px] font-semibold tracking-[-0.01em] text-fg"
                      : "meta-label hidden sm:inline",
                  )}
                >
                  {c.label}
                </span>
              )}
            </React.Fragment>
          ))}
        </nav>

        <div ref={rootRef} className="ml-auto flex items-center gap-1.5">
          {/* Tema — satu klik langsung berpindah terang ⇄ gelap */}
          <button
            type="button"
            onClick={() => setMode(resolved === "dark" ? "light" : "dark")}
            title={resolved === "dark" ? "Ganti ke tema terang" : "Ganti ke tema gelap"}
            aria-label={resolved === "dark" ? "Ganti ke tema terang" : "Ganti ke tema gelap"}
            className="group grid h-8 w-8 place-items-center rounded-full border border-hairline bg-elevated text-muted transition-[color,border-color,transform] ease-soft hover:border-accent hover:text-fg active:scale-[0.94]"
          >
            <span className="transition-transform duration-[var(--dur-slow)] ease-soft group-hover:rotate-[18deg]">
              {resolved === "dark" ? <IconMoon size={15} /> : <IconSun size={15} />}
            </span>
          </button>

          <span className="mx-0.5 hidden h-5 w-px bg-hairline sm:block" aria-hidden="true" />

          {/* Akun */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              aria-label="Menu akun"
              aria-expanded={menuOpen}
              aria-haspopup="menu"
              className="flex items-center gap-2 rounded-full border border-hairline bg-elevated py-1 pl-1 pr-2 transition-[border-color,transform] ease-soft hover:border-accent active:scale-[0.98]"
            >
              <span
                className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full font-mono text-[10px] font-medium text-white"
                style={{
                  background: "linear-gradient(140deg, var(--facet-400), var(--facet-700))",
                  boxShadow: "inset 0 1px 0 rgb(255 255 255 / 0.35)",
                }}
              >
                {initials(user?.email ?? "")}
              </span>
              <span className="hidden max-w-[140px] truncate text-[13px] font-medium text-fg sm:block">
                {user?.email ? displayName(user.email) : "—"}
              </span>
              <span className="text-muted" aria-hidden="true">
                <IconChevronDown size={13} />
              </span>
            </button>

            {menuOpen ? (
              <div
                role="menu"
                className="absolute right-0 top-[calc(100%+6px)] z-50 w-[232px] overflow-hidden rounded-[var(--control-radius)] border border-hairline bg-elevated shadow-[var(--shadow-ambient-strong)]"
              >
                <div className="border-b border-hairline-soft px-3 py-2.5">
                  <p className="truncate text-[13px] font-medium text-fg">{user?.email ?? "—"}</p>
                  <p className="meta-label mt-0.5">
                    {ROLE_LABEL[role]}
                    {user?.site_id ? ` · ${user.site_id.slice(0, 8)}` : " · Semua site"}
                  </p>
                </div>
                <div className="p-1">
                  <Link
                    to={homeForRole(role)}
                    onClick={() => setMenuOpen(false)}
                    className="flex w-full items-center rounded-[8px] px-2.5 py-1.5 text-[13px] text-muted transition-colors ease-soft hover:bg-hairline-soft hover:text-fg"
                  >
                    Beranda
                  </Link>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      logout();
                      void navigate({ to: "/login" });
                    }}
                    className="flex w-full items-center gap-2 rounded-[8px] px-2.5 py-1.5 text-left text-[13px] text-[var(--status-danger-fg)] transition-colors ease-soft hover:bg-[var(--status-danger-bg)]"
                  >
                    <IconLogout size={14} />
                    Keluar
                  </button>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </header>
  );
}
