import { PrismaClient, TicketStatus } from "@prisma/client";
import bcrypt from "bcryptjs";
import { randomUUID } from "crypto";

const prisma = new PrismaClient();

async function upsertUser(opts: {
  email: string;
  password: string;
  name: string;
  role:
    | "ADMIN"
    | "ORGANIZER"
    | "VENDEDOR"
    | "SUPERVISOR"
    | "ACCESOS"
    | "CLIENTE";
}) {
  const password = await bcrypt.hash(opts.password, 10);
  return prisma.user.upsert({
    where: { email: opts.email },
    update: {
      password,
      name: opts.name,
      role: opts.role,
      isActive: true,
      emailVerified: true,
    },
    create: {
      email: opts.email,
      password,
      name: opts.name,
      role: opts.role,
      isActive: true,
      emailVerified: true,
    },
  });
}

async function main() {
  console.log("Seeding Nocturna (QA local)…");

  const admin = await upsertUser({
    email: "admin@nocturna.com",
    password: "admin123",
    name: "Admin Nocturna",
    role: "ADMIN",
  });
  const organizerUser = await upsertUser({
    email: "organizador@nocturna.com",
    password: "organiza123",
    name: "Organizador Demo",
    role: "ORGANIZER",
  });
  const staffUser = await upsertUser({
    email: "accesos@nocturna.com",
    password: "accesos123",
    name: "Staff Accesos",
    role: "ACCESOS",
  });
  const vendedor = await upsertUser({
    email: "vendedor@nocturna.com",
    password: "vendedor123",
    name: "Vendedor Nocturna",
    role: "VENDEDOR",
  });
  const cliente = await upsertUser({
    email: "cliente@nocturna.com",
    password: "cliente123",
    name: "Cliente Demo",
    role: "CLIENTE",
  });

  const organizer = await prisma.organizer.upsert({
    where: { userId: organizerUser.id },
    update: {
      businessName: "Noches del Norte",
      contactEmail: organizerUser.email,
      isActive: true,
      stripeOnboardingStatus: "ACTIVE",
      chargesEnabled: true,
      payoutsEnabled: true,
    },
    create: {
      userId: organizerUser.id,
      businessName: "Noches del Norte",
      contactEmail: organizerUser.email,
      isActive: true,
      stripeOnboardingStatus: "ACTIVE",
      chargesEnabled: true,
      payoutsEnabled: true,
    },
  });

  const organization = await prisma.organization.upsert({
    where: { slug: "noches-del-norte" },
    update: {
      name: "Noches del Norte",
      description: "Fiestas y afters en Monterrey",
      city: "Monterrey",
      isVerified: true,
      isActive: true,
      organizerId: organizer.id,
    },
    create: {
      organizerId: organizer.id,
      name: "Noches del Norte",
      slug: "noches-del-norte",
      description: "Fiestas y afters en Monterrey",
      city: "Monterrey",
      isVerified: true,
      isActive: true,
    },
  });

  await prisma.staffMembership.deleteMany({
    where: {
      userId: { in: [staffUser.id, vendedor.id] },
      organizerId: organizer.id,
    },
  });
  await prisma.staffMembership.create({
    data: {
      userId: staffUser.id,
      role: "ACCESOS",
      scope: "ORGANIZER",
      organizerId: organizer.id,
      organizationId: organization.id,
    },
  });
  await prisma.staffMembership.create({
    data: {
      userId: vendedor.id,
      role: "VENDEDOR",
      scope: "ORGANIZER",
      organizerId: organizer.id,
      organizationId: organization.id,
    },
  });

  const now = new Date();
  const inTwoWeeks = new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000);
  const inAMonth = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
  const salesEnd = new Date(inAMonth.getTime() + 24 * 60 * 60 * 1000);

  async function ensureEvent(opts: {
    name: string;
    artist: string;
    venue: string;
    eventDate: Date;
    eventTime: string;
    barEnabled?: boolean;
    imageUrl: string;
    featured?: boolean;
  }) {
    const existing = await prisma.event.findFirst({
      where: { name: opts.name },
      include: { ticketTypes: true },
    });
    if (existing) return existing;

    return prisma.event.create({
      data: {
        name: opts.name,
        description: `<p>${opts.name} — noche en Monterrey. Compra con CoDi y pide en la barra.</p>`,
        artist: opts.artist,
        tour: "Temporada 2026",
        venue: opts.venue,
        address: "Centro, Monterrey, NL",
        city: "Monterrey",
        eventDate: opts.eventDate,
        eventTime: opts.eventTime,
        imageUrl: opts.imageUrl,
        maxCapacity: 800,
        salesStartDate: now,
        salesEndDate: salesEnd,
        isActive: true,
        isFeatured: Boolean(opts.featured),
        status: "PUBLISHED",
        barEnabled: Boolean(opts.barEnabled),
        organizerId: organizer.id,
        organizationId: organization.id,
        ticketTypes: {
          create: [
            {
              name: "General",
              description: "Acceso general",
              category: "GENERAL",
              price: 350,
              maxQuantity: 400,
              soldQuantity: 0,
            },
            {
              name: "VIP",
              description: "Acceso preferente",
              category: "VIP",
              price: 750,
              maxQuantity: 80,
              soldQuantity: 0,
            },
          ],
        },
      },
      include: { ticketTypes: true },
    });
  }

  const barEvent = await ensureEvent({
    name: "After Barra en tu Cel",
    artist: "DJ Local",
    venue: "Club Aurora",
    eventDate: inTwoWeeks,
    eventTime: "23:00",
    barEnabled: true,
    featured: true,
    imageUrl: "/assets/eventos/techno.webp",
  });

  await ensureEvent({
    name: "Sábado Neon",
    artist: "Varia Artistas",
    venue: "Terraza Norte",
    eventDate: inAMonth,
    eventTime: "22:00",
    imageUrl: "/assets/eventos/perreo.webp",
  });

  await ensureEvent({
    name: "Domingo House",
    artist: "Resident Mix",
    venue: "Sala Ocho",
    eventDate: new Date(inAMonth.getTime() + 7 * 24 * 60 * 60 * 1000),
    eventTime: "20:00",
    imageUrl: "/assets/eventos/rooftop.webp",
  });

  const menuCount = await prisma.menuItem.count({
    where: { eventId: barEvent.id },
  });
  if (menuCount === 0) {
    await prisma.menuItem.createMany({
      data: [
        {
          eventId: barEvent.id,
          name: "Mezcalito",
          price: 160,
          category: "COCTELES",
          sortOrder: 1,
        },
        {
          eventId: barEvent.id,
          name: "Cerveza artesanal",
          price: 90,
          category: "CERVEZAS",
          sortOrder: 2,
        },
        {
          eventId: barEvent.id,
          name: "Agua mineral",
          price: 45,
          category: "BEBIDAS",
          sortOrder: 3,
        },
        {
          eventId: barEvent.id,
          name: "Tequila shot",
          price: 80,
          category: "SHOTS",
          sortOrder: 4,
        },
      ],
    });
  }

  const general =
    barEvent.ticketTypes.find((t) => t.category === "GENERAL") ||
    barEvent.ticketTypes[0];

  const existingSale = await prisma.sale.findFirst({
    where: {
      buyerEmail: cliente.email,
      eventId: barEvent.id,
      status: "COMPLETED",
    },
    include: { tickets: true },
  });

  if (!existingSale && general) {
    const sale = await prisma.sale.create({
      data: {
        eventId: barEvent.id,
        userId: cliente.id,
        channel: "ONLINE",
        status: "COMPLETED",
        subtotal: general.price,
        tax: 0,
        total: general.price,
        buyerName: cliente.name,
        buyerEmail: cliente.email,
        paymentMethod: "codi",
        paymentProvider: "codi",
        paidAt: now,
        saleItems: {
          create: [
            {
              ticketTypeId: general.id,
              quantity: 1,
            },
          ],
        },
        tickets: {
          create: [
            {
              ticketTypeId: general.id,
              ticketNumber: `QA-${randomUUID().slice(0, 8).toUpperCase()}`,
              qrCode: `qr-${randomUUID()}`,
              status: "USED" satisfies TicketStatus,
              scannedAt: now,
              scannedBy: staffUser.id,
            },
          ],
        },
      },
    });
    await prisma.ticketType.update({
      where: { id: general.id },
      data: { soldQuantity: { increment: 1 } },
    });
    console.log("Sale + USED ticket:", sale.id);
  }

  // Pending CoDi sale for checkout mock states
  if (general) {
    const pending = await prisma.sale.findFirst({
      where: {
        buyerEmail: "pendiente@nocturna.com",
        eventId: barEvent.id,
        status: "PENDING",
      },
    });
    if (!pending) {
      const p = await prisma.sale.create({
        data: {
          eventId: barEvent.id,
          channel: "ONLINE",
          status: "PENDING",
          subtotal: general.price,
          tax: 0,
          total: general.price,
          buyerName: "Pago Pendiente",
          buyerEmail: "pendiente@nocturna.com",
          paymentProvider: "codi",
          saleItems: {
            create: [{ ticketTypeId: general.id, quantity: 1 }],
          },
        },
      });
      console.log("Pending sale:", p.id);
    }
  }


  const galleryCount = await prisma.gallerySection.count();
  if (galleryCount === 0) {
    await prisma.gallerySection.create({
      data: {
        title: "Noches recientes",
        sortOrder: 0,
        images: {
          create: [
            { url: "/assets/eventos/techno.webp", sortOrder: 0, alt: "Techno" },
            { url: "/assets/eventos/perreo.webp", sortOrder: 1, alt: "Perreo" },
            { url: "/assets/eventos/rooftop.webp", sortOrder: 2, alt: "Rooftop" },
            { url: "/assets/eventos/ladies.webp", sortOrder: 3, alt: "Ladies" },
          ],
        },
      },
    });
    await prisma.gallerySection.create({
      data: {
        title: "Brunch & daylight",
        sortOrder: 1,
        images: {
          create: [
            { url: "/assets/eventos/ivory-brunch.webp", sortOrder: 0 },
            { url: "/assets/eventos/eclipse-brunch.webp", sortOrder: 1 },
            { url: "/assets/eventos/viva-brunch.webp", sortOrder: 2 },
          ],
        },
      },
    });
  }

  console.log("\nCredenciales QA:");
  console.log("  admin@nocturna.com / admin123");
  console.log("  organizador@nocturna.com / organiza123");
  console.log("  accesos@nocturna.com / accesos123");
  console.log("  vendedor@nocturna.com / vendedor123");
  console.log("  cliente@nocturna.com / cliente123");
  console.log("Evento con barra:", barEvent.id, barEvent.name);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
