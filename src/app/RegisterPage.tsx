import { Link, useNavigate, useSearch } from "@tanstack/react-router";
import * as React from "react";
import { AuthCard } from "@/layout/AuthLayout";
import { homeForRole, useAuth } from "@/lib/auth";
import { Button } from "@/shared/Button";
import { GoogleButton } from "@/shared/GoogleButton";
import { Field, Input, Select } from "@/shared/Input";
import { IconArrowUpRight, IconEye, IconEyeOff } from "@/shared/icons";

const VERTICALS = [
  { value: "padel", label: "Padel" },
  { value: "clinic", label: "Klinik / dokter" },
  { value: "pilates", label: "Pilates / studio" },
  { value: "other", label: "Lainnya" },
];

export default function RegisterPage() {
  const { register, user } = useAuth();
  const navigate = useNavigate();
  const search = useSearch({ strict: false }) as { vertical?: string; email?: string };

  const [businessName, setBusinessName] = React.useState("");
  const [vertical, setVertical] = React.useState(
    VERTICALS.some((v) => v.value === search.vertical) ? String(search.vertical) : "padel",
  );
  const [email, setEmail] = React.useState(search.email ?? "");
  const [phone, setPhone] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [showPassword, setShowPassword] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);

  // Hanya pendaftaran BARU yang diarahkan ke wizard; owner yang sudah login
  // dan membuka /register tetap ke halaman biasanya.
  const justRegistered = React.useRef(false);
  React.useEffect(() => {
    if (!user) return;
    if (justRegistered.current && user.role === "owner") {
      void navigate({ to: "/onboarding", replace: true });
      return;
    }
    void navigate({ to: homeForRole(user.role), replace: true });
  }, [user, navigate]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      justRegistered.current = true;
      await register({
        business_name: businessName,
        vertical,
        email,
        phone,
        password,
      });
    } catch (err) {
      setError(messageFor(err));
    } finally {
      setBusy(false);
    }
  }

  const handleGoogle = React.useCallback(
    async (credential: string) => {
      if (!businessName.trim()) {
        setError("Isi nama usaha dulu sebelum mendaftar dengan Google.");
        return;
      }
      setBusy(true);
      setError(null);
      try {
        justRegistered.current = true;
        await register({
          business_name: businessName,
          vertical,
          email,
          phone,
          google_credential: credential,
        });
      } catch (err) {
        setError(messageFor(err));
      } finally {
        setBusy(false);
      }
    },
    [register, businessName, vertical, email, phone],
  );

  const handleGoogleError = React.useCallback((message: string) => setError(message), []);

  return (
    <AuthCard>
      <h1 className="font-display text-[22px] font-semibold leading-tight tracking-[-0.03em] text-fg">
        Mulai trial 14 hari
      </h1>
      <p className="mt-2 text-[12px] leading-relaxed text-muted">
        Buat akun owner dan situs booking Anda. Tanpa kartu kredit.
      </p>

      <div className="mt-6 flex flex-col gap-4">
        <Field label="Nama usaha" required>
          <Input
            value={businessName}
            onChange={(e) => setBusinessName(e.target.value)}
            placeholder="Padel Kuningan"
          />
        </Field>

        <Field label="Vertikal" required>
          <Select className="w-full" options={VERTICALS} value={vertical} onChange={setVertical} />
        </Field>

        <Field label="Email" required>
          <Input
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="nama@venue.id"
          />
        </Field>

        <Field label="Nomor WhatsApp" hint="Opsional, untuk kabar trial.">
          <Input
            inputMode="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="0812xxxxxxx"
          />
        </Field>

        <Field label="Password" required hint="Minimal 8 karakter.">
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
      </div>

      {error ? (
        <div
          role="alert"
          className="mt-4 flex items-start gap-2.5 rounded-[var(--control-radius)] px-3 py-2.5 text-[12px] leading-relaxed"
          style={{
            background: "var(--status-danger-bg)",
            color: "var(--status-danger-fg)",
          }}
        >
          <span
            className="mt-[6px] h-[5px] w-[5px] shrink-0 rotate-45"
            style={{ background: "currentColor" }}
            aria-hidden="true"
          />
          {error}
        </div>
      ) : null}

      <Button
        type="button"
        size="lg"
        block
        className="mt-5"
        disabled={busy || !businessName || !email || password.length < 8}
        onClick={handleSubmit}
        trailingIcon={<IconArrowUpRight size={13} />}
      >
        {busy ? "Memproses…" : "Daftar"}
      </Button>

      <div className="my-5 flex items-center gap-3" aria-hidden="true">
        <span className="h-px flex-1 bg-hairline" />
        <span className="meta-label">atau</span>
        <span className="h-px flex-1 bg-hairline" />
      </div>

      <GoogleButton onCredential={handleGoogle} onError={handleGoogleError} />

      <p className="mt-5 text-center text-[12px] text-muted">
        Sudah punya akun?{" "}
        <Link to="/login" className="text-primary hover:underline">
          Masuk
        </Link>
      </p>
    </AuthCard>
  );
}

/** Terjemahkan error axios/backend menjadi pesan yang ramah. */
function messageFor(err: unknown): string {
  const resp = (err as { response?: { status?: number; data?: { message?: string } } })?.response;
  const msg = resp?.data?.message;
  if (msg) {
    if (resp?.status === 409) return "Email sudah terdaftar. Coba masuk.";
    if (resp?.status === 503) return "Pendaftaran Google belum aktif. Pakai password.";
    return msg;
  }
  return "Pendaftaran gagal. Coba lagi.";
}
