"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { Trip, TripFilter, TripSummary } from "@/lib/types";
import { SummaryCard, SummaryCardSkeleton } from "@/components/SummaryCard";
import { FilterTabs } from "@/components/FilterTabs";
import { TripList, TripListSkeleton } from "@/components/TripList";
import { TripForm, type TripFormValues } from "@/components/TripForm";
import { CarIcon, PlusIcon, XIcon } from "@/components/icons";

interface ApiList {
  trips: Trip[];
  summary: TripSummary;
}

function computeSummary(trips: Trip[]): TripSummary {
  const totalDistance = trips.reduce((sum, t) => sum + t.distance, 0);
  return {
    totalTrips: trips.length,
    totalDistance: Math.round(totalDistance * 10) / 10,
    memorableCount: trips.filter((t) => t.memorable).length,
  };
}

function valuesToPayload(v: TripFormValues) {
  return {
    startLocation: v.startLocation.trim(),
    endLocation: v.endLocation.trim(),
    startTime: new Date(v.startTime).toISOString(),
    endTime: new Date(v.endTime).toISOString(),
    distance: Number(v.distance),
    notes: v.notes.trim() ? v.notes.trim() : null,
    memorable: v.memorable,
  };
}

export default function Home() {
  const [trips, setTrips] = useState<Trip[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [filter, setFilter] = useState<TripFilter>("all");

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Trip | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 4000);
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await fetch("/api/trips", { cache: "no-store" });
      if (!res.ok) throw new Error("Request failed");
      const data: ApiList = await res.json();
      setTrips(data.trips);
    } catch {
      setLoadError("We couldn’t load your trips. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const summary = useMemo(() => computeSummary(trips), [trips]);
  const counts = useMemo<Record<TripFilter, number>>(
    () => ({
      all: trips.length,
      memorable: trips.filter((t) => t.memorable).length,
    }),
    [trips]
  );
  const visibleTrips = useMemo(
    () => (filter === "memorable" ? trips.filter((t) => t.memorable) : trips),
    [trips, filter]
  );

  // --- Optimistic star toggle ---
  const handleToggleMemorable = useCallback(
    async (trip: Trip) => {
      const next = !trip.memorable;
      setTrips((prev) =>
        prev.map((t) => (t.id === trip.id ? { ...t, memorable: next } : t))
      );
      try {
        const res = await fetch(`/api/trips/${trip.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ memorable: next }),
        });
        if (!res.ok) throw new Error();
      } catch {
        // Roll back on failure.
        setTrips((prev) =>
          prev.map((t) =>
            t.id === trip.id ? { ...t, memorable: trip.memorable } : t
          )
        );
        showToast("Couldn’t update that trip. Reverted the change.");
      }
    },
    [showToast]
  );

  // --- Create / edit ---
  const handleSubmit = useCallback(
    async (values: TripFormValues): Promise<{ error?: string } | void> => {
      const payload = valuesToPayload(values);
      try {
        const res = editing
          ? await fetch(`/api/trips/${editing.id}`, {
              method: "PATCH",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(payload),
            })
          : await fetch("/api/trips", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(payload),
            });

        if (!res.ok) {
          const body = await res.json().catch(() => null);
          const fieldErr =
            body?.fields &&
            (Object.values(body.fields).flat()[0] as string | undefined);
          return {
            error: fieldErr ?? body?.error ?? "Something went wrong. Try again.",
          };
        }

        const { trip } = (await res.json()) as { trip: Trip };
        setTrips((prev) => {
          const without = prev.filter((t) => t.id !== trip.id);
          const merged = [...without, trip];
          merged.sort(
            (a, b) =>
              new Date(b.startTime).getTime() - new Date(a.startTime).getTime()
          );
          return merged;
        });

        setFormOpen(false);
        setEditing(null);
        showToast(editing ? "Trip updated." : "Trip added.");
      } catch {
        return { error: "Network error. Please try again." };
      }
    },
    [editing, showToast]
  );

  // --- Delete ---
  const handleDelete = useCallback(
    async (trip: Trip) => {
      const snapshot = trips;
      setTrips((prev) => prev.filter((t) => t.id !== trip.id));
      try {
        const res = await fetch(`/api/trips/${trip.id}`, { method: "DELETE" });
        if (!res.ok) throw new Error();
        showToast("Trip deleted.");
      } catch {
        setTrips(snapshot);
        showToast("Couldn’t delete that trip. Restored it.");
      }
    },
    [trips, showToast]
  );

  const openAdd = () => {
    setEditing(null);
    setFormOpen(true);
  };
  const openEdit = (trip: Trip) => {
    setEditing(trip);
    setFormOpen(true);
  };
  const closeForm = () => {
    setFormOpen(false);
    setEditing(null);
  };

  return (
    <div className="min-h-full">
      {/* Top bar */}
      <header className="sticky top-0 z-30 border-b border-navy-100 bg-white/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-navy-800 text-white shadow-sm">
              <CarIcon className="h-5 w-5" />
            </div>
            <div className="leading-tight">
              <div className="text-[15px] font-semibold text-navy-800">
                Drive Trip Logger
              </div>
              <div className="text-xs font-medium uppercase tracking-wide text-accent-glow">
                ROVE
              </div>
            </div>
          </div>
          <button
            onClick={openAdd}
            className="focus-ring inline-flex items-center gap-2 rounded-lg bg-navy-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-navy-800"
          >
            <PlusIcon className="h-4 w-4" />
            <span className="hidden sm:inline">Add trip</span>
            <span className="sm:hidden">Add</span>
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-8">
        <div className="mb-6">
          <h1 className="text-2xl font-bold tracking-tight text-navy-800 sm:text-3xl">
            Your drives
          </h1>
          <p className="mt-1 text-sm text-navy-500">
            Every trip your ROVE dashcam has along for the ride.
          </p>
        </div>

        {/* Summary */}
        <div className="mb-6">
          {loading ? (
            <SummaryCardSkeleton />
          ) : (
            <SummaryCard summary={summary} />
          )}
        </div>

        {/* Filter + list */}
        {loadError ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-red-100 bg-red-50/60 px-6 py-12 text-center">
            <p className="text-sm font-medium text-red-600">{loadError}</p>
            <button
              onClick={load}
              className="focus-ring mt-4 rounded-lg bg-navy-700 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-navy-800"
            >
              Retry
            </button>
          </div>
        ) : (
          <>
            {!loading && (
              <div className="mb-5 flex items-center justify-between">
                <FilterTabs
                  value={filter}
                  counts={counts}
                  onChange={setFilter}
                />
              </div>
            )}

            {loading ? (
              <TripListSkeleton />
            ) : (
              <TripList
                trips={visibleTrips}
                filter={filter}
                onAdd={openAdd}
                onClearFilter={() => setFilter("all")}
                onToggleMemorable={handleToggleMemorable}
                onEdit={openEdit}
                onDelete={handleDelete}
              />
            )}
          </>
        )}
      </main>

      {/* Slide-over form */}
      <TripForm
        open={formOpen}
        trip={editing}
        onClose={closeForm}
        onSubmit={handleSubmit}
      />

      {/* Toast */}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-0 z-50 flex justify-center px-4 pb-6"
      >
        {toast && (
          <div className="pointer-events-auto flex animate-scale-in items-center gap-3 rounded-xl bg-navy-800 px-4 py-3 text-sm font-medium text-white shadow-lg">
            <span>{toast}</span>
            <button
              onClick={() => setToast(null)}
              aria-label="Dismiss"
              className="focus-ring rounded-md p-0.5 text-navy-300 transition-colors hover:text-white"
            >
              <XIcon className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
