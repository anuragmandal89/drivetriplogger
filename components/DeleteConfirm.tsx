"use client";

import { TrashIcon } from "./icons";

// Inline confirmation that swaps in place of the delete button — no modal.
export function DeleteConfirm({
  busy,
  onConfirm,
  onCancel,
}: {
  busy: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <div className="flex animate-fade-in items-center gap-1.5 rounded-lg bg-red-50 p-1 ring-1 ring-inset ring-red-100">
      <span className="px-1.5 text-xs font-medium text-red-600">Delete?</span>
      <button
        onClick={onConfirm}
        disabled={busy}
        className="focus-ring rounded-md bg-red-600 px-2.5 py-1 text-xs font-semibold text-white transition-colors hover:bg-red-700 disabled:opacity-60"
      >
        {busy ? "Deleting…" : "Yes"}
      </button>
      <button
        onClick={onCancel}
        disabled={busy}
        className="focus-ring rounded-md px-2.5 py-1 text-xs font-semibold text-navy-600 transition-colors hover:bg-white disabled:opacity-60"
      >
        Cancel
      </button>
    </div>
  );
}

export function DeleteTriggerButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      aria-label="Delete trip"
      className="focus-ring rounded-lg p-2 text-navy-400 transition-colors hover:bg-red-50 hover:text-red-600"
    >
      <TrashIcon className="h-4 w-4" />
    </button>
  );
}
