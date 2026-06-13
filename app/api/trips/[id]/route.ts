import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { tripUpdateSchema } from "@/lib/types";

export const dynamic = "force-dynamic";

interface Params {
  params: { id: string };
}

// PATCH /api/trips/[id] — update any subset of fields.
export async function PATCH(request: Request, { params }: Params) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = tripUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed.", fields: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const data = parsed.data;
  if (Object.keys(data).length === 0) {
    return NextResponse.json(
      { error: "No fields provided to update." },
      { status: 400 }
    );
  }

  // Build the update payload, converting date strings to Date objects.
  const update: Prisma.TripUpdateInput = {};
  if (data.startLocation !== undefined) update.startLocation = data.startLocation;
  if (data.endLocation !== undefined) update.endLocation = data.endLocation;
  if (data.startTime !== undefined) update.startTime = new Date(data.startTime);
  if (data.endTime !== undefined) update.endTime = new Date(data.endTime);
  if (data.distance !== undefined) update.distance = data.distance;
  if (data.notes !== undefined) update.notes = data.notes;
  if (data.memorable !== undefined) update.memorable = data.memorable;

  try {
    const trip = await prisma.trip.update({
      where: { id: params.id },
      data: update,
    });
    return NextResponse.json({ trip });
  } catch (err) {
    if (
      err instanceof Prisma.PrismaClientKnownRequestError &&
      err.code === "P2025"
    ) {
      return NextResponse.json({ error: "Trip not found." }, { status: 404 });
    }
    console.error("[PATCH /api/trips/[id]]", err);
    return NextResponse.json(
      { error: "Failed to update trip." },
      { status: 500 }
    );
  }
}

// DELETE /api/trips/[id]
export async function DELETE(_request: Request, { params }: Params) {
  try {
    await prisma.trip.delete({ where: { id: params.id } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    if (
      err instanceof Prisma.PrismaClientKnownRequestError &&
      err.code === "P2025"
    ) {
      return NextResponse.json({ error: "Trip not found." }, { status: 404 });
    }
    console.error("[DELETE /api/trips/[id]]", err);
    return NextResponse.json(
      { error: "Failed to delete trip." },
      { status: 500 }
    );
  }
}
