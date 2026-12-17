"use client";

import { useState, Suspense, useEffect, useRef } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import { Mail, RefreshCw, CheckCircle, Lock } from "lucide-react";
import { AuthShell } from "@/components/auth/AuthShell";
import { AuthBackground } from "@/components/auth/AuthBackground";
import { resolveAuthRedirectPath } from "@/lib/auth/redirect-path";
import { isNativePlatform } from "@/lib/native/platform";
import { useNativeAuthSurface } from "@/lib/native/use-auth-surface";

const OTP_LENGTH = 8;

/** Se queda solo con los dígitos (máx. 8). Tolera espacios, guiones, saltos de línea, etc. */
function normalizeOtp(raw: string): string {
  return raw.replace(/\D/g, "").slice(0, OTP_LENGTH);
}

const VERIFY_BENEFITS = [
  {
    icon: Mail,
    title: "Código de 8 dígitos",
    body: "Revisa tu bandeja de entrada y spam",
  },
  {
    icon: Lock,
    title: "Seguridad",
    body: "El código vence en 10 minutos por tu seguridad",
  },
  {
    icon: CheckCircle,
    title: "Verificación rápida",
    body: "Al verificarlo, podrás comprar boletos y usar tu cuenta",
  },
];

function VerificarEmailContent() {
  const searchParams = useSearchParams();
  const email = searchParams.get("email") || "";
  const redirectParam = searchParams.get("redirect");
  const fromApp = useNativeAuthSurface(searchParams);

  const [formData, setFormData] = useState({
    email: email,
    code: "",
  });
  const [isLoading, setIsLoading] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [emailError, setEmailError] = useState<string | null>(null);
  const codeInputRef = useRef<HTMLInputElement>(null);

  // Al llegar desde el login/registro con el correo ya puesto, deja el cursor
  // en el código (sin abrir el teclado) y asegúrate de que el campo se vea.
  useEffect(() => {
    if (!email) return;
    const el = codeInputRef.current;
    if (!el) return;
    try {
      el.focus({ preventScroll: true });
    } catch {
      el.focus();
    }
    const rect = el.getBoundingClientRect();
    if (rect.top < 0 || rect.bottom > window.innerHeight) {
      el.scrollIntoView({ block: "center" });
    }
  }, [email]);

  useEffect(() => {
    if (email) {
      setFormData((prev) => ({ ...prev, email }));
    }
  }, [email]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      const response = await fetch("/api/auth/otp/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          email: formData.email,
          code: formData.code,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "No se pudo verificar el código");
      }

      toast.success("¡Correo verificado!");

      const redirectPath = resolveAuthRedirectPath(
        data.user?.role || "CLIENTE",
        redirectParam,
        data.user?.staffRoles,
        fromApp || isNativePlatform() ? "app" : "web"
      );

      window.location.href = redirectPath;
    } catch (error: unknown) {
      toast.error(
        error instanceof Error ? error.message : "No se pudo verificar el código"
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleResendCode = async () => {
    if (!formData.email) {
      setEmailError("Escribe tu correo");
      return;
    }
    setEmailError(null);
    setIsResending(true);
    try {
      const response = await fetch("/api/auth/otp/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: formData.email }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "No se pudo reenviar el código");
      }

      toast.success("Código reenviado. Revisa tu correo.");
    } catch (error: unknown) {
      toast.error(
        error instanceof Error ? error.message : "No se pudo reenviar el código"
      );
    } finally {
      setIsResending(false);
    }
  };

  return (
    <AuthShell
      headline="Verifica tu correo"
      subtitle="Escribe el código de 8 dígitos que enviamos a tu correo."
      benefits={VERIFY_BENEFITS}
      cardTitle="Verificar correo"
      cardSubtitle="Un paso más para activar tu cuenta"
      mobileCardFirst
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label
            htmlFor="verify-email"
            className="mb-1.5 block text-xs uppercase tracking-[0.16em] text-[#F3EDE0]/70"
          >
            Correo
          </label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#C9A96E]/80" />
            <input
              id="verify-email"
              type="email"
              value={formData.email}
              onChange={(e) => {
                setFormData({ ...formData, email: e.target.value });
                if (emailError) setEmailError(null);
              }}
              className="nocturna-input border-[#C9A96E]/25 pl-10 focus-visible:!border-[#C9A96E]/70 focus-visible:!shadow-[0_0_0_2px_rgba(201,169,110,0.25)] disabled:opacity-50"
              placeholder="tu@correo.com"
              required
              disabled={!!email}
              autoComplete="email"
              spellCheck={false}
              aria-invalid={emailError ? true : undefined}
              aria-describedby={emailError ? "verify-email-error" : undefined}
            />
          </div>
          {emailError && (
            <p
              id="verify-email-error"
              role="alert"
              className="mt-2 text-sm text-red-400"
            >
              {emailError}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="verify-code"
            className="mb-1.5 block text-xs uppercase tracking-[0.16em] text-[#F3EDE0]/70"
          >
            Código de verificación
          </label>
          <input
            ref={codeInputRef}
            id="verify-code"
            name="one-time-code"
            type="text"
            value={formData.code}
            onChange={(e) =>
              setFormData({
                ...formData,
                code: normalizeOtp(e.target.value),
              })
            }
            onPaste={(e) => {
              // Sin maxLength: si se pega "3445 3762" o " 34453762 ", el
              // navegador recortaba a 8 caracteres ANTES de quitar espacios.
              const pasted = e.clipboardData.getData("text");
              if (!pasted) return;
              e.preventDefault();
              const el = e.currentTarget;
              const start = el.selectionStart ?? el.value.length;
              const end = el.selectionEnd ?? el.value.length;
              const merged =
                el.value.slice(0, start) + pasted + el.value.slice(end);
              setFormData((prev) => ({ ...prev, code: normalizeOtp(merged) }));
            }}
            className="nocturna-input border-[#C9A96E]/25 text-center font-mono text-2xl tracking-widest focus-visible:!border-[#C9A96E]/70 focus-visible:!shadow-[0_0_0_2px_rgba(201,169,110,0.25)]"
            placeholder="00000000"
            required
            pattern="[0-9]{8}"
            inputMode="numeric"
            autoComplete="one-time-code"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
            enterKeyHint="done"
            aria-describedby="verify-code-hint"
          />
          <p
            id="verify-code-hint"
            className="mt-2 text-center text-sm text-[#F3EDE0]/55"
          >
            {formData.code.length > 0 && formData.code.length < OTP_LENGTH
              ? "Llevas " + formData.code.length + " de 8 dígitos"
              : "Escribe o pega el código de 8 dígitos"}
          </p>
        </div>

        <button
          type="submit"
          disabled={isLoading || formData.code.length !== OTP_LENGTH}
          className="nocturna-btn mt-2 w-full rounded-xl py-3.5 text-sm disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isLoading ? (
            <span className="flex items-center justify-center gap-2">
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
              Verificando…
            </span>
          ) : (
            "Verificar correo"
          )}
        </button>
      </form>

      <div className="mt-6 border-t border-[#C9A96E]/20 pt-5 text-center">
        <button
          type="button"
          onClick={handleResendCode}
          disabled={isResending || !formData.email}
          className="inline-flex items-center gap-2 text-sm font-medium text-[#E0C58A] hover:text-[#F3EDE0] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <RefreshCw
            className={`h-4 w-4 ${isResending ? "animate-spin" : ""}`}
          />
          {isResending ? "Reenviando…" : "Reenviar código"}
        </button>
      </div>

      <div className="mt-5 border-t border-[#C9A96E]/20 pt-5">
        <p className="text-center text-sm text-[#F3EDE0]/65">
          ¿Volver al inicio de sesión?{" "}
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

export default function VerificarEmailPage() {
  return (
    <Suspense fallback={<AuthFallback />}>
      <VerificarEmailContent />
    </Suspense>
  );
}
