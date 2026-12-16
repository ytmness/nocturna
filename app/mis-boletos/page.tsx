"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Ticket, Calendar, MapPin, User, ArrowLeft, Download, QrCode, Wine, Lock } from "lucide-react";
import { BARRA_COPY } from "@/lib/copy/barra";
import { toast } from "sonner";
import { QRCodeSVG } from "qrcode.react";
import { formatEventCalendarDate } from "@/lib/utils";
import { SiteHeader, type SessionUser } from "@/components/layout/SiteHeader";
import { AddToWalletButton } from "@/components/tickets/AddToWalletButton";
import { AddToGoogleWalletButton } from "@/components/tickets/AddToGoogleWalletButton";

interface TicketData {
  id: string;
  ticketNumber: string;
  qrCode: string;
  status: string;
  tableNumber: string | null;
  seatNumber: number | null;
  pdfUrl: string | null;
  createdAt: string;
  event: {
    id: string;
    name: string;
    artist: string;
    venue: string;
    eventDate: string;
    eventTime: string;
    imageUrl: string | null;
    showQR?: boolean;
  };
  ticketType: {
    id: string;
    name: string;
    category: string;
    price: number;
  };
  sale: {
    id: string;
    total: number;
    buyerName: string;
    buyerEmail: string;
    createdAt: string;
  };
  barEnabled?: boolean;
  barUnlocked?: boolean;
  barReason?: string | null;
}

export default function MisBoletosPage() {
  const router = useRouter();
  const [tickets, setTickets] = useState<TicketData[]>([]);
  const [walletPassEnabled, setWalletPassEnabled] = useState(false);
  const [googleWalletEnabled, setGoogleWalletEnabled] = useState(false);
  const [memberships, setMemberships] = useState<
    Array<{
      id: string;
      organization: { name: string; slug: string };
      plan: { name: string };
    }>
  >([]);
  const [isLoading, setIsLoading] = useState(true);
  const [authRequired, setAuthRequired] = useState(false);
  const [user, setUser] = useState<SessionUser | null>(null);

  const handleUserChange = useCallback((sessionUser: SessionUser | null) => {
    setUser(sessionUser);
  }, []);

  useEffect(() => {
    const loadTickets = async () => {
      try {
        setIsLoading(true);
        const sessionResponse = await fetch("/api/auth/session", { credentials: "include" });
        const sessionData = await sessionResponse.json();

        if (!sessionData.user) {
          setAuthRequired(true);
          toast.error("Debes iniciar sesión");
          router.push("/login");
          return;
        }

        setUser(sessionData.user);

        const response = await fetch("/api/tickets/my-tickets");
        const data = await response.json();

        if (data.success && data.data) {
          setTickets(data.data.tickets || []);
          setWalletPassEnabled(Boolean(data.data.walletPassEnabled));
          setGoogleWalletEnabled(Boolean(data.data.googleWalletEnabled));
        } else {
          toast.error(data.error || "No se pudieron cargar los boletos");
        }

        const memRes = await fetch("/api/memberships/me", {
          credentials: "include",
        });
        if (memRes.ok) {
          const memJson = await memRes.json();
          setMemberships(memJson.data || []);
        }
      } catch (error) {
        console.error("Error loading tickets:", error);
        toast.error("No se pudieron cargar tus boletos");
      } finally {
        setIsLoading(false);
      }
    };

    loadTickets();
  }, [router]);

  const getStatusText = (status: string) => {
    switch (status) {
      case "VALID":
        return "Válido";
      case "USED":
        return "Usado";
      case "CANCELLED":
        return "Cancelado";
      default:
        return status;
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen nocturna-bg-main">
        <SiteHeader eventsHref="/" onUserChange={handleUserChange} />
        <main className="nocturna-page-under-header w-full pb-8">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center py-20">
              <div className="w-16 h-16 border-4 border-white/50 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
              <p className="nocturna-text-body text-xl">Cargando tus boletos…</p>
            </div>
          </div>
        </main>
      </div>
    );
  }

  if (authRequired) {
    return (
      <div className="min-h-screen nocturna-bg-main">
        <SiteHeader eventsHref="/" onUserChange={handleUserChange} />
        <main className="nocturna-page-under-header w-full pb-8">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center py-20">
              <h1 className="nocturna-display text-2xl sm:text-3xl text-white mb-3 uppercase tracking-wider">
                Debes iniciar sesión
              </h1>
              <p className="nocturna-text-body text-white/60 mb-8">
                Redirigiendo al inicio de sesión…
              </p>
              <button
                type="button"
                onClick={() => router.push("/login")}
                className="nocturna-btn px-8 py-3.5"
              >
                Iniciar sesión
              </button>
            </div>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen nocturna-bg-main overflow-x-hidden">
      <SiteHeader eventsHref="/" onUserChange={handleUserChange} />

      <main className="nocturna-page-under-header w-full pb-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-8">
            <button
              type="button"
              onClick={() => router.push("/")}
              className="nocturna-nav-link relative z-0 inline-flex items-center gap-2 mb-6"
            >
              <ArrowLeft className="w-4 h-4" />
              Volver a eventos
            </button>

            <div className="flex items-center justify-between">
              <div>
                <h1 className="nocturna-display text-3xl sm:text-4xl mb-2 uppercase tracking-wider">
                  Mis boletos
                </h1>
                {user && (
                  <p className="nocturna-text-body">
                    {user.name} • {user.email}
                  </p>
                )}
                {memberships.length > 0 && (
                  <p className="text-white/50 text-sm mt-2">
                    Membresías:{" "}
                    {memberships
                      .map(
                        (m) =>
                          `${m.organization.name} (${m.plan.name})`
                      )
                      .join(" · ")}
                  </p>
                )}
              </div>
            </div>
          </div>

          {tickets.length === 0 ? (
            <div className="nocturna-card p-12 text-center">
              <div className="w-20 h-20 border-2 border-white/30 rounded-full flex items-center justify-center mx-auto mb-6">
                <Ticket className="w-10 h-10 text-white" />
              </div>
              <h3 className="nocturna-title-secondary text-2xl mb-3 uppercase">
                Aún no tienes boletos
              </h3>
              <p className="nocturna-text-body mb-6">
                Compra boletos para tus eventos favoritos
              </p>
              <p className="nocturna-text-body text-sm text-white/60 mb-6 max-w-md mx-auto">
                ¿Acabas de pagar? Cierra sesión y vuelve a entrar con el <strong>mismo correo</strong> que usaste en el checkout. Los boletos quedan ligados a esa dirección.
              </p>
              <button
                type="button"
                onClick={() => router.push("/")}
                className="nocturna-btn px-8 py-3.5"
              >
                Ver eventos
              </button>
            </div>
          ) : (
            <div className="space-y-6">
              {tickets.map((ticket) => (
                <div
                  key={ticket.id}
                  className="nocturna-card p-6"
                >
                  <div className="flex flex-col md:flex-row gap-6">
                    {ticket.event.imageUrl && (
                      <div className="md:w-48 flex-shrink-0">
                        <img
                          src={ticket.event.imageUrl}
                          alt={ticket.event.name}
                          className="w-full h-48 object-cover rounded-lg"
                        />
                      </div>
                    )}

                    <div className="flex-1">
                      <div className="flex items-start justify-between mb-4">
                        <div>
                          <h3 className="nocturna-title-secondary text-2xl mb-2 uppercase">
                            {ticket.event.name}
                          </h3>
                          <p className="nocturna-text-body mb-1">
                            {ticket.event.artist}
                          </p>
                        </div>
                        <span
                          className={`px-3 py-1 rounded-full text-sm font-medium ${
                            ticket.status === "VALID"
                              ? "text-green-400 bg-green-400/20"
                              : ticket.status === "USED"
                              ? "text-yellow-400 bg-yellow-400/20"
                              : "text-red-400 bg-red-400/20"
                          }`}
                        >
                          {getStatusText(ticket.status)}
                        </span>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                        <div className="flex items-center gap-2 nocturna-text-body">
                          <Calendar className="w-5 h-5 text-white/80" />
                          <span>
                            {formatEventCalendarDate(ticket.event.eventDate)} •{" "}
                            {ticket.event.eventTime}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 nocturna-text-body">
                          <MapPin className="w-5 h-5 text-white/80" />
                          <span>{ticket.event.venue}</span>
                        </div>
                        <div className="flex items-center gap-2 nocturna-text-body">
                          <Ticket className="w-5 h-5 text-white/80" />
                          <span>
                            {ticket.ticketType.name} ({ticket.ticketType.category})
                          </span>
                        </div>
                        {ticket.tableNumber && (
                          <div className="flex items-center gap-2 nocturna-text-body">
                            <User className="w-5 h-5 text-white/80" />
                            <span>
                              {ticket.tableNumber}
                              {ticket.seatNumber && ` • Asiento ${ticket.seatNumber}`}
                            </span>
                          </div>
                        )}
                      </div>

                      {(ticket.barEnabled != null ||
                        ticket.barUnlocked != null) && (
                        <div className="mb-4 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3">
                          {ticket.barEnabled === false ? (
                            <p className="text-white/50 text-sm">
                              {BARRA_COPY.barEnabledOff}
                            </p>
                          ) : ticket.barUnlocked ? (
                            <button
                              type="button"
                              onClick={() =>
                                router.push(
                                  `/barra/${ticket.event.id}?ticket=${encodeURIComponent(ticket.id)}`
                                )
                              }
                              className="nocturna-btn w-full sm:w-auto px-6 py-3 text-sm inline-flex items-center justify-center gap-2"
                            >
                              <Wine className="w-4 h-4" />
                              {BARRA_COPY.openBar}
                            </button>
                          ) : (
                            <div className="flex items-start gap-3 text-sm text-white/60">
                              <Lock className="w-4 h-4 shrink-0 mt-0.5 text-white/40" />
                              <p className="leading-relaxed">
                                {ticket.barReason || BARRA_COPY.unlockHint}
                              </p>
                            </div>
                          )}
                        </div>
                      )}

                      <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-white/10">
                        <div>
                          <p className="nocturna-text-body text-sm">Número de boleto</p>
                          <p className="text-white font-bold text-lg">
                            {ticket.ticketNumber}
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-3">
                          {ticket.status !== "CANCELLED" && (
                            <>
                              <AddToWalletButton
                                ticketId={ticket.id}
                                enabled={walletPassEnabled}
                              />
                              <AddToGoogleWalletButton
                                ticketId={ticket.id}
                                enabled={googleWalletEnabled}
                              />
                            </>
                          )}
                          {ticket.pdfUrl && (
                            <button
                              type="button"
                              onClick={() => window.open(ticket.pdfUrl!, "_blank")}
                              className="nocturna-btn px-6 py-3 text-sm"
                            >
                              <Download className="w-4 h-4 mr-2 inline" />
                              Descargar PDF
                            </button>
                          )}
                        </div>
                      </div>

                      {ticket.status !== "CANCELLED" &&
                        ticket.event.showQR !== false &&
                        ticket.qrCode &&
                        ticket.qrCode !== "TEMP" && (
                        <div className="mt-6 pt-6 border-t border-white/10">
                          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                            <div className="flex-1">
                              <div className="flex items-center gap-2 mb-2">
                                <QrCode className="w-5 h-5 text-white/80" />
                                <p className="nocturna-title-secondary">Código QR de acceso</p>
                              </div>
                              <p className="nocturna-text-body text-sm">
                                Muestra este código QR en la entrada del evento para validar tu boleto
                              </p>
                            </div>
                            <div className="liquid-glass rounded-xl border border-white/10 bg-[#141414]/80 p-3 sm:p-4">
                              <div className="bg-white p-3 rounded-md inline-block">
                                <QRCodeSVG
                                  value={JSON.stringify({
                                    ticketId: ticket.id,
                                    qrHash: ticket.qrCode,
                                    timestamp: Date.now()
                                  })}
                                  size={180}
                                  level="H"
                                  includeMargin={true}
                                />
                              </div>
                              <p className="text-center text-xs text-white/50 mt-2.5 font-mono tracking-wide">
                                {ticket.ticketNumber}
                              </p>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
