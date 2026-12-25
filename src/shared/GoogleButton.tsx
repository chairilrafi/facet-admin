import { clsx } from "clsx";
import * as React from "react";
import { IconGoogle } from "@/shared/icons";

const CLIENT_ID = (import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined) ?? "";

interface GsiIdConfig {
  client_id: string;
  callback: (res: { credential?: string }) => void;
}

interface GsiAccounts {
  id: {
    initialize: (config: GsiIdConfig) => void;
    renderButton: (el: HTMLElement, options: Record<string, unknown>) => void;
    prompt?: () => void;
  };
}

declare global {
  interface Window {
    google?: { accounts: GsiAccounts };
  }
}

let gsiLoader: Promise<void> | null = null;

function loadGsi(): Promise<void> {
  if (gsiLoader) return gsiLoader;
  gsiLoader = new Promise<void>((resolve, reject) => {
    if (window.google?.accounts?.id) return resolve();
    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Gagal memuat Google Identity Services"));
    document.head.appendChild(script);
  });
  return gsiLoader;
}

export function GoogleButton({
  onCredential,
  onError,
  className,
}: {
  onCredential: (credential: string) => void | Promise<void>;
  onError?: (message: string) => void;
  className?: string;
}) {
  const holder = React.useRef<HTMLDivElement>(null);
  const [ready, setReady] = React.useState(false);

  React.useEffect(() => {
    if (!CLIENT_ID || !holder.current) return;
    let cancelled = false;
    loadGsi()
      .then(() => {
        if (cancelled || !holder.current || !window.google) return;
        window.google.accounts.id.initialize({
          client_id: CLIENT_ID,
          callback: (res) => {
            if (res.credential) void onCredential(res.credential);
            else onError?.("Google tidak mengirim kredensial.");
          },
        });
        window.google.accounts.id.renderButton(holder.current, {
          type: "standard",
          theme: "outline",
          size: "large",
          text: "signin_with",
          shape: "pill",
          logo_alignment: "center",
          width: 360,
        });
        setReady(true);
      })
      .catch((err: unknown) =>
        onError?.(err instanceof Error ? err.message : "Google gagal dimuat."),
      );
    return () => {
      cancelled = true;
    };
  }, [onCredential, onError]);

  /* Tanpa VITE_GOOGLE_CLIENT_ID tidak ada Google Sign-In yang bisa dipakai.
     Dulu di sini dipasang tombol yang membuat KREDENSIAL PALSU lewat
     createMockGoogleCredential(), dan import-nya statis sehingga ikut ke produksi.
     Sekarang tombolnya tidak dirender sama sekali. */
  if (!CLIENT_ID) return null;

  return (
    <div className={className}>
      <div ref={holder} className={clsx("flex justify-center", !ready && "invisible h-10")} />
      {!ready ? (
        <div className="flex h-10 items-center justify-center gap-3 rounded-[var(--pill-radius)] border border-hairline bg-control text-[13px] font-medium text-muted">
          <IconGoogle size={16} />
          Memuat Google…
        </div>
      ) : null}
    </div>
  );
}
