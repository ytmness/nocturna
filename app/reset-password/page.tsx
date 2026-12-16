"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Lock } from "lucide-react";
import { toast } from "sonner";
import { SiteHeader } from "@/components/layout/SiteHeader";

function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token") || "";
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [tokenError, setTokenError] = useState<string | null>(
    token ? null : "Falta el token. Solicita un enlace nuevo desde iniciar sesión."
  );
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [confirmError, setConfirmError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError(null);
    setConfirmError(null);

    if (!token) {
      setTokenError("Falta el token. Solicita un enlace nuevo desde iniciar sesión.");
      return;
    }
    if (password.length < 8) {
      setPasswordError("La contraseña debe tener al menos 8 caracteres");
      return;
    }
    if (password !== confirm) {
      setConfirmError("Las contraseñas no coinciden");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Algo salió mal");
      toast.success(data.message || "Contraseña actualizada");
      router.push("/login");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Algo salió mal");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen nocturna-bg-main overflow-x-hidden">
      <SiteHeader eventsHref="/" />
      <div className="min-h-screen flex items-center justify-center px-4 sm:px-6 lg:px-8 nocturna-page-under-header">
        <div className="w-full max-w-md">
          <div className="nocturna-card p-6 sm:p-8 lg:p-10">
            <div className="text-center mb-8">
              <div className="w-16 h-16 border border-white/20 rounded-full flex items-center justify-center mx-auto mb-4">
                <Lock className="w-8 h-8 text-[#7BA3E8]" />
              </div>
              <p className="nocturna-eyebrow mb-2">Seguridad</p>
              <h1 className="nocturna-title-secondary text-3xl mb-2 uppercase">
                Nueva contraseña
              </h1>
              <p className="nocturna-text-body text-sm">
                Elige una contraseña segura para tu cuenta de Nocturna
              </p>
            </div>

            {tokenError && (
              <p
                id="token-error"
                role="alert"
                className="mb-6 text-sm text-red-400 text-center bg-red-500/10 border border-red-500/20 rounded-lg py-2 px-3"
              >
                {tokenError}{" "}
                <Link href="/login" className="nocturna-nav-link underline text-white">
                  Iniciar sesión
                </Link>
              </p>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label
                  htmlFor="reset-password"
                  className="block nocturna-title-secondary text-sm mb-2 uppercase"
                >
                  Contraseña
                </label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-white/60 pointer-events-none" />
                  <input
                    id="reset-password"
                    type="password"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (passwordError) setPasswordError(null);
                    }}
                    className="nocturna-input pl-10"
                    placeholder="Al menos 8 caracteres"
                    required
                    minLength={8}
                    autoComplete="new-password"
                    aria-invalid={passwordError ? true : undefined}
                    aria-describedby={
                      passwordError ? "reset-password-error" : undefined
                    }
                    disabled={!token}
                  />
                </div>
                {passwordError && (
                  <p
                    id="reset-password-error"
                    role="alert"
                    className="mt-2 text-sm text-red-400"
                  >
                    {passwordError}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="reset-confirm"
                  className="block nocturna-title-secondary text-sm mb-2 uppercase"
                >
                  Confirmar contraseña
                </label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-white/60 pointer-events-none" />
                  <input
                    id="reset-confirm"
                    type="password"
                    value={confirm}
                    onChange={(e) => {
                      setConfirm(e.target.value);
                      if (confirmError) setConfirmError(null);
                    }}
                    className="nocturna-input pl-10"
                    placeholder="Repite tu contraseña"
                    required
                    minLength={8}
                    autoComplete="new-password"
                    aria-invalid={confirmError ? true : undefined}
                    aria-describedby={
                      confirmError ? "reset-confirm-error" : undefined
                    }
                    disabled={!token}
                  />
                </div>
                {confirmError && (
                  <p
                    id="reset-confirm-error"
                    role="alert"
                    className="mt-2 text-sm text-red-400"
                  >
                    {confirmError}
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={loading || !token}
                className="w-full nocturna-btn text-base py-6 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <span className="flex items-center gap-2 justify-center">
                    <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                    Guardando…
                  </span>
                ) : (
                  "Guardar contraseña"
                )}
              </button>
            </form>

            <div className="mt-6 pt-6 border-t border-white/10">
              <p className="nocturna-text-body text-center text-sm">
                ¿Ya recuerdas tu contraseña?{" "}
                <Link
                  href="/login"
                  className="nocturna-nav-link text-white hover:underline font-medium"
                >
                  Iniciar sesión
                </Link>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen nocturna-bg-main flex items-center justify-center">
          <div className="w-8 h-8 border-2 border-white/30 border-t-white rounded-full animate-spin" />
        </div>
      }
    >
      <ResetPasswordForm />
    </Suspense>
  );
}
