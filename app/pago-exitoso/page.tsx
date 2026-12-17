"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { CheckoutReceipt } from "@/components/receipt/CheckoutReceipt";

function PagoExitosoContent() {
  const searchParams = useSearchParams();
  const email = searchParams.get("email");
  const saleId = searchParams.get("saleId");

  if (!saleId) {
    // Sin venta: no mostrar un recibo de ejemplo.
    return (
      <div className="flex min-h-[60dvh] w-full flex-col items-center justify-center text-center">
        <h1 className="text-2xl font-semibold mb-3">Aquí verás tu recibo</h1>
        <p className="text-white/65 max-w-sm mb-8">
          Cuando termines una compra, esta pantalla muestra tu recibo. Tus boletos
          siempre están en Mis boletos.
        </p>
        <div className="flex w-full max-w-sm flex-col sm:flex-row gap-3">
          <a
            href="/mis-boletos"
            className="flex-1 rounded-xl bg-white py-3.5 text-center text-sm font-bold text-black hover:bg-white/90"
          >
            Ver mis boletos
          </a>
          <a
            href="/explorar"
            className="flex-1 rounded-xl border border-white/25 py-3.5 text-center text-sm font-bold text-white/90 hover:bg-white/10"
          >
            Explorar eventos
          </a>
        </div>
      </div>
    );
  }

  return <CheckoutReceipt email={email} saleId={saleId} />;
}

export default function PagoExitosoPage() {
  return (
    <div className="min-h-[100dvh] nocturna-bg-main text-white">
      <main className="relative z-10 mx-auto flex w-full max-w-lg flex-col items-center px-4 pb-10 pt-[max(1.5rem,env(safe-area-inset-top))] sm:px-6 sm:pt-10">
        <Suspense
          fallback={
            <div className="flex min-h-[50dvh] items-center justify-center">
              <div className="h-10 w-10 animate-spin rounded-full border-2 border-white/30 border-t-white" />
            </div>
          }
        >
          <PagoExitosoContent />
        </Suspense>
      </main>
    </div>
  );
}
