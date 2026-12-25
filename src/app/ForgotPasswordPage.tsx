import { Link } from "@tanstack/react-router";
import * as React from "react";
import { AuthCard } from "@/layout/AuthLayout";
import { publicApi } from "@/lib/api";
import { Button } from "@/shared/Button";
import { Field, Input } from "@/shared/Input";
import { IconArrowUpRight } from "@/shared/icons";

export default function ForgotPasswordPage() {
  const [email, setEmail] = React.useState("");
  const [sent, setSent] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await publicApi.post("/api/public/v1/auth/forgot-password", { email });
      setSent(true);
    } catch (err) {
      setError(messageFor(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthCard>
      <h1 className="font-display text-[22px] font-semibold leading-tight tracking-[-0.03em] text-fg">
        Lupa password
      </h1>
      <p className="mt-2 text-[12px] leading-relaxed text-muted">
        Masukkan email akun Anda. Kami kirimkan tautan untuk membuat password baru.
      </p>

      {sent ? (
        <div
          role="status"
          className="mt-6 rounded-[var(--control-radius)] px-3 py-2.5 text-[12px] leading-relaxed"
          style={{ background: "var(--status-ok-bg)", color: "var(--status-ok-fg)" }}
        >
          Jika email tersebut terdaftar, tautan reset password sudah dikirim. Periksa kotak masuk
          Anda (tautan berlaku 1 jam).
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-4">
          <Field label="Email" required>
            <Input
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nama@venue.id"
            />
          </Field>

          {error ? (
            <div
              role="alert"
              className="rounded-[var(--control-radius)] px-3 py-2.5 text-[12px] leading-relaxed"
              style={{ background: "var(--status-danger-bg)", color: "var(--status-danger-fg)" }}
            >
              {error}
            </div>
          ) : null}

          <Button
            type="submit"
            size="lg"
            block
            disabled={busy || email.length === 0}
            trailingIcon={<IconArrowUpRight size={13} />}
          >
            {busy ? "Mengirim…" : "Kirim tautan reset"}
          </Button>
        </form>
      )}

      <p className="mt-5 text-center text-[12px] text-muted">
        Ingat password?{" "}
        <Link to="/login" className="text-primary hover:underline">
          Masuk
        </Link>
      </p>
    </AuthCard>
  );
}

function messageFor(err: unknown): string {
  const resp = (err as { response?: { status?: number; data?: { message?: string } } })?.response;
  if (resp?.status === 503)
    return "Pengiriman email belum aktif. Hubungi admin untuk reset password.";
  if (resp?.status === 429) return "Terlalu banyak permintaan. Coba lagi beberapa menit lagi.";
  return resp?.data?.message ?? "Permintaan gagal. Coba lagi.";
}
