"use client";

import { useState, Suspense, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { Calendar, Shield, Mail, Lock, Ticket, Eye, EyeOff } from "lucide-react";
import { toast } from "sonner";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SocialLoginButtons } from "@/components/auth/SocialLoginButtons";
import { resolveAuthRedirectPath } from "@/lib/auth/redirect-path";
import { isNativePlatform } from "@/lib/native/platform";
import { useNativeAuthSurface } from "@/lib/native/use-auth-surface";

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
  }, [redirectParam, authSurface]);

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
      toast.error(error instanceof Error ? error.message : "No se pudo iniciar sesión");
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
        throw new Error(data.error || "No se pudo enviar el enlace de restablecimiento");
      }
      toast.success("Revisa tu correo para restablecer tu contraseña");
      router.replace("/login?reset=sent");
    } catch (error: unknown) {
      toast.error(
        error instanceof Error ? error.message : "No se pudo enviar el enlace de restablecimiento"
      );
    } finally {
      setIsResetting(false);
    }
  };

  return (
    <div className="min-h-screen nocturna-bg-main overflow-x-hidden">
      <SiteHeader eventsHref="/" />

      <div className="min-h-screen flex items-center justify-center px-4 sm:px-6 lg:px-8 nocturna-page-under-header">
        <div className="w-full max-w-5xl">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12">
            <div className="hidden lg:flex flex-col justify-center space-y-8">
              <div>
                <p className="nocturna-eyebrow mb-3">Cuenta</p>
                <h1 className="nocturna-display text-4xl md:text-5xl mb-4">
                  Bienvenido a
                </h1>
                <div className="mb-6">
                  <Image
                    src="/assets/nocturna-logo.png"
                    alt="NOCTURNA"
                    width={984}
                    height={177}
                    className="w-48 md:w-56 h-auto object-contain"
                    priority
                  />
                </div>
                <p className="nocturna-lede mb-8">
                  Inicia sesión para ver tus boletos, explorar eventos y
                  acceder a experiencias exclusivas.
                </p>
              </div>

              <div className="space-y-6">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 border border-white/20 rounded-full flex items-center justify-center flex-shrink-0">
                    <Ticket className="w-6 h-6 text-[#7BA3E8]" />
                  </div>
                  <div>
                    <h3 className="nocturna-title-secondary text-lg mb-2 uppercase">
                      Tus boletos
                    </h3>
                    <p className="nocturna-text-body text-sm">
                      Consulta todos tus boletos y descárgalos cuando quieras
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 border border-white/20 rounded-full flex items-center justify-center flex-shrink-0">
                    <Calendar className="w-6 h-6 text-[#7BA3E8]" />
                  </div>
                  <div>
                    <h3 className="nocturna-title-secondary text-lg mb-2 uppercase">
                      Eventos exclusivos
                    </h3>
                    <p className="nocturna-text-body text-sm">
                      Descubre y compra boletos para las mejores experiencias en vivo
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 border border-white/20 rounded-full flex items-center justify-center flex-shrink-0">
                    <Shield className="w-6 h-6 text-[#7BA3E8]" />
                  </div>
                  <div>
                    <h3 className="nocturna-title-secondary text-lg mb-2 uppercase">
                      Seguridad integrada
                    </h3>
                    <p className="nocturna-text-body text-sm">
                      Tus datos están protegidos con altos estándares de seguridad
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-center">
              <div className="w-full max-w-md">
                <div className="nocturna-card p-6 sm:p-8 lg:p-10">
                  <div className="lg:hidden text-center mb-8">
                    <h1 className="nocturna-title-secondary text-3xl mb-2 uppercase">
                      Iniciar sesión
                    </h1>
                    <p className="nocturna-text-body text-sm">
                      Elige cómo quieres entrar a tu cuenta
                    </p>
                  </div>

                  <div className="hidden lg:block text-center mb-8">
                    <div className="w-16 h-16 border border-white/20 rounded-full flex items-center justify-center mx-auto mb-4">
                      <Lock className="w-8 h-8 text-[#7BA3E8]" />
                    </div>
                    <h1 className="nocturna-title-secondary text-3xl mb-2 uppercase">
                      Iniciar sesión
                    </h1>
                    <p className="nocturna-text-body">
                      Elige cómo quieres entrar a tu cuenta
                    </p>
                  </div>

                  {emailParam && (
                    <p className="text-[#7BA3E8] text-sm text-center bg-[#5B8DEF]/10 border border-[#5B8DEF]/25 rounded-lg py-2 px-3 mb-6">
                      Inicia sesión con el correo de tu compra para ver tus boletos
                    </p>
                  )}

                  <SocialLoginButtons
                    redirectTo={redirectParam}
                    fromApp={fromApp}
                  />

                  <div className="relative my-6">
                    <div className="absolute inset-0 flex items-center">
                      <div className="w-full border-t border-white/10" />
                    </div>
                    <div className="relative flex justify-center text-sm">
                      <span className="px-3 nocturna-text-body bg-transparent text-white/60">
                        o continúa con correo
                      </span>
                    </div>
                  </div>

                  <form onSubmit={handleLogin} className="space-y-5">
                    <div>
                      <label
                        htmlFor="email"
                        className="block nocturna-title-secondary text-sm mb-2 uppercase"
                      >
                        Correo electrónico
                      </label>
                      <div className="relative">
                        <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-white/60 pointer-events-none" />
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
                          className="nocturna-input pl-10"
                          placeholder="tu@correo.com"
                        />
                      </div>
                      {emailError && (
                        <p
                          id="email-error"
                          role="alert"
                          className="mt-2 text-sm text-red-400"
                        >
                          {emailError}
                        </p>
                      )}
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <label
                          htmlFor="password"
                          className="block nocturna-title-secondary text-sm uppercase"
                        >
                          Contraseña
                        </label>
                        <button
                          type="button"
                          onClick={handleForgotPassword}
                          disabled={isResetting}
                          className="nocturna-nav-link text-xs text-white/60 hover:text-white disabled:opacity-50"
                        >
                          {isResetting ? "Enviando…" : "¿Olvidaste tu contraseña?"}
                        </button>
                      </div>
                      <div className="relative">
                        <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-white/60 pointer-events-none" />
                        <input
                          id="password"
                          type={showPassword ? "text" : "password"}
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          required
                          minLength={8}
                          autoComplete="current-password"
                          className="nocturna-input pl-10 pr-12"
                          placeholder="Mínimo 8 caracteres"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="nocturna-nav-link absolute right-3 top-1/2 -translate-y-1/2 text-white/60 hover:text-white"
                          aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
                        >
                          {showPassword ? (
                            <EyeOff className="w-5 h-5" />
                          ) : (
                            <Eye className="w-5 h-5" />
                          )}
                        </button>
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={isLoading}
                      className="w-full nocturna-btn text-base py-6 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {isLoading ? (
                        <span className="flex items-center gap-2 justify-center">
                          <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                          Iniciando sesión…
                        </span>
                      ) : (
                        "Iniciar sesión"
                      )}
                    </button>
                  </form>

                  <div className="mt-6 pt-6 border-t border-white/10">
                    <p className="nocturna-text-body text-center text-sm">
                      ¿Nuevo en Nocturna?{" "}
                      <Link
                        href={`/register${
                          redirectParam
                            ? `?redirect=${encodeURIComponent(redirectParam)}${
                                fromApp ? "&app=1" : ""
                              }`
                            : fromApp
                              ? "?app=1"
                              : ""
                        }`}
                        className="nocturna-nav-link text-white hover:underline transition-colors font-medium"
                      >
                        Crea una cuenta gratis
                      </Link>
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen nocturna-bg-main flex items-center justify-center">
          <div className="w-8 h-8 border-2 border-white/30 border-t-white rounded-full animate-spin" />
        </div>
      }
    >
      <LoginContent />
    </Suspense>
  );
}
