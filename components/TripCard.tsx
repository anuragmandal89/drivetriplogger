"use client";

import { useState } from "react";
import type { Trip } from "@/lib/types";
import {
  formatDate,
  formatDistance,
  formatDuration,
  formatTime,
} from "@/lib/format";
import {
  ArrowRightIcon,
  ClockIcon,
  GaugeIcon,
  PencilIcon,
  StarIcon,
} from "./icons";
import { DeleteConfirm, DeleteTriggerButton } from "./DeleteConfirm";

export function TripCard({
  trip,
  onToggleMemorable,
  onEdit,
  onDelete,
}: {
  trip: Trip;
  onToggleMemorable: (trip: Trip) => void;
  onEdit: (trip: Trip) => void;
  onDelete: (trip: Trip) => Promise<void>;
}) {
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [starAnimating, setStarAnimating] = useState(false);

  const handleStar = () => {
    setStarAnimating(true);
    onToggleMemorable(trip);
  };

  const handleConfirmDelete = async () => {
    setDeleting(true);
    try {
      await onDelete(trip);
    } finally {
      setDeleting(false);
      setConfirming(false);
    }
  };

  return (
    <article className="group relative rounded-2xl border border-navy-100 bg-white p-5 shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:border-navy-200 hover:shadow-cardHover">
      <div className="flex items-start justify-between gap-3">
        {/* Route */}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-base font-semibold text-navy-800">
            <span className="truncate">{trip.startLocation}</span>
            <ArrowRightIcon className="h-4 w-4 shrink-0 text-navy-300" />
            <span className="truncate">{trip.endLocation}</span>
          </div>
          <p className="mt-1 text-sm text-navy-400">
            {formatDate(trip.startTime)} · {formatTime(trip.startTime)} –{" "}
            {formatTime(trip.endTime)}
          </p>
        </div>

        {/* Star toggle */}
        <button
          onClick={handleStar}
          onAnimationEnd={() => setStarAnimating(false)}
          aria-pressed={trip.memorable}
          aria-label={
            trip.memorable ? "Unmark as memorable" : "Mark as memorable"
          }
          className={[
            "focus-ring -m-1 shrink-0 rounded-full p-1.5 transition-colors duration-200",
            trip.memorable
              ? "text-amber-400 hover:text-amber-500"
              : "text-navy-300 hover:text-amber-400",
          ].join(" ")}
        >
          <StarIcon
            filled={trip.memorable}
            className={[
              "h-6 w-6 transition-transform",
              starAnimating ? "animate-star-pop" : "",
            ].join(" ")}
          />
        </button>
      </div>

      {/* Stats row */}
      <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-navy-600">
        <span className="inline-flex items-center gap-1.5 font-medium">
          <GaugeIcon className="h-4 w-4 text-navy-400" />
          {formatDistance(trip.distance)}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <ClockIcon className="h-4 w-4 text-navy-400" />
          {formatDuration(trip.startTime, trip.endTime)}
        </span>
        {trip.memorable && (
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-600 ring-1 ring-inset ring-amber-100">
            <StarIcon filled className="h-3 w-3" />
            Memorable
          </span>
        )}
      </div>

      {trip.notes && (
        <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-navy-500">
          {trip.notes}
        </p>
      )}

      {/* Actions */}
      <div className="mt-4 flex items-center justify-end gap-1 border-t border-navy-50 pt-3">
        {confirming ? (
          <DeleteConfirm
            busy={deleting}
            onConfirm={handleConfirmDelete}
            onCancel={() => setConfirming(false)}
          />
        ) : (
          <>
            <button
              onClick={() => onEdit(trip)}
              className="focus-ring inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium text-navy-500 transition-colors hover:bg-navy-50 hover:text-navy-700"
            >
              <PencilIcon className="h-4 w-4" />
              Edit
            </button>
            <DeleteTriggerButton onClick={() => setConfirming(true)} />
          </>
        )}
      </div>
    </article>
  );
}
