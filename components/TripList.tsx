"use client";

import type { Trip, TripFilter } from "@/lib/types";
import { TripCard } from "./TripCard";
import { PlusIcon, RouteIcon, StarIcon } from "./icons";

export function TripListSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      {Array.from({ length: 4 }).map((_, i) => (
        <div
          key={i}
          className="rounded-2xl border border-navy-100 bg-white p-5 shadow-card"
        >
          <div className="flex items-start justify-between">
            <div className="flex-1 space-y-2">
              <div className="skeleton h-5 w-2/3 rounded" />
              <div className="skeleton h-4 w-1/2 rounded" />
            </div>
            <div className="skeleton h-6 w-6 rounded-full" />
          </div>
          <div className="mt-5 flex gap-4">
            <div className="skeleton h-4 w-20 rounded" />
            <div className="skeleton h-4 w-16 rounded" />
          </div>
          <div className="mt-3 skeleton h-4 w-full rounded" />
          <div className="mt-4 flex justify-end gap-2 border-t border-navy-50 pt-3">
            <div className="skeleton h-7 w-16 rounded-lg" />
            <div className="skeleton h-7 w-9 rounded-lg" />
          </div>
        </div>
      ))}
    </div>
  );
}

function EmptyState({
  filter,
  onAdd,
  onClearFilter,
}: {
  filter: TripFilter;
  onAdd: () => void;
  onClearFilter: () => void;
}) {
  if (filter === "memorable") {
    return (
      <div className="flex animate-fade-in flex-col items-center justify-center rounded-2xl border border-dashed border-navy-200 bg-white/60 px-6 py-16 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-50 text-amber-400">
          <StarIcon filled className="h-7 w-7" />
        </div>
        <h3 className="mt-4 text-base font-semibold text-navy-800">
          No memorable trips yet
        </h3>
        <p className="mt-1 max-w-xs text-sm text-navy-400">
          Star a drive from your history and it’ll show up here.
        </p>
        <button
          onClick={onClearFilter}
          className="focus-ring mt-5 rounded-lg px-4 py-2 text-sm font-semibold text-navy-700 ring-1 ring-inset ring-navy-200 transition-colors hover:bg-navy-50"
        >
          View all trips
        </button>
      </div>
    );
  }

  return (
    <div className="flex animate-fade-in flex-col items-center justify-center rounded-2xl border border-dashed border-navy-200 bg-white/60 px-6 py-16 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-navy-700 text-white">
        <RouteIcon className="h-7 w-7" />
      </div>
      <h3 className="mt-4 text-base font-semibold text-navy-800">
        No trips logged yet
      </h3>
      <p className="mt-1 max-w-xs text-sm text-navy-400">
        Your drive history is empty. Add your first trip to get rolling.
      </p>
      <button
        onClick={onAdd}
        className="focus-ring mt-5 inline-flex items-center gap-2 rounded-lg bg-navy-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-navy-800"
      >
        <PlusIcon className="h-4 w-4" />
        Add your first trip
      </button>
    </div>
  );
}

export function TripList({
  trips,
  filter,
  onAdd,
  onClearFilter,
  onToggleMemorable,
  onEdit,
  onDelete,
}: {
  trips: Trip[];
  filter: TripFilter;
  onAdd: () => void;
  onClearFilter: () => void;
  onToggleMemorable: (trip: Trip) => void;
  onEdit: (trip: Trip) => void;
  onDelete: (trip: Trip) => Promise<void>;
}) {
  if (trips.length === 0) {
    return (
      <EmptyState filter={filter} onAdd={onAdd} onClearFilter={onClearFilter} />
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      {trips.map((trip) => (
        <TripCard
          key={trip.id}
          trip={trip}
          onToggleMemorable={onToggleMemorable}
          onEdit={onEdit}
          onDelete={onDelete}
        />
      ))}
    </div>
  );
}
