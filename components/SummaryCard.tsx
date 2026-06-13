import type { TripSummary } from "@/lib/types";
import { CarIcon, GaugeIcon, StarIcon } from "./icons";

function StatBlock({
  label,
  value,
  hint,
  icon,
  accent,
}: {
  label: string;
  value: string;
  hint: string;
  icon: React.ReactNode;
  accent?: boolean;
}) {
  return (
    <div className="flex items-center gap-4 p-5 sm:p-6">
      <div
        className={[
          "flex h-12 w-12 shrink-0 items-center justify-center rounded-xl",
          accent
            ? "bg-amber-100 text-amber-500"
            : "bg-navy-700 text-white shadow-sm",
        ].join(" ")}
      >
        {icon}
      </div>
      <div className="min-w-0">
        <div className="text-2xl font-semibold tracking-tight text-navy-800 sm:text-3xl">
          {value}
        </div>
        <div className="text-sm font-medium text-navy-500">{label}</div>
        <div className="mt-0.5 text-xs text-navy-400">{hint}</div>
      </div>
    </div>
  );
}

export function SummaryCard({ summary }: { summary: TripSummary }) {
  const avg =
    summary.totalTrips > 0
      ? summary.totalDistance / summary.totalTrips
      : 0;

  return (
    <section
      aria-label="Trip summary"
      className="overflow-hidden rounded-2xl border border-navy-100 bg-white shadow-card"
    >
      <div className="grid divide-navy-100 sm:grid-cols-3 sm:divide-x [&>*:not(:last-child)]:border-b [&>*:not(:last-child)]:border-navy-100 sm:[&>*:not(:last-child)]:border-b-0">
        <StatBlock
          label="Total trips"
          value={summary.totalTrips.toLocaleString()}
          hint={summary.totalTrips === 1 ? "drive logged" : "drives logged"}
          icon={<CarIcon className="h-6 w-6" />}
        />
        <StatBlock
          label="Total distance"
          value={`${summary.totalDistance.toLocaleString(undefined, {
            maximumFractionDigits: 1,
          })}`}
          hint={`miles · ~${avg.toLocaleString(undefined, {
            maximumFractionDigits: 0,
          })} mi avg`}
          icon={<GaugeIcon className="h-6 w-6" />}
        />
        <StatBlock
          label="Memorable"
          value={summary.memorableCount.toLocaleString()}
          hint={
            summary.memorableCount === 1 ? "starred drive" : "starred drives"
          }
          icon={<StarIcon filled className="h-6 w-6" />}
          accent
        />
      </div>
    </section>
  );
}

export function SummaryCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-2xl border border-navy-100 bg-white shadow-card">
      <div className="grid sm:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="flex items-center gap-4 border-b border-navy-100 p-6 last:border-b-0 sm:border-b-0 sm:[&:not(:last-child)]:border-r"
          >
            <div className="skeleton h-12 w-12 rounded-xl" />
            <div className="space-y-2">
              <div className="skeleton h-7 w-20 rounded" />
              <div className="skeleton h-3 w-24 rounded" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
