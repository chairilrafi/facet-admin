import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { RouterProvider } from "@tanstack/react-router";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@/styles/globals.css";
import { router } from "@/app/router";
import { AuthProvider, useAuth } from "@/lib/auth";
import { ThemeProvider } from "@/lib/theme";
import { CrystalMark } from "@/shared/CrystalMark";
import { ToastProvider } from "@/shared/Toast";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 30_000, retry: 1, refetchOnWindowFocus: false },
  },
});

function Splash() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-bg">
      <span className="text-primary">
        <CrystalMark size={36} />
      </span>
      <p className="meta-label">Memuat sesi…</p>
    </div>
  );
}

/**
 * Router hanya dirender setelah AuthProvider selesai `loading`, sehingga
 * `beforeLoad` dapat membaca sesi final dari snapshot tanpa race.
 */
function RouterGate() {
  const { loading } = useAuth();
  if (loading) return <Splash />;
  return <RouterProvider router={router} />;
}

const rootEl = document.getElementById("root");
if (!rootEl) throw new Error("Root element #root not found");

createRoot(rootEl).render(
  <StrictMode>
    <ThemeProvider>
      <QueryClientProvider client={queryClient}>
        <ToastProvider>
          <AuthProvider>
            <RouterGate />
          </AuthProvider>
        </ToastProvider>
      </QueryClientProvider>
    </ThemeProvider>
  </StrictMode>,
);
