import {
  createRootRoute,
  createRoute,
  createRouter,
  Navigate,
  Outlet,
  type RouteComponent,
  redirect,
} from "@tanstack/react-router";
import AnalyticsPage from "@/app/AnalyticsPage";
import { ConsoleBookingDetailPage, TenantBookingDetailPage } from "@/app/BookingDetailPage";
import BookingFormPage from "@/app/BookingFormPage";
import BookingsPage from "@/app/BookingsPage";
import CalendarPage from "@/app/CalendarPage";
import CheckinPage from "@/app/CheckinPage";
import ConsoleAuditPage from "@/app/ConsoleAuditPage";
import ConsoleBookingsPage from "@/app/ConsoleBookingsPage";
import ConsoleDomainsPage from "@/app/ConsoleDomainsPage";
import ConsoleOverviewPage from "@/app/ConsoleOverviewPage";
import ConsolePayoutsPage from "@/app/ConsolePayoutsPage";
import ConsoleSettingsPage from "@/app/ConsoleSettingsPage";
import ConsoleTenantsPage from "@/app/ConsoleTenantsPage";
import ConsoleUsersPage from "@/app/ConsoleUsersPage";
import ContentThemePage from "@/app/ContentThemePage";
import DomainsPage from "@/app/DomainsPage";
import FacilitiesPage from "@/app/FacilitiesPage";
import ForgotPasswordPage from "@/app/ForgotPasswordPage";
import InstructorsPage from "@/app/InstructorsPage";
import LoginPage from "@/app/LoginPage";
import OnboardingPage from "@/app/OnboardingPage";
import OwnerOverviewPage from "@/app/OwnerOverviewPage";
import PackagesPage from "@/app/PackagesPage";
import PaymentPage from "@/app/PaymentPage";
import PromosPage from "@/app/PromosPage";
import RegisterPage from "@/app/RegisterPage";
import ResetPasswordPage from "@/app/ResetPasswordPage";
import ResourcesPage from "@/app/ResourcesPage";
import SettingsPage from "@/app/SettingsPage";
import ShowcaseComponentsPage from "@/app/ShowcaseComponentsPage";
import ShowcaseDataPage from "@/app/ShowcaseDataPage";
import ShowcaseFormsPage from "@/app/ShowcaseFormsPage";
import SiteDetailPage from "@/app/SiteDetailPage";
import SiteFormPage from "@/app/SiteFormPage";
import SitesPage from "@/app/SitesPage";
import StaffTodayPage from "@/app/StaffTodayPage";
import UsersPage from "@/app/UsersPage";
import { AppLayout } from "@/layout/AppLayout";
import { AuthLayout } from "@/layout/AuthLayout";
import { getAccessToken } from "@/lib/api";
import { homeForRole, type Role, useAuth } from "@/lib/auth";
import { getAuthSnapshot } from "@/lib/auth-snapshot";

function requireAuth() {
  if (!getAccessToken()) {
    throw redirect({ to: "/login" });
  }
}

function requireRole(roles: Role[]) {
  requireAuth();
  const { user } = getAuthSnapshot();
  if (!user) {
    throw redirect({ to: "/login" });
  }
  if (!roles.includes(user.role)) {
    throw redirect({ to: homeForRole(user.role) });
  }
}

const rootRoute = createRootRoute({
  component: () => <Outlet />,
});

const loginRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/login",
  component: () => (
    <AuthLayout>
      <LoginPage />
    </AuthLayout>
  ),
});

const registerRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/register",
  validateSearch: (search: Record<string, unknown>): { vertical?: string; email?: string } => {
    const out: { vertical?: string; email?: string } = {};
    if (typeof search.vertical === "string") out.vertical = search.vertical;
    if (typeof search.email === "string") out.email = search.email;
    return out;
  },
  component: () => (
    <AuthLayout>
      <RegisterPage />
    </AuthLayout>
  ),
});

const forgotPasswordRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/forgot-password",
  component: () => (
    <AuthLayout>
      <ForgotPasswordPage />
    </AuthLayout>
  ),
});

const resetPasswordRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/reset-password",
  validateSearch: (search: Record<string, unknown>): { token?: string } => {
    const out: { token?: string } = {};
    if (typeof search.token === "string") out.token = search.token;
    return out;
  },
  component: () => (
    <AuthLayout>
      <ResetPasswordPage />
    </AuthLayout>
  ),
});

const protectedRoute = createRoute({
  getParentRoute: () => rootRoute,
  id: "protected",
  beforeLoad: () => requireAuth(),
  component: AppLayout,
});

const consoleRoute = createRoute({
  getParentRoute: () => protectedRoute,
  id: "console",
  beforeLoad: () => requireRole(["superadmin"]),
  component: () => <Outlet />,
});

const tenantRoute = createRoute({
  getParentRoute: () => protectedRoute,
  id: "tenant",
  beforeLoad: () => requireRole(["owner"]),
  component: () => <Outlet />,
});

const staffRoute = createRoute({
  getParentRoute: () => protectedRoute,
  id: "staff",
  beforeLoad: () => requireRole(["staff"]),
  component: () => <Outlet />,
});

function HomeRedirect() {
  const { user, loading } = useAuth();
  if (loading) return <p className="p-6 text-sm text-muted">Loading…</p>;
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={homeForRole(user.role)} replace />;
}

const indexRoute = createRoute({
  getParentRoute: () => protectedRoute,
  path: "/",
  component: HomeRedirect,
});

function consoleLeaf<TPath extends string>(path: TPath, component: RouteComponent) {
  return createRoute({ getParentRoute: () => consoleRoute, path, component });
}
function tenantLeaf<TPath extends string>(path: TPath, component: RouteComponent) {
  return createRoute({ getParentRoute: () => tenantRoute, path, component });
}
function staffLeaf<TPath extends string>(path: TPath, component: RouteComponent) {
  return createRoute({ getParentRoute: () => staffRoute, path, component });
}

const consoleOverviewRoute = consoleLeaf("/console/overview", ConsoleOverviewPage);
const consoleTenantsRoute = consoleLeaf("/console/tenants", ConsoleTenantsPage);
const consoleBookingsRoute = consoleLeaf("/console/bookings", ConsoleBookingsPage);
const consoleBookingDetailRoute = consoleLeaf("/console/bookings/$id", ConsoleBookingDetailPage);
const consoleUsersRoute = consoleLeaf("/console/users", ConsoleUsersPage);
const consoleDomainsRoute = consoleLeaf("/console/domains", ConsoleDomainsPage);
const consolePayoutsRoute = consoleLeaf("/console/payouts", ConsolePayoutsPage);
const consoleAuditRoute = consoleLeaf("/console/audit", ConsoleAuditPage);
const consoleSettingsRoute = consoleLeaf("/console/settings", ConsoleSettingsPage);

const overviewRoute = tenantLeaf("/overview", OwnerOverviewPage);
const analyticsRoute = tenantLeaf("/analytics", AnalyticsPage);
const onboardingRoute = tenantLeaf("/onboarding", OnboardingPage);
const sitesRoute = tenantLeaf("/sites", SitesPage);
const siteNewRoute = tenantLeaf("/sites/new", SiteFormPage);
const siteDetailRoute = tenantLeaf("/sites/$id", SiteDetailPage);
const siteEditRoute = tenantLeaf("/sites/$id/edit", SiteFormPage);
const resourcesRoute = tenantLeaf("/resources", ResourcesPage);
const facilitiesRoute = tenantLeaf("/facilities", FacilitiesPage);
const instructorsRoute = tenantLeaf("/instructors", InstructorsPage);
const bookingsRoute = tenantLeaf("/bookings", BookingsPage);
const bookingNewRoute = tenantLeaf("/bookings/new", BookingFormPage);
const bookingDetailRoute = tenantLeaf("/bookings/$id", TenantBookingDetailPage);
const bookingEditRoute = tenantLeaf("/bookings/$id/edit", BookingFormPage);
const calendarRoute = tenantLeaf("/calendar", CalendarPage);
const usersRoute = tenantLeaf("/users", UsersPage);
const auditRoute = tenantLeaf("/audit", ConsoleAuditPage);
const contentRoute = createRoute({
  getParentRoute: () => tenantRoute,
  path: "/content",
  validateSearch: (search: Record<string, unknown>): { section?: string } => {
    if (typeof search.section === "string") return { section: search.section };
    return {};
  },
  component: ContentThemePage,
});
const domainsRoute = tenantLeaf("/domains", DomainsPage);
const paymentRoute = tenantLeaf("/payment", PaymentPage);
const promosRoute = tenantLeaf("/promos", PromosPage);
const packagesRoute = tenantLeaf("/packages", PackagesPage);
const settingsRoute = tenantLeaf("/settings", SettingsPage);

const showcaseFormsRoute = tenantLeaf("/showcase/forms", ShowcaseFormsPage);
const showcaseComponentsRoute = tenantLeaf("/showcase/components", ShowcaseComponentsPage);
const showcaseDataRoute = tenantLeaf("/showcase/data", ShowcaseDataPage);

const todayRoute = staffLeaf("/staff/today", StaffTodayPage);
const staffCalendarRoute = staffLeaf("/staff/calendar", CalendarPage);
const checkinRoute = staffLeaf("/staff/checkin", CheckinPage);

const routeTree = rootRoute.addChildren([
  loginRoute,
  registerRoute,
  forgotPasswordRoute,
  resetPasswordRoute,
  protectedRoute.addChildren([
    indexRoute,
    consoleRoute.addChildren([
      consoleOverviewRoute,
      consoleTenantsRoute,
      consoleBookingsRoute,
      consoleBookingDetailRoute,
      consoleUsersRoute,
      consoleDomainsRoute,
      consolePayoutsRoute,
      consoleAuditRoute,
      consoleSettingsRoute,
    ]),
    tenantRoute.addChildren([
      overviewRoute,
      analyticsRoute,
      onboardingRoute,
      sitesRoute,
      siteNewRoute,
      siteDetailRoute,
      siteEditRoute,
      resourcesRoute,
      facilitiesRoute,
      instructorsRoute,
      bookingsRoute,
      bookingNewRoute,
      bookingDetailRoute,
      bookingEditRoute,
      calendarRoute,
      usersRoute,
      auditRoute,
      contentRoute,
      domainsRoute,
      paymentRoute,
      promosRoute,
      packagesRoute,
      settingsRoute,
      showcaseFormsRoute,
      showcaseComponentsRoute,
      showcaseDataRoute,
    ]),
    staffRoute.addChildren([todayRoute, staffCalendarRoute, checkinRoute]),
  ]),
]);

export const router = createRouter({ routeTree });

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}
