import Link from "next/link";
import { SectionAtmosphere } from "@/components/landing/SectionAtmosphere";

const STEPS = [
  {
    n: "01",
    title: "Compra y paga con CoDi",
    body: "Elige tu evento, paga desde tu app bancaria y recibe el QR en Mis boletos.",
  },
  {
    n: "02",
    title: "Entra con tu pase",
    body: "En la puerta escanean tu QR. Sin imprimir: lo llevas en el celular o en Wallet.",
  },
  {
    n: "03",
    title: "Pide en la barra desde el cel",
    body: "Con el boleto escaneado se abre el menú del evento. Pagas con CoDi y recoges por nombre o en tu mesa.",
  },
] as const;

/** Resumen de 3 pasos debajo del hero; CTA hacia afiliación de bares. */
export function LandingBarPitch() {
  return (
    <SectionAtmosphere
      id="como-empezar"
      imageSrc="/landing/v4/section-organizadores-bg.webp"
      className="py-24 sm:py-32 lg:py-36 px-4 sm:px-6 lg:px-8 border-t border-[#C9A96E]/15"
      overlayOpacity={0.82}
    >
      <div className="max-w-6xl mx-auto">
        <p className="nocturna-eyebrow text-center mb-4">La noche en tu celular</p>
        <h2 className="nocturna-display text-center mb-4">Tres pasos</h2>
        <p className="nocturna-lede text-center mx-auto mb-16">
          De la compra del boleto al pedido en la barra, sin efectivo en la fila.
        </p>

        <ol className="grid grid-cols-1 md:grid-cols-3 gap-12 md:gap-10 mb-16">
          {STEPS.map((step) => (
            <li key={step.n} className="text-center md:text-left">
              <p className="text-[#C9A96E] text-sm tracking-[0.35em] mb-4 font-medium">
                {step.n}
              </p>
              <h3 className="font-serif text-[#F3EDE0] text-xl tracking-wide mb-3">
                {step.title}
              </h3>
              <p className="text-[#F3EDE0]/65 text-base leading-relaxed max-w-sm mx-auto md:mx-0 font-serif">
                {step.body}
              </p>
            </li>
          ))}
        </ol>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
          <Link href="/como-funciona" className="nocturna-btn-outline px-8 py-3.5 text-sm">
            Cómo funciona
          </Link>
          <Link
            href="/organizadores"
            className="nocturna-btn-outline px-8 py-3.5 text-sm border-[#F3EDE0]/35 hover:border-[#C9A96E]"
          >
            Para bares y organizadores
          </Link>
        </div>
      </div>
    </SectionAtmosphere>
  );
}
