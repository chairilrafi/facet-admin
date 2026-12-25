/**
 * Kredensial Google tiruan untuk mode mock.
 *
 * Bentuknya sengaja dibuat seperti ID token Google (JWT tiga segmen) supaya
 * alur frontend identik dengan produksi: `GoogleButton` mengirim `credential`
 * utuh, dan `handlers.ts` membaca klaim `email` dari payload — persis seperti
 * yang akan dilakukan backend saat memverifikasi token Google asli.
 *
 * Pilih akun lewat `VITE_MOCK_GOOGLE_EMAIL` (default: owner). Ini menggantikan
 * tombol "masuk cepat" yang dulu ada di UI.
 */
const MOCK_GOOGLE_EMAIL =
  (import.meta.env?.VITE_MOCK_GOOGLE_EMAIL as string | undefined) ?? "owner@padelkuningan.id";

function b64url(input: string): string {
  return btoa(input).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function segment(payload: Record<string, unknown>): string {
  const now = Math.floor(Date.now() / 1000);
  return [
    b64url(JSON.stringify({ alg: "RS256", typ: "JWT", kid: "mock" })),
    b64url(JSON.stringify({ ...payload, iat: now, exp: now + 3600 })),
    b64url("mock-signature"),
  ].join(".");
}

export function createMockGoogleCredential(email: string = MOCK_GOOGLE_EMAIL): string {
  const local = email.split("@")[0] ?? "user";
  return segment({
    iss: "https://accounts.google.com",
    aud: "mock-client-id.apps.googleusercontent.com",
    email,
    email_verified: true,
    name: local,
    sub: `mock-${local}`,
  });
}
