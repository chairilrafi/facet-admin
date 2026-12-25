import type { AxiosAdapter, AxiosResponse, InternalAxiosRequestConfig } from "axios";
import { handleMock, parseMockBody } from "@/mock/handlers";

/**
 * Facet Admin Template runs 100% locally with in-memory + localStorage mock data.
 * No backend API or environment variables required.
 */
export const USE_MOCK = true;

export const MOCK_LATENCY_MS = 60;

function delay(ms: number): Promise<void> {
  if (ms <= 0) return Promise.resolve();
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Synchronous axios adapter backed by the local mock store.
 * Returns the same `{ success, code, data }` envelope so existing hooks and
 * TanStack Query services continue to work without any network calls.
 */
export const mockAdapter: AxiosAdapter = async (config) => {
  const method = (config.method ?? "get").toUpperCase();
  const base = config.baseURL ?? "";
  const url = `${base}${config.url ?? ""}`;
  const body = parseMockBody(config.data);

  await delay(MOCK_LATENCY_MS);

  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(config.params ?? {})) {
    if (value !== undefined && value !== null) query.set(key, String(value));
  }
  const fullUrl = query.toString() ? `${url}?${query.toString()}` : url;

  let result: ReturnType<typeof handleMock>;
  try {
    result = handleMock(method, fullUrl, body);
  } catch (err) {
    result = { status: 500, data: { success: false, message: String(err) } };
  }

  const response: AxiosResponse = {
    data: result.data,
    status: result.status,
    statusText: result.status >= 400 ? "Error" : "OK",
    headers: { "content-type": "application/json" },
    config: config as InternalAxiosRequestConfig,
  };

  if (result.status >= 400) {
    const error = Object.assign(new Error(`Mock ${result.status} ${method} ${url}`), {
      isAxiosError: true,
      config: config as InternalAxiosRequestConfig,
      response,
    });
    throw error;
  }

  return response;
};
