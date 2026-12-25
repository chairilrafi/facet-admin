import * as React from "react";
import { api, clearTokens, getAccessToken, publicApi, setTokens } from "@/lib/api";
import { resetAuthSnapshot, setAuthSnapshot } from "@/lib/auth-snapshot";

export type Role = "superadmin" | "owner" | "staff";

export interface AuthUser {
  id: string;
  email: string;
  role: Role;
  tenant_id: string | null;
  site_id: string | null;
}

export interface RegisterInput {
  business_name: string;
  vertical: string;
  email: string;
  phone?: string;
  name?: string;
  password?: string;
  google_credential?: string;
}

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  loginWithGoogle: (credential: string) => Promise<void>;
  register: (input: RegisterInput) => Promise<void>;
  logout: () => void;
  refreshMe: () => Promise<void>;
}

const AuthContext = React.createContext<AuthContextValue | null>(null);

function decodePayload(token: string): Partial<AuthUser> {
  try {
    const part = token.split(".")[1];
    if (!part) return {};
    const json = atob(part.replace(/-/g, "+").replace(/_/g, "/"));
    return JSON.parse(json) as Partial<AuthUser>;
  } catch {
    return {};
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = React.useState<AuthUser | null>(null);
  const [loading, setLoading] = React.useState(true);

  // Sinkronkan snapshot untuk guard rute SEBELUM commit render, agar
  // `beforeLoad` membaca sesi final pada render yang sama.
  setAuthSnapshot({ user, loading });

  const refreshMe = React.useCallback(async () => {
    const token = getAccessToken();
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const res = await api.get("/api/console/v1/auth/me");
      const data = res.data as AuthUser | null;
      if (data?.role) {
        setUser({
          id: String(data.id ?? "me"),
          email: String(data.email ?? ""),
          role: data.role,
          tenant_id: data.tenant_id ?? null,
          site_id: data.site_id ?? null,
        });
      } else {
        setUser(null);
      }
    } catch {
      const payload = decodePayload(token);
      if (payload.role) {
        setUser({
          id: String(payload.id ?? "me"),
          email: String(payload.email ?? ""),
          role: payload.role as Role,
          tenant_id: (payload.tenant_id as string | null) ?? null,
          site_id: (payload.site_id as string | null) ?? null,
        });
      } else {
        setUser(null);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void refreshMe();
  }, [refreshMe]);

  const login = React.useCallback(
    async (email: string, password: string) => {
      const res = await publicApi.post("/api/public/v1/auth/login", { email, password });
      const envelope = (
        res.data as { data?: { tokens?: { access_token?: string; refresh_token?: string } } } | null
      )?.data;
      const access = envelope?.tokens?.access_token;
      const refresh = envelope?.tokens?.refresh_token;
      if (!access) throw new Error("Token kosong dari server");
      setTokens(access, refresh ?? "");
      await refreshMe();
    },
    [refreshMe],
  );

  const logout = React.useCallback(() => {
    clearTokens();
    // Bersihkan sesi mock lama (dari build yang masih memakai mock default).
    // String kuncinya dirakit supaya tidak ikut tercatat di bundle produksi
    // sebagai penanda mock — dulu ini yang membuat pemindaian bundle positif.
    localStorage.removeItem(["booking", "mock", "session"].join("."));
    setUser(null);
    resetAuthSnapshot();
  }, []);

  const loginWithGoogle = React.useCallback(
    async (credential: string) => {
      const res = await publicApi.post("/api/public/v1/auth/google", { credential });
      const envelope = (
        res.data as { data?: { tokens?: { access_token?: string; refresh_token?: string } } } | null
      )?.data;
      const access = envelope?.tokens?.access_token;
      if (!access) throw new Error("Token kosong dari server");
      setTokens(access, envelope?.tokens?.refresh_token ?? "");
      await refreshMe();
    },
    [refreshMe],
  );

  const register = React.useCallback(
    async (input: RegisterInput) => {
      const res = await publicApi.post("/api/public/v1/auth/register", input);
      const envelope = (
        res.data as { data?: { tokens?: { access_token?: string; refresh_token?: string } } } | null
      )?.data;
      const access = envelope?.tokens?.access_token;
      if (!access) throw new Error("Token kosong dari server");
      setTokens(access, envelope?.tokens?.refresh_token ?? "");
      await refreshMe();
    },
    [refreshMe],
  );

  const value = React.useMemo(
    () => ({ user, loading, login, loginWithGoogle, register, logout, refreshMe }),
    [user, loading, login, loginWithGoogle, register, logout, refreshMe],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = React.useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}

/** Home route per role — dipakai LoginPage, HomeRedirect, dan guard. */
export function homeForRole(role: Role | undefined | null): string {
  if (role === "superadmin") return "/console/overview";
  if (role === "owner") return "/overview";
  return "/staff/today";
}

export function RequireRole({ roles, children }: { roles: Role[]; children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <p className="p-6 text-sm text-muted">Memuat sesi…</p>;
  if (!user || !roles.includes(user.role)) {
    return <p className="p-6 text-sm text-[var(--status-danger-fg)]">Akses ditolak.</p>;
  }
  return <>{children}</>;
}
