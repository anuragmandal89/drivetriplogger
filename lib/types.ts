import { z } from "zod";

// Trip as serialized over the wire (dates as ISO strings).
export interface Trip {
  id: string;
  startLocation: string;
  endLocation: string;
  startTime: string;
  endTime: string;
  distance: number;
  notes: string | null;
  memorable: boolean;
  createdAt: string;
}

export type TripFilter = "all" | "memorable";

export interface TripSummary {
  totalTrips: number;
  totalDistance: number;
  memorableCount: number;
}

// Shared field schema. `datetime-local` inputs produce strings without a
// timezone (e.g. "2026-01-15T08:30"); coerce both that and full ISO strings.
const dateString = z
  .string()
  .min(1, "Required")
  .refine((v) => !Number.isNaN(Date.parse(v)), "Invalid date/time");

export const tripCreateSchema = z
  .object({
    startLocation: z.string().trim().min(1, "Start location is required").max(120),
    endLocation: z.string().trim().min(1, "End location is required").max(120),
    startTime: dateString,
    endTime: dateString,
    distance: z.coerce
      .number({ invalid_type_error: "Distance must be a number" })
      .positive("Distance must be greater than 0")
      .max(100000, "That distance seems too large"),
    notes: z
      .string()
      .trim()
      .max(500, "Notes must be 500 characters or fewer")
      .nullish()
      .or(z.literal("").transform(() => null)),
    memorable: z.boolean().optional().default(false),
  })
  .refine((d) => Date.parse(d.endTime) >= Date.parse(d.startTime), {
    message: "End time must be after start time",
    path: ["endTime"],
  });

// PATCH: every field optional, but validate the ones provided.
export const tripUpdateSchema = z
  .object({
    startLocation: z.string().trim().min(1).max(120).optional(),
    endLocation: z.string().trim().min(1).max(120).optional(),
    startTime: dateString.optional(),
    endTime: dateString.optional(),
    distance: z.coerce.number().positive().max(100000).optional(),
    notes: z
      .string()
      .trim()
      .max(500)
      .nullable()
      .optional()
      .or(z.literal("").transform(() => null)),
    memorable: z.boolean().optional(),
  })
  .refine(
    (d) =>
      d.startTime == null ||
      d.endTime == null ||
      Date.parse(d.endTime) >= Date.parse(d.startTime),
    { message: "End time must be after start time", path: ["endTime"] }
  );

export type TripCreateInput = z.infer<typeof tripCreateSchema>;
export type TripUpdateInput = z.infer<typeof tripUpdateSchema>;
