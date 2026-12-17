import type { Metadata } from "next";
import Link from "next/link";
import { MarketingShell } from "@/components/marketing/MarketingShell";
import { DEFAULT_BUYER_PLATFORM_FEE_PCT } from "@/lib/payments/fee-math";

export const metadata: Metadata = {
  title: "Para bares y organizadores",
  description:
    "Afilia tu bar o antro a Nocturna: vende boletos con CoDi, recibe en tu CLABE y activa Toda la barra en tu cel.",
};

const FEE_PCT = Math.round(DEFAULT_BUYER_PLATFORM_FEE_PCT * 100);

const STEPS = [
  {
    title: "Crea tu cuenta",
    body: "Regístrate en Nocturna y entra al panel de organizador para configurar tu espacio.",
  },
  {
    title: "Registra tu CLABE",
    body: "Das de alta la CLABE de tu bar. Pey la valida con Banxico; el proceso puede tardar hasta 5 días hábiles. Puedes guardar borradores mientras tanto.",
  },
  {
    title: "Crea el evento",
    body: "Armas fechas, boletos, aforo y, si quieres, el menú de barra. Publicas cuando la CLABE esté activa y no tengas comisión pendiente.",
  },
  {
    title: "Vende y cobra",
    body: "El comprador paga con CoDi desde su app bancaria. El dinero llega directo a la CLABE del bar, en tiempo real.",
  },
  {
    title: "Escanea en la puerta",
    body: "Tu staff valida el QR. Eso desbloquea el menú de barra en el celular del asistente.",
  },
  {
    title: "Cierra y liquida",
    body: "Al cerrar el evento liquidas la comisión acumulada a Nocturna con CoDi. Sin liquidar, no puedes publicar el siguiente evento.",
  },
] as const;

export default function OrganizadoresPage() {
  return (
    <MarketingShell atmosphereSrc="/landing/v4/section-organizadores-bg.webp">
      <section className="px-4 sm:px-6 lg:px-8 pb-16 sm:pb-20">
        <div className="max-w-4xl mx-auto text-center">
          <p className="nocturna-eyebrow mb-4">Para bares y organizadores</p>
          <h1 className="nocturna-display mb-6">Afilia tu noche a Nocturna</h1>
          <p className="nocturna-lede mx-auto mb-10">
            Vende boletos, recibe en tu CLABE con CoDi y activa Toda la barra en
            tu cel: el asistente pide y paga desde el teléfono después de pasar
            por la puerta.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link href="/register" className="nocturna-btn px-10 py-4 text-sm">
              Crear cuenta
            </Link>
            <Link
              href="/faq"
              className="nocturna-nav-link text-sm uppercase tracking-wider text-white/70 hover:text-white underline-offset-4 hover:underline"
            >
              Ver FAQ
            </Link>
          </div>
        </div>
      </section>

      <section className="px-4 sm:px-6 lg:px-8 py-16 sm:py-24 border-t border-white/10">
        <div className="max-w-4xl mx-auto">
          <h2 className="nocturna-display text-center mb-4 text-[clamp(1.75rem,4vw,2.75rem)]">
            Cómo te afilias
          </h2>
          <p className="nocturna-lede text-center mx-auto mb-14">
            Paso a paso, del registro a la liquidación.
          </p>
          <ol className="space-y-10">
            {STEPS.map((step, i) => (
              <li
                key={step.title}
                className="grid grid-cols-[auto_1fr] gap-5 sm:gap-8 items-start"
              >
                <span className="text-[#C9A96E] text-sm tracking-[0.3em] font-medium pt-1">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <div>
                  <h3 className="text-white text-lg sm:text-xl font-semibold uppercase tracking-wider mb-2">
                    {step.title}
                  </h3>
                  <p className="text-white/65 leading-relaxed max-w-2xl">
                    {step.body}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="px-4 sm:px-6 lg:px-8 py-16 sm:py-24 border-t border-white/10">
        <div className="max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-12">
          <div>
            <p className="nocturna-eyebrow mb-3">Costos</p>
            <h2 className="text-white text-xl font-semibold uppercase tracking-wider mb-3">
              Sin cuota inicial
            </h2>
            <p className="text-white/65 leading-relaxed">
              No hay cobro por adelantado para afiliarte. El comprador paga un
              cargo de servicio (por defecto {FEE_PCT}% sobre el subtotal). Al
              cerrar el evento liquidas a Nocturna la comisión acumulada con
              CoDi.
            </p>
          </div>
          <div>
            <p className="nocturna-eyebrow mb-3">Pagos</p>
            <h2 className="text-white text-xl font-semibold uppercase tracking-wider mb-3">
              Directo a tu CLABE
            </h2>
            <p className="text-white/65 leading-relaxed">
              El dinero del boleto (y de la barra) va a la CLABE registrada del
              bar, vía CoDi con Pey. Nocturna no retiene ese pago: llega en
              tiempo real cuando el banco confirma la transferencia.
            </p>
          </div>
          <div>
            <p className="nocturna-eyebrow mb-3">Barra</p>
            <h2 className="text-white text-xl font-semibold uppercase tracking-wider mb-3">
              Toda la barra en tu cel
            </h2>
            <p className="text-white/65 leading-relaxed">
              Menú simple, pedidos con CoDi, cola para staff y entrega por nombre
              o a mesa. Se activa cuando el boleto queda escaneado en accesos.
            </p>
          </div>
        </div>
      </section>

      <section className="px-4 sm:px-6 lg:px-8 py-16 sm:py-24 border-t border-white/10">
        <div className="max-w-3xl mx-auto text-center">
          <h2 className="nocturna-display mb-6 text-[clamp(1.75rem,4vw,2.75rem)]">
            Empieza hoy
          </h2>
          <p className="nocturna-lede mx-auto mb-10">
            Crea tu cuenta y registra la CLABE. Mientras Pey la valida, puedes
            armar el evento en borrador.
          </p>
          <Link href="/register" className="nocturna-btn px-10 py-4 text-sm">
            Registrarme
          </Link>
        </div>
      </section>
    </MarketingShell>
  );
}
