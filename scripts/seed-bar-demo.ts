/**
 * Seed local de demo para la barra.
 * Solo corre contra localhost. Aborta si DATABASE_URL no es local.
 *
 * npx tsx scripts/seed-bar-demo.ts
 */
import { PrismaClient } from "@prisma/client";

const url = process.env.DATABASE_URL || "";
if (!/localhost|127\.0\.0\.1/i.test(url)) {
  console.error("ABORT: seed-bar-demo solo corre contra DB local");
  process.exit(1);
}

const prisma = new PrismaClient();

async function main() {
  const user =
    (await prisma.user.findFirst({ where: { role: "ORGANIZER" } })) ||
    (await prisma.user.create({
      data: {
        email: "barra-demo@nocturna.local",
        name: "Demo Barra",
        role: "ORGANIZER",
        password: "local-demo-only",
      },
    }));

  let organizer = await prisma.organizer.findUnique({
    where: { userId: user.id },
  });
  if (!organizer) {
    organizer = await prisma.organizer.create({
      data: {
        userId: user.id,
        businessName: "Bar Demo",
        contactEmail: user.email,
        peyBankAccountId: "mock-ba-demo",
        peyCodiStatus: "MOCK_ACTIVE",
      },
    });
  }

  const org =
    (await prisma.organization.findFirst({
      where: { organizerId: organizer.id },
    })) ||
    (await prisma.organization.create({
      data: {
        organizerId: organizer.id,
        name: "Bar Demo Org",
        slug: `bar-demo-${Date.now().toString(36)}`,
      },
    }));

  const event = await prisma.event.create({
    data: {
      name: "Noche Barra Demo",
      artist: "DJ Demo",
      venue: "Antro Demo",
      eventDate: new Date(),
      eventTime: "20:00",
      endTime: "04:00",
      salesStartDate: new Date(Date.now() - 86400000),
      salesEndDate: new Date(Date.now() + 86400000 * 7),
      maxCapacity: 500,
      barEnabled: true,
      organizerId: organizer.id,
      organizationId: org.id,
      isActive: true,
      status: "PUBLISHED",
    },
  });

  const tt = await prisma.ticketType.create({
    data: {
      eventId: event.id,
      name: "General",
      category: "GENERAL",
      price: 100,
      maxQuantity: 200,
      kind: "STANDARD",
    },
  });

  const products = [
    { name: "Cerveza", price: 55, category: "CERVEZAS" as const },
    { name: "Michelada", price: 85, category: "CERVEZAS" as const },
    { name: "Margarita", price: 120, category: "COCTELES" as const },
    { name: "Mojito", price: 110, category: "COCTELES" as const },
    { name: "Tequila shot", price: 70, category: "SHOTS" as const },
    { name: "Mezcal shot", price: 90, category: "SHOTS" as const },
    { name: "Botella whisky", price: 1800, category: "BOTELLAS" as const },
    { name: "Botella vodka", price: 1500, category: "BOTELLAS" as const },
    { name: "Agua", price: 30, category: "BEBIDAS" as const },
    { name: "Refresco", price: 40, category: "BEBIDAS" as const },
    { name: "Papas", price: 60, category: "COMIDA" as const },
    { name: "Nachos", price: 95, category: "COMIDA" as const },
  ];

  let sort = 0;
  for (const p of products) {
    await prisma.menuItem.create({
      data: {
        eventId: event.id,
        name: p.name,
        price: p.price,
        category: p.category,
        sortOrder: sort++,
      },
    });
  }

  const buyer =
    (await prisma.user.findFirst({ where: { email: "cliente-barra@nocturna.local" } })) ||
    (await prisma.user.create({
      data: {
        email: "cliente-barra@nocturna.local",
        name: "Regina Demo",
        role: "CLIENTE",
        password: "local-demo-only",
      },
    }));

  const sale1 = await prisma.sale.create({
    data: {
      eventId: event.id,
      userId: buyer.id,
      status: "COMPLETED",
      channel: "ONLINE",
      subtotal: 100,
      tax: 4,
      total: 104,
      buyerName: "Regina Demo",
      buyerEmail: buyer.email,
      currency: "MXN",
    },
  });

  const ticketUsed = await prisma.ticket.create({
    data: {
      saleId: sale1.id,
      ticketTypeId: tt.id,
      ticketNumber: `BAR-USED-${Date.now()}`,
      qrCode: `bar-used-${Date.now()}`,
      status: "USED",
      scannedAt: new Date(),
    },
  });

  const sale2 = await prisma.sale.create({
    data: {
      eventId: event.id,
      userId: buyer.id,
      status: "COMPLETED",
      channel: "ONLINE",
      subtotal: 100,
      tax: 4,
      total: 104,
      buyerName: "Mesa Demo",
      buyerEmail: buyer.email,
      currency: "MXN",
    },
  });

  const ticketTable = await prisma.ticket.create({
    data: {
      saleId: sale2.id,
      ticketTypeId: tt.id,
      ticketNumber: `BAR-MESA-${Date.now()}`,
      qrCode: `bar-mesa-${Date.now()}`,
      status: "USED",
      scannedAt: new Date(),
      tableNumber: "5",
    },
  });

  console.log(
    JSON.stringify(
      {
        eventId: event.id,
        ticketUsedId: ticketUsed.id,
        ticketTableId: ticketTable.id,
        menuUrl: `/organizador/evento/${event.id}/menu`,
        barUrl: `/barra/${event.id}?ticket=${ticketUsed.id}`,
        staffUrl: `/staff/barra/${event.id}`,
      },
      null,
      2
    )
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
