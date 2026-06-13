import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

// Eight sample drives so a fresh install lands on a populated UI.
// Idempotent: only inserts when the table is empty.
const trips = [
  {
    startLocation: "San Francisco, CA",
    endLocation: "Napa Valley, CA",
    startTime: new Date("2026-05-31T09:15:00"),
    endTime: new Date("2026-05-31T11:05:00"),
    distance: 58.4,
    notes: "Sunday wine-country run. Golden Gate was clear for once.",
    memorable: true,
  },
  {
    startLocation: "Home",
    endLocation: "Office — Downtown",
    startTime: new Date("2026-06-01T07:48:00"),
    endTime: new Date("2026-06-01T08:21:00"),
    distance: 12.7,
    notes: null,
    memorable: false,
  },
  {
    startLocation: "Los Angeles, CA",
    endLocation: "Las Vegas, NV",
    startTime: new Date("2026-06-02T14:00:00"),
    endTime: new Date("2026-06-02T18:30:00"),
    distance: 270.1,
    notes: "Desert road trip. Stopped at Baker for the world's tallest thermometer.",
    memorable: true,
  },
  {
    startLocation: "Office — Downtown",
    endLocation: "Home",
    startTime: new Date("2026-06-02T17:55:00"),
    endTime: new Date("2026-06-02T18:40:00"),
    distance: 13.2,
    notes: "Heavy traffic on the bridge.",
    memorable: false,
  },
  {
    startLocation: "Portland, OR",
    endLocation: "Cannon Beach, OR",
    startTime: new Date("2026-06-05T10:30:00"),
    endTime: new Date("2026-06-05T12:00:00"),
    distance: 79.6,
    notes: "Coast drive — fog cleared by Haystack Rock.",
    memorable: true,
  },
  {
    startLocation: "Home",
    endLocation: "Grocery Store",
    startTime: new Date("2026-06-07T11:10:00"),
    endTime: new Date("2026-06-07T11:24:00"),
    distance: 3.1,
    notes: null,
    memorable: false,
  },
  {
    startLocation: "Seattle, WA",
    endLocation: "Mount Rainier NP",
    startTime: new Date("2026-06-09T08:00:00"),
    endTime: new Date("2026-06-09T10:15:00"),
    distance: 96.3,
    notes: "Early start to beat the crowds at Paradise.",
    memorable: true,
  },
  {
    startLocation: "Home",
    endLocation: "Airport — Long-term Lot",
    startTime: new Date("2026-06-11T05:30:00"),
    endTime: new Date("2026-06-11T06:05:00"),
    distance: 18.9,
    notes: "Red-eye to the east coast.",
    memorable: false,
  },
];

async function main() {
  const existing = await prisma.trip.count();
  if (existing > 0) {
    console.log(`[seed] Skipped — database already has ${existing} trip(s).`);
    return;
  }

  await prisma.trip.createMany({ data: trips });
  console.log(`[seed] Inserted ${trips.length} sample trips.`);
}

main()
  .catch((e) => {
    console.error("[seed] Failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
