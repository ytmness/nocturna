"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Lock, Shield, KeyRound, CheckCircle } from "lucide-react";
import { toast } from "sonner";
import { AuthShell } from "@/components/auth/AuthShell";
import { AuthBackground } from "@/components/auth/AuthBackground";

const RESET_BENEFITS = [
  {
    icon: Shield,
    title: "Cuenta protegida",
    body: "Elige una contraseña fuerte que solo tú conozcas",
  },
  {
    icon: KeyRound,
    title: "Enlace de un solo uso",
    body: "Si expiró, solicita uno nuevo desde iniciar sesión",
  },
  {
    icon: CheckCircle,
    title: "Listo en un momento",
    body: "Al guardar, vuelves a entrar con tu nueva clave",
  },
];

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
      setTokenError(
        "Falta el token. Solicita un enlace nuevo desde iniciar sesión."
      );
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
    <AuthShell
      headline="Nueva contraseña"
      subtitle="Elige una contraseña segura para tu cuenta de Nocturna."
      benefits={RESET_BENEFITS}
      cardTitle="Restablecer acceso"
      cardSubtitle="Escribe y confirma tu nueva contraseña"
    >
      {tokenError && (
        <p
          id="token-error"
          role="alert"
          className="mb-5 rounded-xl border border-red-500/25 bg-red-500/10 px-3 py-2.5 text-center text-sm text-red-300"
        >
          {tokenError}{" "}
          <Link href="/login" className="underline text-[#F3EDE0]">
            Iniciar sesión
          </Link>
        </p>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label
            htmlFor="reset-password"
            className="mb-1.5 block text-xs uppercase tracking-[0.16em] text-[#F3EDE0]/70"
          >
            Contraseña
          </label>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#C9A96E]/80" />
            <input
              id="reset-password"
              type="password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (passwordError) setPasswordError(null);
              }}
              className="nocturna-input border-[#C9A96E]/25 pl-10 focus-visible:!border-[#C9A96E]/70 focus-visible:!shadow-[0_0_0_2px_rgba(201,169,110,0.25)]"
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
            className="mb-1.5 block text-xs uppercase tracking-[0.16em] text-[#F3EDE0]/70"
          >
            Confirmar contraseña
          </label>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#C9A96E]/80" />
            <input
              id="reset-confirm"
              type="password"
              value={confirm}
              onChange={(e) => {
                setConfirm(e.target.value);
                if (confirmError) setConfirmError(null);
              }}
              className="nocturna-input border-[#C9A96E]/25 pl-10 focus-visible:!border-[#C9A96E]/70 focus-visible:!shadow-[0_0_0_2px_rgba(201,169,110,0.25)]"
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
          className="nocturna-btn mt-2 w-full rounded-xl py-3.5 text-sm disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? (
            <span className="flex items-center justify-center gap-2">
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
              Guardando…
            </span>
          ) : (
            "Guardar contraseña"
          )}
        </button>
      </form>

      <div className="mt-6 border-t border-[#C9A96E]/20 pt-5">
        <p className="text-center text-sm text-[#F3EDE0]/65">
          ¿Ya recuerdas tu contraseña?{" "}
          <Link
            href="/login"
            className="font-medium text-[#E0C58A] hover:text-[#F3EDE0] underline-offset-2 hover:underline"
          >
            Iniciar sesión
          </Link>
        </p>
      </div>
    </AuthShell>
  );
}

function AuthFallback() {
  return (
    <div className="relative min-h-screen overflow-hidden">
      <AuthBackground />
      <div className="relative z-10 flex min-h-screen items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-[#C9A96E]/40 border-t-[#E0C58A]" />
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<AuthFallback />}>
      <ResetPasswordForm />
    </Suspense>
  );
}
