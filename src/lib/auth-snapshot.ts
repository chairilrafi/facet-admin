import type { AuthUser } from "@/lib/auth";

export interface AuthSnapshot {
  user: AuthUser | null;
  loading: boolean;
}

const EMPTY: AuthSnapshot = { user: null, loading: true };

let snapshot: AuthSnapshot = EMPTY;

/**
 * Ditulis sinkron saat AuthProvider render supaya `beforeLoad` rute dapat
 * membaca sesi final tanpa race. Router hanya dirender setelah `loading`
 * selesai (gate di main.tsx).
 */
export function setAuthSnapshot(next: AuthSnapshot): void {
  snapshot = next;
}

export function getAuthSnapshot(): AuthSnapshot {
  return snapshot;
}

export function resetAuthSnapshot(): void {
  snapshot = EMPTY;
}
