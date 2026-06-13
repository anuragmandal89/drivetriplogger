"use client";

import type { TripFilter } from "@/lib/types";

const TABS: { value: TripFilter; label: string }[] = [
  { value: "all", label: "All trips" },
  { value: "memorable", label: "Memorable" },
];

export function FilterTabs({
  value,
  counts,
  onChange,
}: {
  value: TripFilter;
  counts: Record<TripFilter, number>;
  onChange: (next: TripFilter) => void;
}) {
  return (
    <div
      role="tablist"
      aria-label="Filter trips"
      className="inline-flex items-center gap-1 rounded-xl border border-navy-100 bg-white p-1 shadow-sm"
    >
      {TABS.map((tab) => {
        const active = value === tab.value;
        return (
          <button
            key={tab.value}
            role="tab"
            aria-selected={active}
            onClick={() => onChange(tab.value)}
            className={[
              "focus-ring relative flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition-colors duration-200",
              active
                ? "bg-navy-700 text-white shadow-sm"
                : "text-navy-500 hover:bg-navy-50 hover:text-navy-700",
            ].join(" ")}
          >
            {tab.label}
            <span
              className={[
                "rounded-full px-1.5 py-0.5 text-xs font-semibold tabular-nums transition-colors",
                active ? "bg-white/20 text-white" : "bg-navy-100 text-navy-500",
              ].join(" ")}
            >
              {counts[tab.value]}
            </span>
          </button>
        );
      })}
    </div>
  );
}
