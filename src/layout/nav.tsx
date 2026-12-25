import type { LinkProps } from "@tanstack/react-router";
import type * as React from "react";
import type { Role } from "@/lib/auth";
import {
  IconBuilding,
  IconCalendar,
  IconCard,
  IconClock,
  IconGlobe,
  IconGrid,
  IconHelpCircle,
  IconHistory,
  IconImage,
  IconLayers,
  IconLink,
  IconOverview,
  IconPackage,
  IconPalette,
  IconScan,
  IconSettings,
  IconShield,
  IconSliders,
  IconTag,
  IconTenants,
  IconTicket,
  IconTrendUp,
  IconUsers,
  IconWallet,
} from "@/shared/icons";

export interface NavChildItem {
  to: string;
  label: string;
  icon?: React.ReactNode;
  search?: Record<string, string>;
}

export interface NavItem {
  to: string;
  label: string;
  icon: React.ReactNode;
  search?: Record<string, string>;
  children?: NavChildItem[];
}

export interface NavGroup {
  label?: string;
  items: NavItem[];
}

/** Single source of truth for sidebar navigation and topbar breadcrumbs. */
export const NAV: Record<Role, NavGroup[]> = {
  superadmin: [
    {
      label: "Overview",
      items: [
        { to: "/console/overview", label: "Dashboard", icon: <IconOverview /> },
        { to: "/console/tenants", label: "Workspaces", icon: <IconTenants /> },
        { to: "/console/bookings", label: "Orders", icon: <IconTicket /> },
        { to: "/console/payouts", label: "Payouts", icon: <IconWallet /> },
      ],
    },
    {
      label: "System",
      items: [
        { to: "/console/domains", label: "Domains", icon: <IconGlobe /> },
        { to: "/console/users", label: "Team & Roles", icon: <IconUsers /> },
        { to: "/console/audit", label: "Audit Log", icon: <IconHistory /> },
        { to: "/console/settings", label: "Settings", icon: <IconSettings /> },
      ],
    },
  ],
  owner: [
    {
      label: "Overview",
      items: [
        { to: "/overview", label: "Dashboard", icon: <IconOverview /> },
        { to: "/analytics", label: "Analytics", icon: <IconTrendUp /> },
        { to: "/calendar", label: "Calendar", icon: <IconCalendar /> },
      ],
    },
    {
      label: "Management",
      items: [
        { to: "/sites", label: "Workspaces", icon: <IconBuilding /> },
        { to: "/resources", label: "Items", icon: <IconSliders /> },
        { to: "/bookings", label: "Orders", icon: <IconTicket /> },
        { to: "/instructors", label: "Customers", icon: <IconUsers /> },
        { to: "/facilities", label: "Categories", icon: <IconLayers /> },
      ],
    },
    {
      label: "Commerce & Billing",
      items: [
        { to: "/payment", label: "Invoices", icon: <IconCard /> },
        { to: "/packages", label: "Plans & Packages", icon: <IconPackage /> },
        { to: "/promos", label: "Discounts", icon: <IconTag /> },
      ],
    },
    {
      label: "Content & Design",
      items: [
        {
          to: "/content",
          label: "Site Builder",
          icon: <IconPalette />,
          children: [
            {
              to: "/content",
              label: "Theme & Hero",
              icon: <IconPalette size={14} />,
              search: { section: "tema" },
            },
            {
              to: "/content",
              label: "Gallery",
              icon: <IconImage size={14} />,
              search: { section: "galeri" },
            },
            {
              to: "/content",
              label: "FAQ",
              icon: <IconHelpCircle size={14} />,
              search: { section: "faq" },
            },
            {
              to: "/content",
              label: "SEO",
              icon: <IconGlobe size={14} />,
              search: { section: "seo" },
            },
          ],
        },
        { to: "/domains", label: "Domains", icon: <IconLink /> },
        {
          to: "/content",
          label: "Policies",
          icon: <IconShield />,
          search: { section: "kebijakan" },
        },
      ],
    },
    {
      label: "UI & Forms Showcase",
      items: [
        { to: "/showcase/forms", label: "Forms", icon: <IconClock /> },
        { to: "/showcase/components", label: "Components", icon: <IconGrid /> },
        { to: "/showcase/data", label: "Tables & Charts", icon: <IconLayers /> },
      ],
    },
    {
      label: "System",
      items: [
        { to: "/users", label: "Team & Roles", icon: <IconUsers /> },
        { to: "/audit", label: "Audit Log", icon: <IconHistory /> },
        { to: "/settings", label: "Settings", icon: <IconSettings /> },
      ],
    },
  ],
  staff: [
    {
      label: "Workspace",
      items: [
        { to: "/staff/today", label: "Today", icon: <IconOverview /> },
        { to: "/staff/calendar", label: "Calendar", icon: <IconCalendar /> },
        { to: "/staff/checkin", label: "Check-in", icon: <IconScan /> },
      ],
    },
  ],
};

export interface Crumb {
  label: string;
  to?: LinkProps["to"];
}

/**
 * Derive breadcrumbs from pathname using nav labels so sidebar and topbar stay in sync.
 */
export function crumbsFor(pathname: string, role: Role, siteName?: string): Crumb[] {
  const segments = pathname.split("/").filter(Boolean);
  if (!segments.length) return [];

  const path = `/${segments.join("/")}`;
  const items = (NAV[role] ?? []).flatMap((g) => g.items.map((it) => ({ ...it, group: g.label })));
  const match =
    items.find((it) => it.to === path) ?? items.find((it) => path.startsWith(`${it.to}/`));
  if (!match) return [];

  const crumbs: Crumb[] = [];
  if (match.group && match.group !== match.label) crumbs.push({ label: match.group });
  crumbs.push({ label: match.label, to: match.to as LinkProps["to"] });
  const extra = segments.slice(match.to.split("/").filter(Boolean).length);
  const last = extra[extra.length - 1];
  if (last === "new") {
    crumbs.push({ label: "Create" });
  } else if (last === "edit") {
    crumbs.push({ label: siteName || extra[0].slice(0, 8) }, { label: "Edit" });
  } else if (extra.length) {
    crumbs.push({ label: extra[0].slice(0, 8) });
  }
  return crumbs;
}
