import type { ReactNode } from "react";
import { AiDraftHeading } from "./SummaryList";

export { CopyDraftButton } from "./CopyDraftButton";

/**
 * The box an AI draft is shown in: labelled as AI, with a note on who sees
 * it. Every draft a person reviews sits in one of these.
 */
export function DraftPanel({
  title,
  note,
  live = true,
  children,
}: {
  title: string;
  note?: string;
  /** Whether a screen reader announces the panel when it appears. Off when several arrive one after another. */
  live?: boolean;
  children: ReactNode;
}) {
  return (
    <div role={live ? "status" : undefined} className="space-y-3 rounded-md border border-line bg-surface-2 p-3">
      <AiDraftHeading title={title} note={note} />
      {children}
    </div>
  );
}
