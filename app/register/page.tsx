"use client";

import { useState, Suspense, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { toast } from "sonner";
import { Mail, User, Phone, Ticket, Shield, CheckCircle, Lock, Eye, EyeOff } from "lucide-react";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SocialLoginButtons } from "@/components/auth/SocialLoginButtons";
import { resolveAuthRedirectPath } from "@/lib/auth/redirect-path";
import { useNativeAuthSurface } from "@/lib/native/use-auth-surface";

function RegisterContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const emailParam = searchParams.get("email") || "";
  const redirectParam = searchParams.get("redirect");
  const fromApp = useNativeAuthSurface(searchParams);
  const authSurface = fromApp ? "app" : "web";

  const [formData, setFormData] = useState({
    name: "",
    email: emailParam,
    phone: "",
    password: "",
    confirmPassword: "",
  });
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [confirmError, setConfirmError] = useState<string | null>(null);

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
          authSurface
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (formData.password !== formData.confirmPassword) {
      setConfirmError("Las contraseñas no coinciden");
      return;
    }
    setConfirmError(null);

    setIsLoading(true);

    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          name: formData.name,
          email: formData.email,
          phone: formData.phone || undefined,
          password: formData.password,
          confirmPassword: formData.confirmPassword,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        if (data.code === "EMAIL_EXISTS") {
          toast.error(data.error);
          const loginQs = new URLSearchParams({ email: formData.email });
          if (fromApp) loginQs.set("app", "1");
          if (redirectParam) loginQs.set("redirect", redirectParam);
          router.push(`/login?${loginQs.toString()}`);
          return;
        }
        if (data.requiresVerification || data.code === "OTP_SEND_FAILED") {
          toast.error(
            data.error ||
              "No pudimos enviar el código. Puedes reenviarlo en la siguiente pantalla."
          );
          const verifyQs = new URLSearchParams({
            email: formData.email.trim().toLowerCase(),
          });
          if (fromApp) verifyQs.set("app", "1");
          if (redirectParam) verifyQs.set("redirect", redirectParam);
          window.location.href = `/verificar-email?${verifyQs.toString()}`;
          return;
        }
        throw new Error(data.error || "No se pudo crear la cuenta");
      }

      if (data.requiresVerification) {
        toast.success("Cuenta creada. Revisa tu correo e ingresa el código.");
        const verifyQs = new URLSearchParams({
          email: formData.email.trim().toLowerCase(),
        });
        if (fromApp) verifyQs.set("app", "1");
        if (redirectParam) verifyQs.set("redirect", redirectParam);
        window.location.href = `/verificar-email?${verifyQs.toString()}`;
        return;
      }

      toast.success("¡Cuenta creada! Bienvenido a Nocturna");
      const redirectPath = resolveAuthRedirectPath(
        data.user?.role || "CLIENTE",
        redirectParam,
        undefined,
        authSurface
      );
      window.location.href = redirectPath;
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : "No se pudo crear la cuenta");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen nocturna-bg-main overflow-x-hidden">
      <SiteHeader eventsHref="/" />

      <div className="min-h-screen flex items-center justify-center px-4 sm:px-6 lg:px-8 nocturna-page-under-header pb-12">
        <div className="w-full max-w-5xl">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12">
            <div className="hidden lg:flex flex-col justify-center space-y-8">
              <div>
                <p className="nocturna-eyebrow mb-3">Únete</p>
                <h1 className="nocturna-display text-4xl md:text-5xl mb-4">
                  Únete a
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
                  Crea tu cuenta para comprar boletos, guardar tus entradas y
                  no te pierdas los mejores eventos en vivo.
                </p>
              </div>

              <div className="space-y-6">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 border border-white/20 rounded-full flex items-center justify-center flex-shrink-0">
                    <CheckCircle className="w-6 h-6 text-[#7BA3E8]" />
                  </div>
                  <div>
                    <h3 className="nocturna-title-secondary text-lg mb-2 uppercase">
                      Registro rápido
                    </h3>
                    <p className="nocturna-text-body text-sm">
                      Con Google, Apple, o correo y contraseña
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 border border-white/20 rounded-full flex items-center justify-center flex-shrink-0">
                    <Ticket className="w-6 h-6 text-[#7BA3E8]" />
                  </div>
                  <div>
                    <h3 className="nocturna-title-secondary text-lg mb-2 uppercase">
                      Tus boletos
                    </h3>
                    <p className="nocturna-text-body text-sm">
                      Abre Mis boletos con el mismo correo que usaste al comprar
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 border border-white/20 rounded-full flex items-center justify-center flex-shrink-0">
                    <Shield className="w-6 h-6 text-[#7BA3E8]" />
                  </div>
                  <div>
                    <h3 className="nocturna-title-secondary text-lg mb-2 uppercase">
                      Cuenta segura
                    </h3>
                    <p className="nocturna-text-body text-sm">
                      Tus datos protegidos con altos estándares de seguridad
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-center">
              <div className="w-full max-w-md">
                <div className="nocturna-card p-6 sm:p-8 lg:p-10">
                  <div className="text-center mb-8">
                    <div className="w-16 h-16 border border-white/20 rounded-full flex items-center justify-center mx-auto mb-4">
                      <User className="w-8 h-8 text-[#7BA3E8]" />
                    </div>
                    <h1 className="nocturna-title-secondary text-3xl mb-2 uppercase">
                      Crear cuenta
                    </h1>
                    <p className="nocturna-text-body text-sm">
                      Completa tus datos para empezar a comprar boletos
                    </p>
                  </div>

                  <SocialLoginButtons
                    fromApp={fromApp}
                    redirectTo={redirectParam}
                  />

                  <div className="relative my-6">
                    <div className="absolute inset-0 flex items-center">
                      <div className="w-full border-t border-white/10" />
                    </div>
                    <div className="relative flex justify-center text-sm">
                      <span className="px-3 nocturna-text-body bg-transparent text-white/60">
                        o regístrate con correo
                      </span>
                    </div>
                  </div>

                  <form onSubmit={handleSubmit} className="space-y-5">
                    <div>
                      <label
                        htmlFor="register-name"
                        className="block nocturna-title-secondary text-sm mb-2 uppercase"
                      >
                        Nombre completo
                      </label>
                      <div className="relative">
                        <User className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-white/60 pointer-events-none" />
                        <input
                          id="register-name"
                          type="text"
                          value={formData.name}
                          onChange={(e) =>
                            setFormData({ ...formData, name: e.target.value })
                          }
                          className="nocturna-input pl-10"
                          placeholder="Tu nombre"
                          required
                          minLength={2}
                          autoComplete="name"
                        />
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="register-email"
                        className="block nocturna-title-secondary text-sm mb-2 uppercase"
                      >
                        Correo electrónico
                      </label>
                      <div className="relative">
                        <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-white/60 pointer-events-none" />
                        <input
                          id="register-email"
                          type="email"
                          value={formData.email}
                          onChange={(e) =>
                            setFormData({ ...formData, email: e.target.value })
                          }
                          className="nocturna-input pl-10"
                          placeholder="tu@correo.com"
                          required
                          autoComplete="email"
                          spellCheck={false}
                        />
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="register-phone"
                        className="block nocturna-title-secondary text-sm mb-2 uppercase"
                      >
                        Teléfono{" "}
                        <span className="text-white/40 normal-case">(opcional)</span>
                      </label>
                      <div className="relative">
                        <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-white/60 pointer-events-none" />
                        <input
                          id="register-phone"
                          type="tel"
                          value={formData.phone}
                          onChange={(e) =>
                            setFormData({ ...formData, phone: e.target.value })
                          }
                          className="nocturna-input pl-10"
                          placeholder="+52 81 1234 5678"
                          autoComplete="tel"
                        />
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="register-password"
                        className="block nocturna-title-secondary text-sm mb-2 uppercase"
                      >
                        Contraseña
                      </label>
                      <div className="relative">
                        <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-white/60 pointer-events-none" />
                        <input
                          id="register-password"
                          type={showPassword ? "text" : "password"}
                          value={formData.password}
                          onChange={(e) => {
                            setFormData({ ...formData, password: e.target.value });
                            if (confirmError) setConfirmError(null);
                          }}
                          className="nocturna-input pl-10 pr-12"
                          placeholder="Mínimo 8 caracteres"
                          required
                          minLength={8}
                          autoComplete="new-password"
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

                    <div>
                      <label
                        htmlFor="register-confirm-password"
                        className="block nocturna-title-secondary text-sm mb-2 uppercase"
                      >
                        Confirmar contraseña
                      </label>
                      <div className="relative">
                        <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-white/60 pointer-events-none" />
                        <input
                          id="register-confirm-password"
                          type={showPassword ? "text" : "password"}
                          value={formData.confirmPassword}
                          onChange={(e) => {
                            setFormData({
                              ...formData,
                              confirmPassword: e.target.value,
                            });
                            if (confirmError) setConfirmError(null);
                          }}
                          className="nocturna-input pl-10"
                          placeholder="Repite tu contraseña"
                          required
                          minLength={8}
                          autoComplete="new-password"
                          aria-invalid={confirmError ? true : undefined}
                          aria-describedby={
                            confirmError ? "confirm-password-error" : undefined
                          }
                        />
                      </div>
                      {confirmError && (
                        <p
                          id="confirm-password-error"
                          role="alert"
                          className="mt-2 text-sm text-red-400"
                        >
                          {confirmError}
                        </p>
                      )}
                    </div>

                    <button
                      type="submit"
                      disabled={isLoading}
                      className="w-full nocturna-btn text-base py-6 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {isLoading ? (
                        <span className="flex items-center gap-2 justify-center">
                          <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                          Creando cuenta…
                        </span>
                      ) : (
                        "Crear cuenta"
                      )}
                    </button>
                  </form>

                  <div className="mt-6 pt-6 border-t border-white/10 space-y-3">
                    <p className="nocturna-text-body text-center text-sm">
                      ¿Ya tienes cuenta?{" "}
                      <Link
                        href={`/login${
                          redirectParam
                            ? `?redirect=${encodeURIComponent(redirectParam)}${
                                fromApp ? "&app=1" : ""
                              }`
                            : fromApp
                              ? "?app=1"
                              : ""
                        }`}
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
        </div>
      </div>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen nocturna-bg-main flex items-center justify-center">
          <div className="w-12 h-12 border-2 border-white/30 border-t-white rounded-full animate-spin" />
        </div>
      }
    >
      <RegisterContent />
    </Suspense>
  );
}
