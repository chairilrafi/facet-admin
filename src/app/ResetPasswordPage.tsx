import { Link, useNavigate, useSearch } from "@tanstack/react-router";
import * as React from "react";
import { AuthCard } from "@/layout/AuthLayout";
import { publicApi } from "@/lib/api";
import { Button } from "@/shared/Button";
import { Field, Input } from "@/shared/Input";
import { IconArrowUpRight, IconEye, IconEyeOff } from "@/shared/icons";

export default function ResetPasswordPage() {
  const navigate = useNavigate();
  const search = useSearch({ strict: false }) as { token?: string };
  const [password, setPassword] = React.useState("");
  const [confirm, setConfirm] = React.useState("");
  const [showPassword, setShowPassword] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [done, setDone] = React.useState(false);

  const token = search.token ?? "";

  React.useEffect(() => {
    if (done) {
      const t = window.setTimeout(() => void navigate({ to: "/login", replace: true }), 2500);
      return () => window.clearTimeout(t);
    }
  }, [done, navigate]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (password.length < 8) {
      setError("Password minimal 8 karakter.");
      return;
    }
    if (password !== confirm) {
      setError("Konfirmasi password tidak sama.");
      return;
    }
    setBusy(true);
    try {
      await publicApi.post("/api/public/v1/auth/reset-password", { token, password });
      setDone(true);
    } catch (err) {
      setError(messageFor(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthCard>
      <h1 className="font-display text-[22px] font-semibold leading-tight tracking-[-0.03em] text-fg">
        Password baru
      </h1>

      {!token ? (
        <div
          role="alert"
          className="mt-6 flex flex-col gap-2 rounded-[var(--control-radius)] px-3 py-2.5 text-[12px] leading-relaxed"
          style={{ background: "var(--status-danger-bg)", color: "var(--status-danger-fg)" }}
        >
          <span>
            Tautan reset tidak lengkap (token tidak ada). Buka ulang tautan dari email Anda.
          </span>
          <Link to="/forgot-password" className="font-medium underline underline-offset-2">
            Minta tautan baru
          </Link>
        </div>
      ) : done ? (
        <div
          role="status"
          className="mt-6 rounded-[var(--control-radius)] px-3 py-2.5 text-[12px] leading-relaxed"
          style={{ background: "var(--status-ok-bg)", color: "var(--status-ok-fg)" }}
        >
          Password berhasil diubah. Anda akan diarahkan ke halaman masuk…
        </div>
      ) : (
        <>
          <p className="mt-2 text-[12px] leading-relaxed text-muted">
            Buat password baru untuk akun Anda (minimal 8 karakter).
          </p>
          <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-4">
            <Field label="Password baru" required hint="Minimal 8 karakter.">
              <div className="relative">
                <Input
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Sembunyikan password" : "Tampilkan password"}
                  aria-pressed={showPassword}
                  className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-muted transition-[color,background-color,transform] ease-soft hover:text-fg active:scale-[0.94]"
                >
                  {showPassword ? <IconEyeOff size={14} /> : <IconEye size={14} />}
                </button>
              </div>
            </Field>
            <Field label="Ulangi password" required>
              <Input
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                placeholder="••••••••"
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
              disabled={busy || password.length === 0 || confirm.length === 0}
              trailingIcon={<IconArrowUpRight size={13} />}
            >
              {busy ? "Menyimpan…" : "Simpan password"}
            </Button>
          </form>
        </>
      )}

      <p className="mt-5 text-center text-[12px] text-muted">
        <Link to="/login" className="text-primary hover:underline">
          Kembali ke halaman masuk
        </Link>
      </p>
    </AuthCard>
  );
}

function messageFor(err: unknown): string {
  const resp = (err as { response?: { status?: number; data?: { message?: string } } })?.response;
  if (resp?.status === 400)
    return "Tautan reset tidak valid atau sudah kedaluwarsa. Minta tautan baru.";
  return resp?.data?.message ?? "Reset password gagal. Coba lagi.";
}
