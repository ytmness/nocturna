"use client";

import { useState } from "react";
import { toast } from "sonner";

const fieldClass =
  "w-full px-0 py-3 bg-transparent border-0 border-b border-white/40 text-white placeholder-white/55 outline-none transition-colors focus-visible:border-[#7BA3E8] focus-visible:shadow-[0_1px_0_0_#7BA3E8]";

export function ContactForm() {
  const [formData, setFormData] = useState({
    name: "",
    lastName: "",
    email: "",
    phone: "",
    country: "",
    city: "",
    agreedToTerms: false,
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [termsError, setTermsError] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.agreedToTerms) {
      setTermsError(true);
      toast.error("Acepta la política de privacidad y los términos de uso");
      return;
    }
    setTermsError(false);

    setIsSubmitting(true);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "No se pudo enviar el mensaje");
      }

      toast.success(data.message || "Gracias. Te contactaremos pronto.");
      setFormData({
        name: "",
        lastName: "",
        email: "",
        phone: "",
        country: "",
        city: "",
        agreedToTerms: false,
      });
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "No se pudo enviar el mensaje";
      toast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6" noValidate={false}>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
        <div>
          <label htmlFor="contact-name" className="sr-only">
            Nombre
          </label>
          <input
            id="contact-name"
            name="given-name"
            type="text"
            autoComplete="given-name"
            required
            value={formData.name}
            onChange={(e) => setFormData((p) => ({ ...p, name: e.target.value }))}
            placeholder="Nombre…"
            className={fieldClass}
          />
        </div>
        <div>
          <label htmlFor="contact-lastName" className="sr-only">
            Apellido
          </label>
          <input
            id="contact-lastName"
            name="family-name"
            type="text"
            autoComplete="family-name"
            required
            value={formData.lastName}
            onChange={(e) => setFormData((p) => ({ ...p, lastName: e.target.value }))}
            placeholder="Apellido…"
            className={fieldClass}
          />
        </div>
      </div>

      <div>
        <label htmlFor="contact-email" className="sr-only">
          Correo
        </label>
        <input
          id="contact-email"
          name="email"
          type="email"
          autoComplete="email"
          spellCheck={false}
          required
          value={formData.email}
          onChange={(e) => setFormData((p) => ({ ...p, email: e.target.value }))}
          placeholder="Correo…"
          className={fieldClass}
        />
      </div>

      <div>
        <label htmlFor="contact-phone" className="sr-only">
          Teléfono
        </label>
        <input
          id="contact-phone"
          name="tel"
          type="tel"
          autoComplete="tel"
          value={formData.phone}
          onChange={(e) => setFormData((p) => ({ ...p, phone: e.target.value }))}
          placeholder="Teléfono…"
          className={fieldClass}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
        <div>
          <label htmlFor="contact-country" className="sr-only">
            País
          </label>
          <input
            id="contact-country"
            name="country"
            type="text"
            autoComplete="country-name"
            value={formData.country}
            onChange={(e) => setFormData((p) => ({ ...p, country: e.target.value }))}
            placeholder="País…"
            className={fieldClass}
          />
        </div>
        <div>
          <label htmlFor="contact-city" className="sr-only">
            Ciudad
          </label>
          <input
            id="contact-city"
            name="city"
            type="text"
            autoComplete="address-level2"
            value={formData.city}
            onChange={(e) => setFormData((p) => ({ ...p, city: e.target.value }))}
            placeholder="Ciudad…"
            className={fieldClass}
          />
        </div>
      </div>

      <div className="flex items-start gap-3">
        <input
          id="contact-terms"
          name="terms"
          type="checkbox"
          required
          checked={formData.agreedToTerms}
          aria-invalid={termsError || undefined}
          aria-describedby={termsError ? "contact-terms-error" : undefined}
          onChange={(e) => {
            setFormData((p) => ({ ...p, agreedToTerms: e.target.checked }));
            if (e.target.checked) setTermsError(false);
          }}
          className="mt-1 w-4 h-4 rounded border-white/40 bg-white/5 text-[#5B8DEF] focus-visible:ring-2 focus-visible:ring-[#7BA3E8]"
        />
        <label htmlFor="contact-terms" className="text-white/75 text-sm cursor-pointer">
          He leído y acepto la política de privacidad y los términos de uso.
        </label>
      </div>
      {termsError && (
        <p id="contact-terms-error" role="alert" className="text-red-300 text-sm -mt-3">
          Debes aceptar la política de privacidad y los términos de uso.
        </p>
      )}

      <button
        type="submit"
        disabled={isSubmitting}
        className="nocturna-btn w-full sm:w-auto px-12 py-4"
      >
        {isSubmitting ? "Enviando…" : "Enviar"}
      </button>
    </form>
  );
}
