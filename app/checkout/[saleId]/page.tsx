"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import Link from "next/link";
import { StripeCheckoutForm } from "@/components/payments/StripeCheckoutForm";
import { CodiCheckout } from "@/components/payments/CodiCheckout";
import { DigitalTicketsNote } from "@/components/tickets/DigitalTicketsNote";

export default function CheckoutPage() {
  const router = useRouter();
  const params = useParams();
  const saleId = params.saleId as string;
  const [sale, setSale] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [provider, setProvider] = useState<"codi" | "stripe">("codi");
  const pollTimerRef = useRef<number | null>(null);

  useEffect(() => {
    fetch("/api/payments/public-config", { cache: "no-store" })
      .then((res) => res.json())
      .then((cfg) => {
        if (cfg?.provider === "stripe") setProvider("stripe");
        else setProvider("codi");
      })
      .catch(() => setProvider("codi"));
  }, []);

  useEffect(() => {
    const loadSale = async () => {
      try {
        const res = await fetch(`/api/sales/${saleId}`);
        const data = await res.json();

        if (!res.ok) {
          if (res.status === 401) {
            router.replace(
              `/register?redirect=${encodeURIComponent(`/checkout/${saleId}`)}`
            );
            return;
          }
          setError(data.error || "Venta no encontrada");
          return;
        }

        if (data.data?.status === "COMPLETED") {
          const buyerEmail = data.data?.buyerEmail || "";
          const params = new URLSearchParams({ saleId });
          if (buyerEmail) params.set("email", buyerEmail);
          router.push(`/pago-exitoso?${params.toString()}`);
          return;
        }

        if (
          data.data?.approvalStatus === "PENDING" &&
          data.data?.providerStatus === "requires_capture"
        ) {
          setSale({ ...data.data, awaitingApproval: true });
          return;
        }

        setSale(data.data);
      } catch {
        setError("Error al cargar la venta");
      } finally {
        setIsLoading(false);
      }
    };

    loadSale();
  }, [saleId, router]);

  useEffect(() => {
    if (!saleId) return;
    if (pollTimerRef.current) window.clearInterval(pollTimerRef.current);

    pollTimerRef.current = window.setInterval(async () => {
      try {
        const res = await fetch(`/api/sales/${saleId}`, { cache: "no-store" });
        const data = await res.json();
        if (res.ok && data?.data?.status === "COMPLETED") {
          const buyerEmail = data.data?.buyerEmail || "";
          const params = new URLSearchParams({ saleId });
          if (buyerEmail) params.set("email", buyerEmail);
          router.push(`/pago-exitoso?${params.toString()}`);
        }
      } catch {
        // ignore polling errors
      }
    }, 4000);

    return () => {
      if (pollTimerRef.current) window.clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
    };
  }, [saleId, router]);

  if (isLoading) {
    return (
      <div className="min-h-screen nocturna-bg-main flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-2 border-white/30 border-t-white rounded-full animate-spin mx-auto mb-4" />
          <p className="text-white/70">Cargando checkout...</p>
        </div>
      </div>
    );
  }

  if (error || !sale) {
    return (
      <div className="min-h-screen nocturna-bg-main flex items-center justify-center p-4">
        <div className="text-center max-w-md">
          <h1 className="text-2xl font-bold text-white mb-4">
            {error || "Venta no encontrada"}
          </h1>
          <Link
            href="/"
            className="inline-block px-6 py-3 rounded-lg bg-white text-black font-medium hover:bg-white/90"
          >
            Volver al inicio
          </Link>
        </div>
      </div>
    );
  }

  const totalPesos = Number(sale.total);
  const eventName = sale.event?.name || "Evento Nocturna";

  if (sale.awaitingApproval) {
    return (
      <div className="min-h-screen nocturna-bg-main flex items-center justify-center p-4">
        <div className="nocturna-card max-w-md w-full p-8 text-center">
          <h1 className="text-2xl font-bold text-white mb-3">
            Pendiente de aprobación
          </h1>
          <p className="text-white/70 mb-6">
            Tu pago fue autorizado. El organizador revisará tu compra y recibirás
            tus boletos por email cuando sea aprobada.
          </p>
          <Link
            href="/"
            className="inline-block px-6 py-3 rounded-lg bg-white text-black font-medium hover:bg-white/90"
          >
            Volver al inicio
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen nocturna-bg-main">
      <header className="border-b border-white/10 py-6 px-4 sm:px-6">
        <div className="max-w-2xl mx-auto flex justify-between items-center">
          <Link
            href="/"
            className="text-white/80 hover:text-white text-sm font-medium uppercase tracking-wider"
          >
            ← NOCTURNA
          </Link>
          <span className="text-white/60 text-sm">{provider === "codi" ? "Pago con CoDi" : "Pago seguro con Stripe"}</span>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 sm:px-6 py-12">
        <h1 className="text-2xl md:text-3xl font-bold text-white mb-2 uppercase tracking-wider">
          Completar pago
        </h1>
        <p className="text-white/60 mb-8">
          {provider === "codi"
            ? "Paga con CoDi desde la app de tu banco. El dinero llega directo al organizador."
            : "Usa Apple Pay o ingresa los datos de tu tarjeta para finalizar la compra"}
        </p>

        <div className="nocturna-card p-6 sm:p-8">
          {provider === "codi" ? (
            <CodiCheckout
              saleId={saleId}
              amountInPesos={totalPesos}
              eventName={eventName}
              subtotalPesos={Number(sale.subtotal)}
              serviceFeePesos={Number(sale.tax)}
            />
          ) : (
            <StripeCheckoutForm
              saleId={saleId}
              amountInPesos={totalPesos}
              buyerEmail={sale.buyerEmail}
              buyerName={sale.buyerName}
              buyerPhone={sale.buyerPhone || undefined}
              eventName={eventName}
            />
          )}
        </div>

        <DigitalTicketsNote className="mt-6" />

        <p className="text-white/50 text-xs text-center mt-6">
          {provider === "codi"
            ? "Pagas con CoDi a la cuenta del organizador. Nocturna no retiene tu dinero. El cargo por servicio se liquida después, entre el organizador y Nocturna."
            : "Tu información está protegida. Nocturna utiliza Stripe para procesar pagos de forma segura."}
        </p>
      </main>
    </div>
  );
}
