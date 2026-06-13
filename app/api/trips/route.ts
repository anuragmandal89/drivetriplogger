import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { tripCreateSchema } from "@/lib/types";

export const dynamic = "force-dynamic";

// GET /api/trips — all trips, most recent first, plus a summary.
export async function GET() {
  try {
    const trips = await prisma.trip.findMany({
      orderBy: { startTime: "desc" },
    });

    const summary = trips.reduce(
      (acc, t) => {
        acc.totalTrips += 1;
        acc.totalDistance += t.distance;
        if (t.memorable) acc.memorableCount += 1;
        return acc;
      },
      { totalTrips: 0, totalDistance: 0, memorableCount: 0 }
    );
    summary.totalDistance = Math.round(summary.totalDistance * 10) / 10;

    return NextResponse.json({ trips, summary });
  } catch (err) {
    console.error("[GET /api/trips]", err);
    return NextResponse.json(
      { error: "Failed to load trips." },
      { status: 500 }
    );
  }
}

// POST /api/trips — create a trip.
export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = tripCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed.", fields: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  try {
    const data = parsed.data;
    const trip = await prisma.trip.create({
      data: {
        startLocation: data.startLocation,
        endLocation: data.endLocation,
        startTime: new Date(data.startTime),
        endTime: new Date(data.endTime),
        distance: data.distance,
        notes: data.notes ?? null,
        memorable: data.memorable ?? false,
      },
    });
    return NextResponse.json({ trip }, { status: 201 });
  } catch (err) {
    console.error("[POST /api/trips]", err);
    return NextResponse.json(
      { error: "Failed to create trip." },
      { status: 500 }
    );
  }
}
