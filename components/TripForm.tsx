"use client";

import { useEffect, useRef, useState } from "react";
import type { Trip } from "@/lib/types";
import { toDatetimeLocal } from "@/lib/format";
import { StarIcon, XIcon } from "./icons";

export interface TripFormValues {
  startLocation: string;
  endLocation: string;
  startTime: string;
  endTime: string;
  distance: string;
  notes: string;
  memorable: boolean;
}

type FieldErrors = Partial<Record<keyof TripFormValues | "form", string>>;

const EMPTY: TripFormValues = {
  startLocation: "",
  endLocation: "",
  startTime: "",
  endTime: "",
  distance: "",
  notes: "",
  memorable: false,
};

function tripToValues(trip: Trip): TripFormValues {
  return {
    startLocation: trip.startLocation,
    endLocation: trip.endLocation,
    startTime: toDatetimeLocal(trip.startTime),
    endTime: toDatetimeLocal(trip.endTime),
    distance: String(trip.distance),
    notes: trip.notes ?? "",
    memorable: trip.memorable,
  };
}

function validate(v: TripFormValues): FieldErrors {
  const e: FieldErrors = {};
  if (!v.startLocation.trim()) e.startLocation = "Start location is required";
  if (!v.endLocation.trim()) e.endLocation = "End location is required";
  if (!v.startTime) e.startTime = "Start time is required";
  if (!v.endTime) e.endTime = "End time is required";
  const dist = Number(v.distance);
  if (!v.distance.trim()) e.distance = "Distance is required";
  else if (Number.isNaN(dist)) e.distance = "Must be a number";
  else if (dist <= 0) e.distance = "Must be greater than 0";
  if (
    v.startTime &&
    v.endTime &&
    Date.parse(v.endTime) < Date.parse(v.startTime)
  ) {
    e.endTime = "End must be after start";
  }
  if (v.notes.length > 500) e.notes = "Max 500 characters";
  return e;
}

export function TripForm({
  open,
  trip,
  onClose,
  onSubmit,
}: {
  open: boolean;
  trip: Trip | null;
  onClose: () => void;
  onSubmit: (values: TripFormValues) => Promise<{ error?: string } | void>;
}) {
  const isEdit = Boolean(trip);
  const [values, setValues] = useState<TripFormValues>(EMPTY);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [touched, setTouched] = useState(false);
  const firstFieldRef = useRef<HTMLInputElement>(null);

  // Reset form whenever the panel opens (for add or for a specific trip).
  useEffect(() => {
    if (open) {
      setValues(trip ? tripToValues(trip) : EMPTY);
      setErrors({});
      setTouched(false);
      const t = setTimeout(() => firstFieldRef.current?.focus(), 120);
      return () => clearTimeout(t);
    }
  }, [open, trip]);

  // Close on Escape.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const set = <K extends keyof TripFormValues>(
    key: K,
    val: TripFormValues[K]
  ) => {
    setValues((prev) => {
      const next = { ...prev, [key]: val };
      if (touched) setErrors(validate(next));
      return next;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTouched(true);
    const validation = validate(values);
    setErrors(validation);
    if (Object.keys(validation).length > 0) return;

    setSubmitting(true);
    const result = await onSubmit(values);
    setSubmitting(false);
    if (result && "error" in result && result.error) {
      setErrors({ form: result.error });
    }
  };

  return (
    <div
      className={[
        "fixed inset-0 z-50",
        open ? "pointer-events-auto" : "pointer-events-none",
      ].join(" ")}
      aria-hidden={!open}
    >
      {/* Backdrop */}
      <div
        onClick={onClose}
        className={[
          "absolute inset-0 bg-navy-900/40 backdrop-blur-[2px] transition-opacity duration-300",
          open ? "opacity-100" : "opacity-0",
        ].join(" ")}
      />

      {/* Panel */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label={isEdit ? "Edit trip" : "Add a trip"}
        className={[
          "absolute right-0 top-0 flex h-full w-full max-w-md flex-col bg-white shadow-panel transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
          open ? "translate-x-0" : "translate-x-full",
        ].join(" ")}
      >
        <header className="flex items-center justify-between border-b border-navy-100 px-6 py-5">
          <div>
            <h2 className="text-lg font-semibold text-navy-800">
              {isEdit ? "Edit trip" : "Add a trip"}
            </h2>
            <p className="text-sm text-navy-400">
              {isEdit
                ? "Update the details of this drive."
                : "Log a new drive to your history."}
            </p>
          </div>
          <button
            onClick={onClose}
            aria-label="Close panel"
            className="focus-ring rounded-lg p-2 text-navy-400 transition-colors hover:bg-navy-50 hover:text-navy-700"
          >
            <XIcon className="h-5 w-5" />
          </button>
        </header>

        <form
          onSubmit={handleSubmit}
          className="flex min-h-0 flex-1 flex-col"
          noValidate
        >
          <div className="flex-1 space-y-5 overflow-y-auto px-6 py-6">
            {errors.form && (
              <div className="animate-fade-in rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600 ring-1 ring-inset ring-red-100">
                {errors.form}
              </div>
            )}

            <Field label="Start location" error={errors.startLocation} required>
              <input
                ref={firstFieldRef}
                type="text"
                value={values.startLocation}
                onChange={(e) => set("startLocation", e.target.value)}
                placeholder="San Francisco, CA"
                className={inputCls(errors.startLocation)}
              />
            </Field>

            <Field label="End location" error={errors.endLocation} required>
              <input
                type="text"
                value={values.endLocation}
                onChange={(e) => set("endLocation", e.target.value)}
                placeholder="Lake Tahoe, CA"
                className={inputCls(errors.endLocation)}
              />
            </Field>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <Field label="Start time" error={errors.startTime} required>
                <input
                  type="datetime-local"
                  value={values.startTime}
                  onChange={(e) => set("startTime", e.target.value)}
                  className={inputCls(errors.startTime)}
                />
              </Field>
              <Field label="End time" error={errors.endTime} required>
                <input
                  type="datetime-local"
                  value={values.endTime}
                  onChange={(e) => set("endTime", e.target.value)}
                  className={inputCls(errors.endTime)}
                />
              </Field>
            </div>

            <Field label="Distance (miles)" error={errors.distance} required>
              <input
                type="number"
                inputMode="decimal"
                step="0.1"
                min="0"
                value={values.distance}
                onChange={(e) => set("distance", e.target.value)}
                placeholder="191.4"
                className={inputCls(errors.distance)}
              />
            </Field>

            <Field
              label="Notes"
              error={errors.notes}
              hint={`${values.notes.length}/500`}
            >
              <textarea
                value={values.notes}
                onChange={(e) => set("notes", e.target.value)}
                rows={3}
                maxLength={500}
                placeholder="Anything memorable about this drive?"
                className={[inputCls(errors.notes), "resize-none"].join(" ")}
              />
            </Field>

            {/* Memorable toggle */}
            <button
              type="button"
              onClick={() => set("memorable", !values.memorable)}
              aria-pressed={values.memorable}
              className={[
                "focus-ring flex w-full items-center justify-between rounded-xl border px-4 py-3 text-left transition-colors",
                values.memorable
                  ? "border-amber-200 bg-amber-50"
                  : "border-navy-100 bg-navy-50/50 hover:bg-navy-50",
              ].join(" ")}
            >
              <span>
                <span className="block text-sm font-medium text-navy-800">
                  Mark as memorable
                </span>
                <span className="block text-xs text-navy-400">
                  Star drives worth remembering.
                </span>
              </span>
              <StarIcon
                filled={values.memorable}
                className={[
                  "h-6 w-6 transition-all duration-200",
                  values.memorable
                    ? "scale-110 text-amber-400"
                    : "text-navy-300",
                ].join(" ")}
              />
            </button>
          </div>

          {/* Footer */}
          <footer className="flex items-center justify-end gap-3 border-t border-navy-100 bg-white px-6 py-4">
            <button
              type="button"
              onClick={onClose}
              className="focus-ring rounded-lg px-4 py-2.5 text-sm font-medium text-navy-600 transition-colors hover:bg-navy-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="focus-ring inline-flex items-center gap-2 rounded-lg bg-navy-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-navy-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting
                ? "Saving…"
                : isEdit
                ? "Save changes"
                : "Add trip"}
            </button>
          </footer>
        </form>
      </div>
    </div>
  );
}

function inputCls(error?: string) {
  return [
    "w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-navy-800 placeholder:text-navy-300 transition-colors focus-ring",
    error
      ? "border-red-300 focus-visible:ring-red-200"
      : "border-navy-200 hover:border-navy-300",
  ].join(" ");
}

function Field({
  label,
  error,
  hint,
  required,
  children,
}: {
  label: string;
  error?: string;
  hint?: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <div className="mb-1.5 flex items-center justify-between">
        <span className="text-sm font-medium text-navy-700">
          {label}
          {required && <span className="ml-0.5 text-red-400">*</span>}
        </span>
        {hint && <span className="text-xs text-navy-400">{hint}</span>}
      </div>
      {children}
      {error && (
        <p className="mt-1 animate-fade-in text-xs font-medium text-red-500">
          {error}
        </p>
      )}
    </label>
  );
}
