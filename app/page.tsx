"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Calendar, MapPin } from "lucide-react";
import { toast } from "sonner";
import { Cart } from "@/components/eventos/Cart";
import { CartItem, Concert } from "@/components/eventos/types";
import { EventCardZamna } from "@/components/eventos/EventCardZamna";
import { GalleryEventCardZamna } from "@/components/eventos/GalleryEventCardZamna";
import { UpcomingEventsCarousel } from "@/components/eventos/UpcomingEventsCarousel";
import { CarouselPosterSettingsProvider } from "@/components/eventos/carousel-poster-settings";
import { BrandPresenceCarousel } from "@/components/BrandPresenceCarousel";
import { ContactForm } from "@/components/ContactForm";
import { GALLERY_EVENTS } from "@/lib/gallery-events";
import { RevealSection } from "@/components/RevealSection";
import {
  formatEventCalendarDate,
  isEventPastByCalendar,
} from "@/lib/utils";
import {
  SiteHeader,
  type SessionUser,
} from "@/components/layout/SiteHeader";
import { effectiveTicketPriceAt } from "@/lib/ticket-pricing";
import { isSalesOpen } from "@/lib/ticket-sales-window";
import { ProductTour } from "@/components/onboarding/ProductTour";
import { useClientTour } from "@/components/onboarding/useClientTour";
import { sanitizeRedirectPath } from "@/lib/auth/redirect-path";
import { CLIENT_TOUR } from "@/components/onboarding/tours";
import { NOCTURNA_PLACEHOLDER_IMAGE_PATH } from "@/lib/brand";
import { HeroVideo } from "@/components/landing/HeroVideo";
import { HeroWordmark } from "@/components/landing/HeroWordmark";
import { LandingBarPitch } from "@/components/marketing/LandingBarPitch";
import { SiteFooter } from "@/components/marketing/SiteFooter";
import { SectionAtmosphere } from "@/components/landing/SectionAtmosphere";

function convertEventToConcert(event: any): Concert {
  const formattedDate = formatEventCalendarDate(event.eventDate);

  const heroImage =
    event.imageUrl && !event.imageUrl.includes("unsplash")
      ? event.imageUrl
      : NOCTURNA_PLACEHOLDER_IMAGE_PATH;

  if (!event.ticketTypes || event.ticketTypes.length === 0) {
    return {
      id: event.id,
      artist: event.artist,
      tour: event.tour || "",
      date: formattedDate,
      time: event.eventTime,
      venue: event.venue,
      image: heroImage,
      imagePosX: event.imagePosX ?? 50,
      imagePosY: event.imagePosY ?? 50,
      imageZoom: event.imageZoom ?? 1,
      minPrice: 0,
      sections: [],
    };
  }

  const at = new Date();
  const eventWindow = {
    salesStartDate: event.salesStartDate,
    salesEndDate: event.salesEndDate,
  };
  const tierAvailable = (tt: any) => {
    if (tt.isHidden) return 0;
    if (tt.manualSoldOut) return 0;
    if (!isSalesOpen(eventWindow, tt, at)) return 0;
    return Math.max(0, tt.maxQuantity - (tt.soldQuantity || 0));
  };
  const eff = (tt: any) =>
    effectiveTicketPriceAt(Number(tt.price), tt.pricePhases, at);

  const publicTypes = (event.ticketTypes || []).filter(
    (tt: any) => !tt.isHidden && tt.kind !== "TABLE" && !tt.isTable
  );

  const purchasableTypes = publicTypes.filter(
    (tt: any) => tierAvailable(tt) > 0
  );

  const minPrice =
    purchasableTypes.length > 0
      ? Math.min(...purchasableTypes.map((tt: any) => eff(tt)))
      : publicTypes.length > 0
        ? Math.min(...publicTypes.map((tt: any) => eff(tt)))
        : 0;

  const generalTypes = publicTypes.filter(
    (tt: any) => tt.category === "GENERAL"
  );
  const preferenteTypes = publicTypes.filter(
    (tt: any) =>
      tt.category === "PREFERENTE" &&
      (tt.name.toLowerCase().includes("a") ||
        tt.name.toLowerCase().includes("b"))
  );
  const vipTypes = publicTypes.filter(
    (tt: any) => tt.category === "VIP"
  );
  const otherTypes = publicTypes.filter(
    (tt: any) =>
      tt.category !== "GENERAL" &&
      tt.category !== "VIP" &&
      !(
        tt.category === "PREFERENTE" &&
        (tt.name.toLowerCase().includes("a") ||
          tt.name.toLowerCase().includes("b"))
      )
  );

  const sections: any[] = [];

  generalTypes.forEach((tt: any) => {
    sections.push({
      id: tt.id,
      name: tt.name,
      description: tt.description || "",
      price: eff(tt),
      available: tierAvailable(tt),
    });
  });

  if (preferenteTypes.length > 0) {
    const totalPreferenteQuantity = preferenteTypes.reduce(
      (sum: number, tt: any) => sum + tierAvailable(tt),
      0
    );
    const preferentePrice = preferenteTypes[0] ? eff(preferenteTypes[0]) : 0;
    const preferenteDescription =
      preferenteTypes[0]?.description ||
      "Asientos numerados, excelente vista";

    sections.push({
      id: `preferente-combined-${event.id}`,
      name: "Preferente A y B",
      description: preferenteDescription,
      price: Number(preferentePrice),
      available: totalPreferenteQuantity,
    });
  }

  vipTypes.forEach((tt: any) => {
    sections.push({
      id: tt.id,
      name: tt.name,
      description: tt.description || "",
      price: eff(tt),
      available: tierAvailable(tt),
    });
  });

  otherTypes.forEach((tt: any) => {
    sections.push({
      id: tt.id,
      name: tt.name,
      description: tt.description || "",
      price: eff(tt),
      available: tierAvailable(tt),
    });
  });

  return {
    id: event.id,
    artist: event.artist,
    tour: event.tour || "",
    date: formattedDate,
    time: event.eventTime,
    venue: event.venue,
    image: heroImage,
    imagePosX: event.imagePosX ?? 50,
    imagePosY: event.imagePosY ?? 50,
    imageZoom: event.imageZoom ?? 1,
    minPrice,
    sections,
    eventDate: event.eventDate,
  };
}

export default function HomePage() {
  const router = useRouter();
  const [concerts, setConcerts] = useState<Concert[]>([]);
  const [activeConcerts, setActiveConcerts] = useState<Concert[]>([]);
  const [pastConcerts, setPastConcerts] = useState<Concert[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showLoader, setShowLoader] = useState(false);

  // Respaldo: si el login OAuth perdió el callbackUrl y caímos en la home,
  // regresar a la página pendiente (p. ej. pagar mesa).
  useEffect(() => {
    let pending: string | null = null;
    try {
      pending = sessionStorage.getItem("nocturna-post-login-redirect");
      if (pending) sessionStorage.removeItem("nocturna-post-login-redirect");
    } catch {
      return;
    }
    if (!pending) return;
    const safe = sanitizeRedirectPath(pending);
    if (safe && safe !== "/") window.location.replace(safe);
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    // Marcar solo al completar el timeout: en Strict Mode el cleanup
    // cancela el timer; si el flag se setea antes, el remount se salta
    // el loader y queda showLoader=true para siempre.
    if (sessionStorage.getItem("nocturna-loaded")) {
      setShowLoader(false);
      return;
    }
    setShowLoader(true);
    const t = setTimeout(() => {
      sessionStorage.setItem("nocturna-loaded", "1");
      setShowLoader(false);
    }, 1200);
    return () => clearTimeout(t);
  }, []);
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [showCart, setShowCart] = useState(false);
  const [sessionUser, setSessionUser] = useState<SessionUser | null>(null);
  const [sessionReady, setSessionReady] = useState(false);
  const clientTour = useClientTour(sessionUser, sessionReady);
  useEffect(() => {
    const loadEvents = async () => {
      try {
        setIsLoading(true);
        // Traer todos: activo (para hero) + pasados (para sección eventos)
        const response = await fetch("/api/events");
        const data = await response.json();

        if (data.success && data.data) {
          const published = data.data.filter(
            (e: any) =>
              e.status === "PUBLISHED" &&
              e.ticketTypes &&
              e.ticketTypes.length > 0
          );

          // Próximo = publicado, activo y con fecha de hoy o futura.
          // Lo que ya pasó sale de "Next event" aunque siga marcado activo.
          const upcomingEvents = published.filter(
            (e: any) => e.isActive && !isEventPastByCalendar(e.eventDate)
          );
          const activeConverted = upcomingEvents
            .sort((a: any, b: any) => {
              if (a.isFeatured !== b.isFeatured) return a.isFeatured ? -1 : 1;
              return new Date(a.eventDate).getTime() - new Date(b.eventDate).getTime();
            })
            .map(convertEventToConcert);

          // Pasados = publicados cuya fecha ya pasó. Borradores y ocultos no entran.
          const pastEvents = published.filter((e: any) =>
            isEventPastByCalendar(e.eventDate)
          );
          const pastConverted = pastEvents
            .sort(
              (a: any, b: any) =>
                new Date(b.eventDate).getTime() - new Date(a.eventDate).getTime()
            )
            .map(convertEventToConcert);

          setConcerts(activeConverted.concat(pastConverted));
          setActiveConcerts(activeConverted);
          setPastConcerts(pastConverted);
        }
      } catch (error) {
        console.error("Error al cargar eventos:", error);
      } finally {
        setIsLoading(false);
      }
    };

    loadEvents();
  }, []);

  const handleSelectConcert = async (concert: Concert) => {
    try {
      const response = await fetch(`/api/events/${concert.id}`);
      const data = await response.json();

      if (data.success && data.data) {
        router.push(`/eventos/${concert.id}`);
      } else {
        toast.error("No se pudo cargar la información del evento");
      }
    } catch (error) {
      console.error("Error verifying event:", error);
      toast.error("No se pudo verificar el evento");
    }
  };

  const handleRemoveItem = (index: number) => {
    setCartItems((prev) => prev.filter((_, i) => i !== index));
  };

  const handleCheckout = () => {
    const total = cartItems.reduce(
      (sum, item) => sum + item.price * item.quantity,
      0
    );
    alert(
      "El pago estará disponible pronto. Total: $" +
        total.toLocaleString() +
        " MXN"
    );
  };

  if (isLoading) {
    return (
      <div className="min-h-screen nocturna-bg-main flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-2 border-white/30 border-t-white rounded-full animate-spin mx-auto mb-4" aria-hidden />
          <p className="text-white/70 text-xl">Cargando eventos…</p>
        </div>
      </div>
    );
  }

  const nextEvent = activeConcerts.length > 0 ? activeConcerts[0] : null;

  return (
    <div className="min-h-screen nocturna-bg-main">
      {/* Loader entrada - una vez por sesión */}
      {showLoader && (
        <div className="fixed inset-0 z-[100] bg-[#05040A] flex items-center justify-center" role="status" aria-live="polite">
          <p className="font-serif text-[#F3EDE0] text-lg uppercase tracking-[0.5em]">
            NOCTURNA
          </p>
        </div>
      )}
      {/* 1. HERO CINEMÁTICO — luz líquida (mismo fondo que login) */}
      <section
        id="hero"
        className="relative w-full min-h-screen flex flex-col items-center justify-center overflow-hidden nocturna-hero"
      >
        <HeroVideo />
        <SiteHeader
          eventsHref="#eventos"
          onUserChange={(user) => {
            setSessionUser(user);
            setSessionReady(true);
          }}
        />

        <div className="relative z-20 w-full max-w-4xl mx-auto px-4 text-center pb-28 sm:pb-32">
          <HeroWordmark />

          <div className="mt-8 sm:mt-10 flex flex-col items-center gap-4">
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              <a
                href="#eventos"
                data-tour="client-view-events"
                className="nocturna-btn-outline px-8 sm:px-10 py-3.5 text-sm sm:text-base inline-flex items-center gap-2"
              >
                Ver eventos
              </a>
              <a
                href="https://canva.link/mldu15lsleaccbb"
                target="_blank"
                rel="noopener noreferrer"
                className="nocturna-btn-outline px-8 sm:px-10 py-3.5 text-sm sm:text-base inline-flex items-center gap-2"
              >
                Ver presentación
              </a>
            </div>
            {sessionReady && sessionUser ? (
              <button
                type="button"
                onClick={() => router.push("/mis-boletos")}
                className="nocturna-nav-link text-sm uppercase tracking-[0.2em] text-[#F3EDE0]/70 hover:text-[#F3EDE0] underline-offset-4 hover:underline"
              >
                Mis boletos
              </button>
            ) : sessionReady ? (
              <button
                type="button"
                onClick={() => router.push("/register")}
                className="nocturna-nav-link text-sm uppercase tracking-[0.2em] text-[#F3EDE0]/70 hover:text-[#F3EDE0] underline-offset-4 hover:underline"
              >
                Crear cuenta gratis
              </button>
            ) : null}
          </div>
        </div>

        {/* Next event bar — sole bottom edge element */}
        {nextEvent && (
          <div className="absolute bottom-0 left-0 right-0 z-20 border-t border-[#C9A96E]/20 bg-black/65 backdrop-blur-xl">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-12 py-4 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-6 text-[#F3EDE0] text-center sm:text-left min-w-0">
                <span className="nocturna-eyebrow shrink-0">Próximo evento</span>
                <span className="font-serif text-lg md:text-xl tracking-wide truncate text-[#F3EDE0]">
                  {nextEvent.artist}
                </span>
                <span className="flex items-center justify-center sm:justify-start gap-4 text-[#F3EDE0]/60 text-sm">
                  <span className="flex items-center gap-1.5 truncate">
                    <MapPin className="w-3.5 h-3.5 shrink-0" aria-hidden />
                    {nextEvent.venue}
                  </span>
                  <span className="flex items-center gap-1.5 shrink-0">
                    <Calendar className="w-3.5 h-3.5" aria-hidden />
                    {nextEvent.date}
                  </span>
                </span>
              </div>
              <button
                type="button"
                onClick={() => handleSelectConcert(nextEvent)}
                className="nocturna-btn-outline shrink-0 px-6 py-2.5 text-sm"
              >
                Comprar boletos
              </button>
            </div>
          </div>
        )}
      </section>

      <LandingBarPitch />

      {/* 2. UPCOMING EVENTS */}
      <RevealSection>
        <SectionAtmosphere
          id="eventos"
          imageSrc="/landing/v4/section-carousel-bg.webp"
          className="py-28 sm:py-36 lg:py-44 px-4 sm:px-6 lg:px-8 overflow-x-hidden scroll-mt-8"
          overlayOpacity={0.8}
        >
          <div className="max-w-7xl mx-auto" data-tour="client-events">
            <h2 className="nocturna-display text-center mb-4">
              Próximos eventos
            </h2>
            <p className="nocturna-lede text-center mx-auto mb-16">
              Entra al sueño con nosotros.
            </p>

            <CarouselPosterSettingsProvider>
              {activeConcerts.length > 0 ? (
                <UpcomingEventsCarousel
                  standaloneSettingsProvider={false}
                  showPosterTuner={
                    sessionReady && sessionUser?.role === "ADMIN"
                  }
                >
                  {activeConcerts.map((concert, index) => (
                    <EventCardZamna
                      key={concert.id}
                      concert={concert}
                      isPast={
                        concert.eventDate
                          ? isEventPastByCalendar(concert.eventDate)
                          : false
                      }
                      isFeatured={index === 0}
                      carouselGlass
                      onSelect={() => handleSelectConcert(concert)}
                    />
                  ))}
                </UpcomingEventsCarousel>
              ) : concerts.length === 0 && GALLERY_EVENTS.length > 0 ? (
                <UpcomingEventsCarousel
                  standaloneSettingsProvider={false}
                  showPosterTuner={
                    sessionReady && sessionUser?.role === "ADMIN"
                  }
                >
                  {GALLERY_EVENTS.map((item) => (
                    <GalleryEventCardZamna
                      key={item.id}
                      event={item}
                      carouselGlass
                      onSelect={() => router.push(item.galleryUrl)}
                    />
                  ))}
                </UpcomingEventsCarousel>
              ) : (
                <p className="text-center text-white/60 py-12">
                  No hay eventos próximos por ahora
                </p>
              )}

              {pastConcerts.length > 0 && (
                <div className="mt-24">
                  <h2 className="nocturna-display text-center mb-4">
                    Eventos pasados
                  </h2>
                  <p className="nocturna-lede text-center mx-auto mb-16">
                    Eventos que ya sucedieron
                  </p>
                  <UpcomingEventsCarousel
                    standaloneSettingsProvider={false}
                    showPosterTuner={
                      sessionReady && sessionUser?.role === "ADMIN"
                    }
                  >
                    {pastConcerts.map((concert, index) => (
                      <EventCardZamna
                        key={concert.id}
                        concert={concert}
                        isPast
                        isFeatured={index === 0}
                        carouselGlass
                        onSelect={() =>
                          toast.info("Este evento ya pasó")
                        }
                      />
                    ))}
                  </UpcomingEventsCarousel>
                </div>
              )}
            </CarouselPosterSettingsProvider>
          </div>
        </SectionAtmosphere>
      </RevealSection>

      {/* 3. BRAND PRESENCE */}
      <BrandPresenceCarousel />

      {/* 4. CONTACT / JOIN */}
      <RevealSection>
        <section className="py-20 sm:py-28 lg:py-36 px-4 sm:px-6 lg:px-8 border-t border-[#C9A96E]/15">
          <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-center">
            <div className="text-center lg:text-left">
              <p className="nocturna-eyebrow mb-4">
                Eventos y promociones exclusivas
              </p>
              <h2 className="nocturna-display mb-6">
                Forma parte de Nocturna
              </h2>
              <p className="nocturna-lede mx-auto lg:mx-0 mb-8">
                {sessionReady && sessionUser
                  ? "Ya formas parte de Nocturna. Explora eventos o revisa tus boletos."
                  : "Únete a la comunidad y entérate de las mejores noches en vivo."}
              </p>
              {sessionReady && sessionUser ? (
                <div className="flex flex-col sm:flex-row gap-4 justify-center lg:justify-start">
                  <a href="#eventos" className="nocturna-btn-outline px-8 py-3.5 text-center text-sm">
                    Ver eventos
                  </a>
                  <button
                    type="button"
                    onClick={() => router.push("/mis-boletos")}
                    className="nocturna-btn-outline px-8 py-3.5 text-sm border-[#F3EDE0]/35 hover:border-[#C9A96E]"
                  >
                    Mis boletos
                  </button>
                </div>
              ) : sessionReady ? (
                <div className="flex flex-col sm:flex-row gap-4 justify-center lg:justify-start">
                  <button
                    type="button"
                    onClick={() => router.push("/register")}
                    className="nocturna-btn-outline px-8 py-3.5 text-sm"
                  >
                    Crear mi cuenta
                  </button>
                  <button
                    type="button"
                    onClick={() => router.push("/login")}
                    className="nocturna-btn-outline px-8 py-3.5 text-sm border-[#F3EDE0]/35 hover:border-[#C9A96E]"
                  >
                    Ya tengo cuenta
                  </button>
                </div>
              ) : null}
            </div>

            <div className="liquid-glass p-8 sm:p-10 rounded-2xl">
              <ContactForm />
            </div>
          </div>
        </section>
      </RevealSection>

      <SiteFooter />

      {showCart && (
        <Cart
          items={cartItems}
          onClose={() => setShowCart(false)}
          onRemoveItem={handleRemoveItem}
          onCheckout={handleCheckout}
        />
      )}

      <ProductTour
        steps={CLIENT_TOUR}
        open={clientTour.open && !isLoading && !showLoader}
        onClose={() => void clientTour.close()}
      />
    </div>
  );
}
