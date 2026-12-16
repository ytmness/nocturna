"use client";

import { useEffect, useState } from "react";
import {
  LayoutDashboard,
  Calendar,
  MapPin,
  Building2,
  UserCog,
  ImageIcon,
  Link2,
  Mail,
  TrendingUp,
  Percent,
  Database,
  Users,
  X,
  ClipboardCheck,
  Megaphone,
  Handshake,
  UsersRound,
  type LucideIcon,
} from "lucide-react";

export type AdminSection =
  | "overview"
  | "eventos"
  | "organizadores"
  | "equipo"
  | "venues"
  | "galeria"
  | "invites"
  | "guestlist"
  | "aprobaciones"
  | "contacto"
  | "blasts"
  | "promoters"
  | "comisiones"
  | "ingresos"
  | "sql"
  | "clientes";

type NavItem = {
  id: AdminSection;
  label: string;
  icon: LucideIcon;
  danger?: boolean;
};

type NavGroup = {
  id: string;
  label: string | null;
  items: NavItem[];
};

export const ADMIN_NAV: NavGroup[] = [
  {
    id: "home",
    label: null,
    items: [{ id: "overview", label: "Resumen", icon: LayoutDashboard }],
  },
  {
    id: "events",
    label: "Eventos",
    items: [
      { id: "eventos", label: "Eventos", icon: Calendar },
      { id: "venues", label: "Venues", icon: MapPin },
    ],
  },
  {
    id: "people",
    label: "Personas",
    items: [
      { id: "organizadores", label: "Organizadores", icon: Building2 },
      { id: "equipo", label: "Equipo", icon: UserCog },
      { id: "clientes", label: "Clientes", icon: Users },
    ],
  },
  {
    id: "marketing",
    label: "Marketing",
    items: [
      { id: "galeria", label: "Galería", icon: ImageIcon },
      { id: "invites", label: "Invitaciones de mesa", icon: Link2 },
      { id: "guestlist", label: "Lista de invitados", icon: UsersRound },
      { id: "blasts", label: "Blasts", icon: Megaphone },
      { id: "promoters", label: "Promoters", icon: Handshake },
      { id: "aprobaciones", label: "Aprobaciones", icon: ClipboardCheck },
      { id: "contacto", label: "Contacto", icon: Mail },
    ],
  },
  {
    id: "finance",
    label: "Finanzas",
    items: [
      { id: "ingresos", label: "Ingresos", icon: TrendingUp },
      { id: "comisiones", label: "Comisiones", icon: Percent },
    ],
  },
  {
    id: "advanced",
    label: "Avanzado",
    items: [
      { id: "sql", label: "SQL Editor", icon: Database, danger: true },
    ],
  },
];

export const ADMIN_SECTION_META: Record<
  AdminSection,
  { title: string; description: string }
> = {
  overview: {
    title: "Resumen",
    description: "Pulso de la plataforma y asuntos que requieren tu atención.",
  },
  eventos: {
    title: "Eventos",
    description: "Crea, publica, destaca y administra todos los eventos.",
  },
  venues: {
    title: "Venues",
    description: "Venues y direcciones reutilizables para crear eventos.",
  },
  organizadores: {
    title: "Organizadores",
    description: "Organizadores del marketplace, estado de Stripe y sus eventos.",
  },
  clientes: {
    title: "Clientes",
    description: "Directorio de compradores. Filtra por evento y descarga esa vista en Excel.",
  },
  equipo: {
    title: "Equipo",
    description: "Roles de staff para escanear, vender y supervisar.",
  },
  galeria: {
    title: "Galería",
    description:
      "En la página pública las secciones van con lo más nuevo arriba. Sube archivos o agrega por URL.",
  },
  invites: {
    title: "Invitaciones de mesa",
    description:
      "Genera links de pago por asiento con evento, mesa, precio total y número de invitados.",
  },
  guestlist: {
    title: "Lista de invitados",
    description: "Cortesías y accesos gratuitos con link de canje.",
  },
  aprobaciones: {
    title: "Aprobaciones pendientes",
    description:
      "Revisa el perfil de cada comprador y aprueba para capturar el pago — o rechaza sin cobrar.",
  },
  contacto: {
    title: "Contacto",
    description: "Personas que enviaron el formulario de contacto en la página de inicio.",
  },
  blasts: {
    title: "Blasts",
    description:
      "Campañas de SMS, push y correo a compradores previos de un evento, con links de tracking.",
  },
  promoters: {
    title: "Promoters",
    description:
      "Links de tracking, atribución de clics y comisión de ventas para promoters del evento.",
  },
  ingresos: {
    title: "Ingresos",
    description:
      "Ganancias de Nocturna por comisión y cargos de servicio configurados, por evento y organizador.",
  },
  comisiones: {
    title: "Comisiones",
    description:
      "Configura tasas globales, por organizador o por evento. Resolución: evento → organizador → global.",
  },
  sql: {
    title: "SQL Editor",
    description: "Consultas directas a la base de datos. Úsalo con cuidado: los cambios son inmediatos.",
  },
};

interface AdminSidebarProps {
  activeSection: AdminSection;
  onSelect: (section: AdminSection) => void;
  mobileOpen: boolean;
  onMobileClose: () => void;
}

function NavList({
  activeSection,
  onSelect,
  markForTour,
}: {
  activeSection: AdminSection;
  onSelect: (section: AdminSection) => void;
  markForTour?: boolean;
}) {
  return (
    <nav
      className="space-y-5"
      data-tour={markForTour ? "admin-sidebar" : undefined}
      aria-label="Secciones de admin"
    >
      {ADMIN_NAV.map((group) => (
        <div key={group.id}>
          {group.label && (
            <p className="px-3 mb-1.5 text-[10px] font-medium uppercase tracking-[0.18em] text-white/40">
              {group.label}
            </p>
          )}
          <ul className="space-y-0.5">
            {group.items.map((item) => {
              const Icon = item.icon;
              const active = activeSection === item.id;
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => onSelect(item.id)}
                    className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium transition-colors text-left ${
                      active
                        ? item.danger
                          ? "bg-amber-500/15 text-amber-200 border border-amber-500/30"
                          : "bg-white text-black"
                        : item.danger
                          ? "text-amber-200/70 hover:text-amber-100 hover:bg-amber-500/10"
                          : "text-white/70 hover:text-white hover:bg-white/5"
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" aria-hidden />
                    {item.label}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

export function AdminSidebar({
  activeSection,
  onSelect,
  mobileOpen,
  onMobileClose,
}: AdminSidebarProps) {
  const [isDesktop, setIsDesktop] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const update = () => setIsDesktop(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  const handleSelect = (section: AdminSection) => {
    onSelect(section);
    onMobileClose();
  };

  return (
    <>
      {/* Desktop */}
      <aside className="hidden lg:block w-64 shrink-0">
        <div className="liquid-glass rounded-2xl p-4 sticky top-24">
          <NavList
            activeSection={activeSection}
            onSelect={handleSelect}
            markForTour={isDesktop}
          />
        </div>
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-[80] flex lg:hidden"
          role="presentation"
        >
          <button
            type="button"
            className="absolute inset-0 bg-black/60"
            aria-label="Cerrar menú"
            onClick={onMobileClose}
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Navegación de admin"
            className="relative w-[min(18rem,85vw)] h-full bg-[#0A0A0A] border-r border-white/10 overflow-y-auto overscroll-contain shadow-2xl p-4 pt-[max(1.25rem,env(safe-area-inset-top))]"
          >
            <div className="flex items-center justify-between mb-5">
              <p className="text-xs font-medium uppercase tracking-[0.18em] text-white/50">
                Menu
              </p>
              <button
                type="button"
                onClick={onMobileClose}
                className="nocturna-nav-link p-2 text-white/70 hover:text-white"
                aria-label="Cerrar menú"
              >
                <X className="w-5 h-5" aria-hidden />
              </button>
            </div>
            <NavList
              activeSection={activeSection}
              onSelect={handleSelect}
              markForTour={!isDesktop}
            />
          </div>
        </div>
      )}
    </>
  );
}
