export type TourStep = {
  id: string;
  /** Matches data-tour="<target>" on the page. Omit for centered/bottom welcome. */
  target?: string;
  /** Used instead of target when viewport ≤ 1023px (drawer / hamburger layouts). */
  targetMobile?: string;
  title: string;
  body: string;
  /** Optional shorter copy when the phone uses a bottom sheet + alternate target. */
  bodyMobile?: string;
};

export const ADMIN_TOUR: TourStep[] = [
  {
    id: "welcome",
    title: "Bienvenido al panel de Admin",
    body: "Aquí controlas eventos, organizadores, staff e ingresos. Un recorrido corto te muestra las áreas principales.",
  },
  {
    id: "sidebar",
    target: "admin-sidebar",
    targetMobile: "admin-menu",
    title: "Navegación por grupos",
    body: "Las herramientas están organizadas por tarea: Eventos, Personas, Marketing, Finanzas y Avanzado. En el celular, abre el menú para llegar a cada sección.",
    bodyMobile:
      "Toca este botón de menú para abrir Eventos, Personas, Marketing, Finanzas y Avanzado en el celular.",
  },
  {
    id: "stats",
    target: "admin-stats",
    title: "Resumen inicial",
    body: "Llegas aquí primero. Estas tarjetas resumen eventos, boletos vendidos (incluidos los usados), usuarios activos, y pedidos y comisión del mes.",
  },
  {
    id: "new-event",
    target: "admin-new-event",
    title: "Crear un evento",
    body: "Inicia el asistente guiado cuando quieras. Definirás lo básico, horarios, tipos de boleto, cartel y luego revisarás antes de publicar.",
  },
  {
    id: "explore",
    title: "Explora desde la barra",
    body: "Abre Requiere atención o Acciones rápidas en Resumen, o elige cualquier grupo en la barra para gestionar organizadores, galería, invitaciones, ingresos y más.",
  },
];

export const ORGANIZER_TOUR: TourStep[] = [
  {
    id: "welcome",
    title: "Bienvenido, organizador",
    body: "Publica eventos bajo tu marca, administra venues y equipo, y conecta Stripe cuando estés listo para cobrar.",
  },
  {
    id: "orgs",
    target: "org-organizations",
    title: "Organizaciones",
    body: "Crea al menos una organización (tu marca). Los eventos se publican bajo una organización.",
  },
  {
    id: "venues",
    target: "org-venues",
    title: "Venues",
    body: "Guarda los venues que reutilizas para no volver a escribir la dirección cada vez.",
  },
  {
    id: "team",
    target: "org-team",
    title: "Roles del equipo",
    body: "Invita staff para escanear accesos, vender o supervisar tus eventos.",
  },
  {
    id: "create-event",
    target: "org-create-event",
    title: "Crear evento",
    body: "Cuando Stripe esté conectado y tengas una organización, inicia el mismo asistente guiado desde este botón.",
  },
  {
    id: "tabs",
    target: "org-tabs",
    title: "Eventos y mensajes",
    body: "Cambia entre tu lista de eventos y las conversaciones con asistentes o la plataforma.",
  },
  {
    id: "stripe",
    target: "org-stripe",
    title: "Pagos (Stripe)",
    body: "Conecta Stripe para recibir pagos. Puedes omitirlo hasta que estés listo para vender boletos de pago.",
  },
];

export const CLIENT_TOUR: TourStep[] = [
  {
    id: "welcome",
    title: "Bienvenido a Nocturna",
    body: "Un recorrido rápido de cómo encontrar eventos, comprar boletos y gestionar tu cuenta.",
  },
  {
    id: "view-events",
    target: "client-view-events",
    title: "Explorar eventos",
    body: "Toca Ver eventos cuando quieras ir al carrusel de próximas noches.",
  },
  {
    id: "events",
    target: "client-events",
    title: "Próximos eventos",
    body: "Desliza los eventos, abre uno y elige tus boletos desde ahí.",
  },
  {
    id: "cart",
    target: "client-cart",
    title: "Tu carrito",
    body: "Los boletos que agregues aparecen aquí. Abre el carrito para revisar totales y seguir al checkout.",
  },
  {
    id: "bell",
    target: "client-bell",
    title: "Notificaciones",
    body: "Actualizaciones de pedidos y noticias de eventos aparecen en la campana.",
  },
  {
    id: "profile",
    target: "client-profile",
    targetMobile: "client-menu",
    title: "Tu perfil",
    body: "Abre tu nombre para Mis boletos (códigos QR después de la compra) y Cerrar sesión.",
    bodyMobile:
      "Toca el menú (☰) para Perfil, Mis boletos (QR después de la compra), Ajustes y Cerrar sesión.",
  },
];
