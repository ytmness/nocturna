"use client";

import { useState, Suspense, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import {
  Mail,
  User,
  Phone,
  Ticket,
  Shield,
  CheckCircle,
  Lock,
  Eye,
  EyeOff,
} from "lucide-react";
import { AuthShell } from "@/components/auth/AuthShell";
import { AuthBackground } from "@/components/auth/AuthBackground";
import { SocialLoginButtons } from "@/components/auth/SocialLoginButtons";
import { resolveAuthRedirectPath } from "@/lib/auth/redirect-path";
import { useNativeAuthSurface } from "@/lib/native/use-auth-surface";

const REGISTER_BENEFITS = [
  {
    icon: CheckCircle,
    title: "Registro rápido",
    body: "Correo y contraseña en menos de un minuto",
  },
  {
    icon: Ticket,
    title: "Tus boletos a la mano",
    body: "Ábrelos en Mis boletos con el mismo correo de la compra",
  },
  {
    icon: Shield,
    title: "Cuenta segura",
    body: "Tus datos protegidos con altos estándares de seguridad",
  },
];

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
      toast.error(
        error instanceof Error ? error.message : "No se pudo crear la cuenta"
      );
    } finally {
      setIsLoading(false);
    }
  };

  const loginHref = `/login${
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
      subtitle="Crea tu cuenta para comprar boletos y guardar tus entradas."
      benefits={REGISTER_BENEFITS}
      cardTitle="Crear cuenta"
      cardSubtitle="Completa tus datos para empezar"
    >
      <SocialLoginButtons
        fromApp={fromApp}
        redirectTo={redirectParam}
        dividerLabel="o regístrate con correo"
      />

      <form onSubmit={handleSubmit} className="mt-5 space-y-4">
        <div>
          <label
            htmlFor="register-name"
            className="mb-1.5 block text-xs uppercase tracking-[0.16em] text-[#F3EDE0]/70"
          >
            Nombre completo
          </label>
          <div className="relative">
            <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#C9A96E]/80" />
            <input
              id="register-name"
              type="text"
              value={formData.name}
              onChange={(e) =>
                setFormData({ ...formData, name: e.target.value })
              }
              className="nocturna-input border-[#C9A96E]/25 pl-10 focus-visible:!border-[#C9A96E]/70 focus-visible:!shadow-[0_0_0_2px_rgba(201,169,110,0.25)]"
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
            className="mb-1.5 block text-xs uppercase tracking-[0.16em] text-[#F3EDE0]/70"
          >
            Correo electrónico
          </label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#C9A96E]/80" />
            <input
              id="register-email"
              type="email"
              value={formData.email}
              onChange={(e) =>
                setFormData({ ...formData, email: e.target.value })
              }
              className="nocturna-input border-[#C9A96E]/25 pl-10 focus-visible:!border-[#C9A96E]/70 focus-visible:!shadow-[0_0_0_2px_rgba(201,169,110,0.25)]"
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
            className="mb-1.5 block text-xs uppercase tracking-[0.16em] text-[#F3EDE0]/70"
          >
            Teléfono{" "}
            <span className="normal-case tracking-normal text-[#F3EDE0]/40">
              (opcional)
            </span>
          </label>
          <div className="relative">
            <Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#C9A96E]/80" />
            <input
              id="register-phone"
              type="tel"
              value={formData.phone}
              onChange={(e) =>
                setFormData({ ...formData, phone: e.target.value })
              }
              className="nocturna-input border-[#C9A96E]/25 pl-10 focus-visible:!border-[#C9A96E]/70 focus-visible:!shadow-[0_0_0_2px_rgba(201,169,110,0.25)]"
              placeholder="+52 81 1234 5678"
              autoComplete="tel"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="register-password"
            className="mb-1.5 block text-xs uppercase tracking-[0.16em] text-[#F3EDE0]/70"
          >
            Contraseña
          </label>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#C9A96E]/80" />
            <input
              id="register-password"
              type={showPassword ? "text" : "password"}
              value={formData.password}
              onChange={(e) => {
                setFormData({ ...formData, password: e.target.value });
                if (confirmError) setConfirmError(null);
              }}
              className="nocturna-input border-[#C9A96E]/25 pl-10 pr-12 focus-visible:!border-[#C9A96E]/70 focus-visible:!shadow-[0_0_0_2px_rgba(201,169,110,0.25)]"
              placeholder="Mínimo 8 caracteres"
              required
              minLength={8}
              autoComplete="new-password"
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

        <div>
          <label
            htmlFor="register-confirm-password"
            className="mb-1.5 block text-xs uppercase tracking-[0.16em] text-[#F3EDE0]/70"
          >
            Confirmar contraseña
          </label>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#C9A96E]/80" />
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
              className="nocturna-input border-[#C9A96E]/25 pl-10 focus-visible:!border-[#C9A96E]/70 focus-visible:!shadow-[0_0_0_2px_rgba(201,169,110,0.25)]"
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
          className="nocturna-btn mt-2 w-full rounded-xl py-3.5 text-sm disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isLoading ? (
            <span className="flex items-center justify-center gap-2">
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
              Creando cuenta…
            </span>
          ) : (
            "Crear cuenta"
          )}
        </button>
      </form>

      <div className="mt-6 border-t border-[#C9A96E]/20 pt-5">
        <p className="text-center text-sm text-[#F3EDE0]/65">
          ¿Ya tienes cuenta?{" "}
          <Link
            href={loginHref}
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

export default function RegisterPage() {
  return (
    <Suspense fallback={<AuthFallback />}>
      <RegisterContent />
    </Suspense>
  );
}
