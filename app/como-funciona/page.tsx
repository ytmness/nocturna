import type { Metadata } from "next";
import Link from "next/link";
import { MarketingShell } from "@/components/marketing/MarketingShell";
import { DigitalTicketsNote } from "@/components/tickets/DigitalTicketsNote";
import { DEFAULT_BUYER_PLATFORM_FEE_PCT } from "@/lib/payments/fee-math";

export const metadata: Metadata = {
  title: "Cómo funciona",
  description:
    "Compra boletos con CoDi, entra con tu QR y pide en la barra desde el celular con Nocturna.",
};

const FEE_PCT = Math.round(DEFAULT_BUYER_PLATFORM_FEE_PCT * 100);

const STEPS = [
  {
    title: "Elige el evento",
    body: "Entra a Nocturna, abre el evento y selecciona tu boleto o mesa. Necesitas una cuenta gratis.",
  },
  {
    title: "Paga con CoDi",
    body: `Escaneas el QR de CoDi o abres el cobro en tu app bancaria. El total incluye el boleto más un cargo de servicio (por defecto ${FEE_PCT}%). El pago va a la CLABE del bar.`,
  },
  {
    title: "Guarda tu QR",
    body: "Al confirmarse el pago, el boleto aparece en Mis boletos. Ahí está el QR y, si aplica, el pase para Wallet. Tus boletos digitales llegan a tu Wallet, tanto Android (Google Wallet) como iPhone (Apple Wallet), y de cualquier forma siempre te llega el QR por correo.",
  },
  {
    title: "Entra al antro",
    body: "En la puerta muestran tu QR. Cuando lo escanean, tu acceso queda registrado.",
  },
  {
    title: "Pide en la barra",
    body: "Si el evento tiene barra activa, se desbloquea el menú en tu celular. Ordenas, pagas otra vez con CoDi y recoges por nombre o pides a mesa.",
  },
] as const;

export default function ComoFuncionaPage() {
  return (
    <MarketingShell atmosphereSrc="/landing/v4/section-como-funciona-bg.webp">
      <section className="px-4 sm:px-6 lg:px-8 pb-16 sm:pb-20">
        <div className="max-w-4xl mx-auto text-center">
          <p className="nocturna-eyebrow mb-4">Para asistentes</p>
          <h1 className="nocturna-display mb-6">Cómo funciona</h1>
          <p className="nocturna-lede mx-auto mb-10">
            Del boleto al trago: todo desde el celular, con CoDi y sin filas de
            caja cuando el bar tiene Toda la barra en tu cel.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link href="/#eventos" className="nocturna-btn px-10 py-4 text-sm">
              Ver eventos
            </Link>
            <Link
              href="/organizadores"
              className="nocturna-nav-link text-sm uppercase tracking-wider text-white/70 hover:text-white underline-offset-4 hover:underline"
            >
              Soy bar u organizador
            </Link>
          </div>
        </div>
      </section>

      <section className="px-4 sm:px-6 lg:px-8 py-16 sm:py-24 border-t border-white/10">
        <div className="max-w-4xl mx-auto">
          <ol className="space-y-12">
            {STEPS.map((step, i) => (
              <li
                key={step.title}
                className="grid grid-cols-[auto_1fr] gap-5 sm:gap-8 items-start"
              >
                <span className="text-[#C9A96E] text-sm tracking-[0.3em] font-medium pt-1">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <div>
                  <h2 className="text-white text-xl sm:text-2xl font-semibold uppercase tracking-wider mb-3">
                    {step.title}
                  </h2>
                  <p className="text-white/65 text-base sm:text-lg leading-relaxed max-w-2xl">
                    {step.body}
                  </p>
                </div>
              </li>
            ))}
          </ol>
          <DigitalTicketsNote className="mt-12 sm:ml-[4.5rem]" />
        </div>
      </section>

      <section className="px-4 sm:px-6 lg:px-8 py-16 sm:py-24 border-t border-white/10">
        <div className="max-w-3xl mx-auto text-center">
          <h2 className="nocturna-display mb-6 text-[clamp(1.75rem,4vw,2.75rem)]">
            ¿Dudas?
          </h2>
          <p className="nocturna-lede mx-auto mb-10">
            CoDi, reembolsos, CLABE y barra: respóndelas en el FAQ.
          </p>
          <Link href="/faq" className="nocturna-btn px-10 py-4 text-sm">
            Ir al FAQ
          </Link>
        </div>
      </section>
    </MarketingShell>
  );
}
