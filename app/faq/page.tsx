import type { Metadata } from "next";
import Link from "next/link";
import { MarketingShell } from "@/components/marketing/MarketingShell";
import { DigitalTicketsNote } from "@/components/tickets/DigitalTicketsNote";
import { DEFAULT_BUYER_PLATFORM_FEE_PCT } from "@/lib/payments/fee-math";

export const metadata: Metadata = {
  title: "FAQ",
  description:
    "Preguntas frecuentes sobre Nocturna, CoDi, boletos, CLABE y Toda la barra en tu cel.",
};

const FEE_PCT = Math.round(DEFAULT_BUYER_PLATFORM_FEE_PCT * 100);

const FAQS: { q: string; a: string }[] = [
  {
    q: "¿Qué es Nocturna?",
    a: "Nocturna es una plataforma para vender boletos de bares y antros en México. El asistente compra desde el celular, paga con CoDi y usa un QR para entrar. En eventos con barra activa también puede pedir desde el teléfono.",
  },
  {
    q: "¿Qué es CoDi?",
    a: "CoDi (Cobro Digital) es el sistema de Banxico para pagar con tu app bancaria, normalmente escaneando un QR o confirmando un cobro. En Nocturna el checkout de boletos y de barra usa CoDi a través de la API de Pey.",
  },
  {
    q: "¿A quién le llega mi pago?",
    a: "Al bar u organizador del evento: el cobro se dirige a la CLABE que registraron. Nocturna no retiene ese dinero del boleto; cobra su comisión al organizador cuando el evento se cierra.",
  },
  {
    q: "¿Qué cargo de servicio pago yo como comprador?",
    a: `Además del precio del boleto (o del pedido de barra) se suma un cargo de servicio de plataforma. Por defecto es ${FEE_PCT}% sobre el subtotal; el total exacto se muestra antes de pagar.`,
  },
  {
    q: "¿Qué es una CLABE?",
    a: "La CLABE es la Clave Bancaria Estandarizada de 18 dígitos de una cuenta en México. El bar la registra en Nocturna para recibir los pagos CoDi. Pey la valida con Banxico; la activación puede tardar hasta 5 días hábiles.",
  },
  {
    q: "¿Es seguro pagar?",
    a: "El pago ocurre en tu app bancaria con CoDi. Nocturna genera el cobro vía Pey; no te pedimos el NIP ni las credenciales del banco. Usa siempre la app oficial de tu banco para confirmar.",
  },
  {
    q: "¿Puedo pedir reembolso?",
    a: "La política de reembolsos la define el organizador de cada evento. Revisa la información del evento o escríbele directo. Nocturna no garantiza reembolsos automáticos.",
  },
  {
    q: "¿Dónde está mi boleto / QR?",
    a: "En Mis boletos, con la misma cuenta con la que pagaste. Ahí ves el QR y, si está disponible, el pase para Apple Wallet o Google Wallet.",
  },
  {
    q: "¿Cómo recibo mis boletos digitales?",
    a: "Tus boletos digitales llegan a tu Wallet, tanto Android (Google Wallet) como iPhone (Apple Wallet), y de cualquier forma siempre te llega el QR por correo.",
  },
  {
    q: "¿Cómo funciona Toda la barra en tu cel?",
    a: "Cuando tu boleto se escanea en la puerta y el evento tiene la barra activa, se desbloquea el menú en tu celular. Armas el pedido, pagas con CoDi y recoges por nombre o pides entrega a mesa. El staff ve la cola en su pantalla.",
  },
  {
    q: "¿El organizador paga algo por adelantado?",
    a: "No hay cuota inicial para afiliarse. El cargo de servicio lo paga el comprador. Al cerrar el evento, el organizador liquida a Nocturna la comisión acumulada con CoDi. Sin liquidar, no puede publicar otro evento.",
  },
  {
    q: "Soy bar: ¿cuánto tarda mi CLABE?",
    a: "Puede tardar hasta 5 días hábiles en quedar ACTIVE. Mientras tanto puedes crear borradores; para publicar y recibir pagos la cuenta debe estar activa y no debes tener comisión pendiente.",
  },
  {
    q: "¿Cómo contacto soporte?",
    a: "Para dudas de boletos o cuenta escribe a sergioresendez@archstacksoftware.com. Si el tema es del evento (cambios, reembolsos, acceso especial), el organizador es quien decide.",
  },
];

export default function FaqPage() {
  return (
    <MarketingShell atmosphereSrc="/landing/v4/section-faq-bg.webp">
      <section className="px-4 sm:px-6 lg:px-8 pb-10">
        <div className="max-w-3xl mx-auto text-center">
          <p className="nocturna-eyebrow mb-4">Ayuda</p>
          <h1 className="nocturna-display mb-6">FAQ</h1>
          <p className="nocturna-lede mx-auto">
            Respuestas cortas sobre CoDi, boletos, CLABE y la barra en tu cel.
          </p>
        </div>
      </section>

      <section className="px-4 sm:px-6 lg:px-8 pb-20 sm:pb-28">
        <div className="max-w-3xl mx-auto divide-y divide-white/10 border-y border-white/10">
          {FAQS.map((item) => (
            <details
              key={item.q}
              className="group py-6 open:pb-7"
            >
              <summary className="cursor-pointer list-none flex items-start justify-between gap-4 text-left text-white font-semibold uppercase tracking-wider text-sm sm:text-base [&::-webkit-details-marker]:hidden">
                <span>{item.q}</span>
                <span
                  className="text-[#C9A96E] shrink-0 transition-transform group-open:rotate-45 text-xl leading-none"
                  aria-hidden
                >
                  +
                </span>
              </summary>
              <p className="mt-4 text-white/65 leading-relaxed text-base">
                {item.a}
              </p>
            </details>
          ))}
        </div>

        <div className="max-w-3xl mx-auto mt-14 flex flex-col sm:flex-row items-center justify-center gap-4">
          <Link href="/como-funciona" className="nocturna-btn px-8 py-3.5 text-sm">
            Cómo funciona
          </Link>
          <Link
            href="/organizadores"
            className="nocturna-nav-link px-8 py-3.5 rounded-none border border-white/30 text-white/90 hover:bg-white/10 uppercase tracking-wider text-sm font-medium"
          >
            Para bares
          </Link>
        </div>
      </section>
    </MarketingShell>
  );
}
