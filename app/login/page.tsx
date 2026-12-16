"use client";

import { useState, Suspense, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Calendar, Shield, Mail, Lock, Ticket, Eye, EyeOff } from "lucide-react";
import { toast } from "sonner";
import { AuthShell } from "@/components/auth/AuthShell";
import { AuthBackground } from "@/components/auth/AuthBackground";
import { SocialLoginButtons } from "@/components/auth/SocialLoginButtons";
import { resolveAuthRedirectPath } from "@/lib/auth/redirect-path";
import { isNativePlatform } from "@/lib/native/platform";
import { useNativeAuthSurface } from "@/lib/native/use-auth-surface";

const LOGIN_BENEFITS = [
  {
    icon: Ticket,
    title: "Tus boletos",
    body: "Consulta y descarga tus entradas cuando quieras",
  },
  {
    icon: Calendar,
    title: "Eventos exclusivos",
    body: "Descubre y compra boletos para las mejores noches",
  },
  {
    icon: Shield,
    title: "Seguridad integrada",
    body: "Tus datos protegidos con altos estándares de seguridad",
  },
];

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const emailParam = searchParams.get("email") || "";
  const redirectParam = searchParams.get("redirect");
  const errorParam = searchParams.get("error");
  const resetParam = searchParams.get("reset");
  const fromApp = useNativeAuthSurface(searchParams);
  const authSurface = fromApp ? "app" : "web";

  const [email, setEmail] = useState(emailParam);
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const [emailError, setEmailError] = useState<string | null>(null);

  useEffect(() => {
    if (!errorParam) return;
    if (errorParam === "auth_failed") {
      toast.error("No se pudo iniciar sesión. Inténtalo de nuevo.");
    } else if (errorParam === "account_inactive") {
      toast.error("Tu cuenta está desactivada. Contacta a soporte.");
    } else if (
      errorParam === "OAuthSignin" ||
      errorParam === "OAuthCallback" ||
      errorParam === "OAuthCreateAccount" ||
      errorParam === "Callback" ||
      errorParam === "InvalidCheck"
    ) {
      toast.error("No se pudo iniciar sesión. Inténtalo de nuevo.");
    } else if (errorParam === "Configuration") {
      toast.error(
        "El inicio de sesión no está disponible por ahora. Usa correo y contraseña o contacta a soporte."
      );
    } else if (errorParam === "AccessDenied") {
      toast.error("Acceso denegado. Prueba con otra cuenta.");
    }
  }, [errorParam]);

  useEffect(() => {
    if (resetParam === "sent") {
      toast.success("Te enviamos un enlace para restablecer tu contraseña.");
    }
  }, [resetParam]);

  useEffect(() => {
    let cancelled = false;
    async function redirectIfLoggedIn() {
      try {
        const res = await fetch("/api/auth/session", {
          credentials: "include",
          cache: "no-store",
        });
        const data = await res.json();
        if (cancelled || !data?.user) return;
        const path = resolveAuthRedirectPath(
          data.user.role || "CLIENTE",
          redirectParam,
          data.user.staffRoles,
          fromApp || isNativePlatform() ? "app" : "web"
        );
        window.location.replace(path);
      } catch {
        // ignore
      }
    }
    void redirectIfLoggedIn();
    return () => {
      cancelled = true;
    };
  }, [redirectParam, authSurface, fromApp]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setEmailError(null);
    setIsLoading(true);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ email, password, surface: authSurface }),
      });

      const data = await response.json();

      if (!response.ok) {
        if (data.code === "USER_NOT_FOUND") {
          toast.error(data.error);
          const loginQs = new URLSearchParams({ email });
          if (fromApp) loginQs.set("app", "1");
          if (redirectParam) loginQs.set("redirect", redirectParam);
          router.push(`/register?${loginQs.toString()}`);
          return;
        }
        if (data.code === "EMAIL_NOT_VERIFIED") {
          toast.error(data.error || "Verifica tu correo para continuar");
          const verifyQs = new URLSearchParams({
            email: email.trim().toLowerCase(),
          });
          if (fromApp) verifyQs.set("app", "1");
          if (redirectParam) verifyQs.set("redirect", redirectParam);
          window.location.href = `/verificar-email?${verifyQs.toString()}`;
          return;
        }
        throw new Error(data.error || "No se pudo iniciar sesión");
      }

      toast.success("¡Bienvenido de nuevo!");
      const redirectPath =
        redirectParam != null
          ? resolveAuthRedirectPath(
              data.user?.role || "CLIENTE",
              redirectParam,
              undefined,
              authSurface
            )
          : (data.redirectPath ??
            resolveAuthRedirectPath(
              data.user?.role || "CLIENTE",
              null,
              undefined,
              authSurface
            ));
      window.location.href = redirectPath;
    } catch (error: unknown) {
      toast.error(
        error instanceof Error ? error.message : "No se pudo iniciar sesión"
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    if (!email.trim()) {
      setEmailError("Escribe tu correo para restablecer tu contraseña");
      return;
    }
    setEmailError(null);
    setIsResetting(true);
    try {
      const response = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim() }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(
          data.error || "No se pudo enviar el enlace de restablecimiento"
        );
      }
      toast.success("Revisa tu correo para restablecer tu contraseña");
      router.replace("/login?reset=sent");
    } catch (error: unknown) {
      toast.error(
        error instanceof Error
          ? error.message
          : "No se pudo enviar el enlace de restablecimiento"
      );
    } finally {
      setIsResetting(false);
    }
  };

  const registerHref = `/register${
    redirectParam
      ? `?redirect=${encodeURIComponent(redirectParam)}${
          fromApp ? "&app=1" : ""
        }`
      : fromApp
        ? "?app=1"
        : ""
  }`;

  return (
    <AuthShell
      headline="Tu noche empieza aquí"
      subtitle="Inicia sesión para ver tus boletos y explorar eventos."
      benefits={LOGIN_BENEFITS}
      cardTitle="Iniciar sesión"
      cardSubtitle="Entra con tu correo o con una red social"
    >
      {emailParam ? (
        <p className="mb-5 rounded-xl border border-[#C9A96E]/30 bg-[#C9A96E]/10 px-3 py-2.5 text-center text-sm text-[#E0C58A]">
          Inicia sesión con el correo de tu compra para ver tus boletos
        </p>
      ) : null}

      <SocialLoginButtons
        redirectTo={redirectParam}
        fromApp={fromApp}
        dividerLabel="o continúa con correo"
      />

      <form onSubmit={handleLogin} className="mt-5 space-y-4">
        <div>
          <label
            htmlFor="email"
            className="mb-1.5 block text-xs uppercase tracking-[0.16em] text-[#F3EDE0]/70"
          >
            Correo electrónico
          </label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#C9A96E]/80" />
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (emailError) setEmailError(null);
              }}
              required
              autoComplete="email"
              spellCheck={false}
              aria-invalid={emailError ? true : undefined}
              aria-describedby={emailError ? "email-error" : undefined}
              className="nocturna-input border-[#C9A96E]/25 pl-10 focus-visible:!border-[#C9A96E]/70 focus-visible:!shadow-[0_0_0_2px_rgba(201,169,110,0.25)]"
              placeholder="tu@correo.com"
            />
          </div>
          {emailError && (
            <p id="email-error" role="alert" className="mt-2 text-sm text-red-400">
              {emailError}
            </p>
          )}
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between gap-3">
            <label
              htmlFor="password"
              className="block text-xs uppercase tracking-[0.16em] text-[#F3EDE0]/70"
            >
              Contraseña
            </label>
            <button
              type="button"
              onClick={handleForgotPassword}
              disabled={isResetting}
              className="text-xs text-[#E0C58A]/90 hover:text-[#F3EDE0] disabled:opacity-50"
            >
              {isResetting ? "Enviando…" : "¿Olvidaste tu contraseña?"}
            </button>
          </div>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#C9A96E]/80" />
            <input
              id="password"
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={8}
              autoComplete="current-password"
              className="nocturna-input border-[#C9A96E]/25 pl-10 pr-12 focus-visible:!border-[#C9A96E]/70 focus-visible:!shadow-[0_0_0_2px_rgba(201,169,110,0.25)]"
              placeholder="Mínimo 8 caracteres"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[#F3EDE0]/55 hover:text-[#F3EDE0]"
              aria-label={
                showPassword ? "Ocultar contraseña" : "Mostrar contraseña"
              }
            >
              {showPassword ? (
                <EyeOff className="h-5 w-5" />
              ) : (
                <Eye className="h-5 w-5" />
              )}
            </button>
          </div>
        </div>

        <button
          type="submit"
          disabled={isLoading}
          className="nocturna-btn mt-2 w-full rounded-xl py-3.5 text-sm disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isLoading ? (
            <span className="flex items-center justify-center gap-2">
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
              Iniciando sesión…
            </span>
          ) : (
            "Iniciar sesión"
          )}
        </button>
      </form>

      <div className="mt-6 border-t border-[#C9A96E]/20 pt-5">
        <p className="text-center text-sm text-[#F3EDE0]/65">
          ¿Nuevo en Nocturna?{" "}
          <Link
            href={registerHref}
            className="font-medium text-[#E0C58A] hover:text-[#F3EDE0] underline-offset-2 hover:underline"
          >
            Crea una cuenta gratis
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

export default function LoginPage() {
  return (
    <Suspense fallback={<AuthFallback />}>
      <LoginContent />
    </Suspense>
  );
}
