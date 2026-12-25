import type { AxiosInstance, InternalAxiosRequestConfig } from "axios";
import axios from "axios";
import { mockAdapter } from "@/mock/adapter";

export const API_URL = "local://facet-mock";

const ACCESS_KEY = "facet.access_token";
const REFRESH_KEY = "facet.refresh_token";
const LOGGED_OUT_KEY = "facet.logged_out";

function makeDemoToken(): string {
  const payload = {
    id: "user-owner",
    email: "owner@padelku.example",
    role: "owner",
    tenant_id: "tenant-1",
    site_id: null,
  };
  return `mock.${btoa(JSON.stringify(payload)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "")}.sig`;
}

export function getAccessToken(): string | null {
  const existing = localStorage.getItem(ACCESS_KEY);
  if (existing) return existing;
  // Auto-seed a demo session on first visit so the template opens directly to the dashboard.
  if (!localStorage.getItem(LOGGED_OUT_KEY)) {
    const demo = makeDemoToken();
    localStorage.setItem(ACCESS_KEY, demo);
    localStorage.setItem(REFRESH_KEY, "mock-refresh-demo");
    return demo;
  }
  return null;
}

export function getRefreshToken(): string | null {
  return localStorage.getItem(REFRESH_KEY);
}

export function setTokens(access: string, refresh: string): void {
  localStorage.removeItem(LOGGED_OUT_KEY);
  localStorage.setItem(ACCESS_KEY, access);
  localStorage.setItem(REFRESH_KEY, refresh);
}

export function clearTokens(): void {
  localStorage.removeItem(ACCESS_KEY);
  localStorage.removeItem(REFRESH_KEY);
  localStorage.setItem(LOGGED_OUT_KEY, "1");
}

function attachAuth(client: AxiosInstance): void {
  client.interceptors.request.use((config: InternalAxiosRequestConfig) => {
    const token = getAccessToken();
    if (token) config.headers.set("Authorization", `Bearer ${token}`);
    return config;
  });
}

/**
 * Local mock-backed clients — always attached synchronously so there is zero
 * network traffic and zero race condition on initial render.
 */
export const api: AxiosInstance = axios.create({
  baseURL: API_URL,
  timeout: 10_000,
  headers: { "Content-Type": "application/json" },
  adapter: mockAdapter,
});

export const publicApi: AxiosInstance = axios.create({
  baseURL: API_URL,
  timeout: 10_000,
  headers: { "Content-Type": "application/json" },
  adapter: mockAdapter,
});

attachAuth(api);

// Unwrap `{ success, code, data }` envelope once so callers receive raw payloads.
api.interceptors.response.use((res) => {
  const body = res.data as { data?: unknown } | null | undefined;
  if (body && typeof body === "object" && "data" in body) {
    res.data = (body as { data: unknown }).data;
  }
  return res;
});
