import { CalendarPlus } from "lucide-react";

/**
 * Download links for the .ics calendar export. They are plain anchors on
 * purpose: the browser must follow the file download, not the router.
 */

export function AddToCalendarLink({
  kind,
  id,
  label,
  itemTitle,
}: {
  kind: "event" | "assignment";
  id: string;
  label: string;
  /** Named for screen readers when several of these links sit in one list. */
  itemTitle?: string;
}) {
  // The title is a description, not part of the link's name: a link whose name
  // repeats the item title would be indistinguishable from the link to the item.
  const descId = `calendar-${kind}-${id}-item`;
  return (
    <>
      <a
        href={`/api/calendar?${kind}=${encodeURIComponent(id)}`}
        download
        aria-describedby={itemTitle ? descId : undefined}
        className="inline-flex min-h-6 items-center gap-1 text-sm text-brand underline underline-offset-2"
      >
        <CalendarPlus aria-hidden="true" className="h-4 w-4 shrink-0" />
        {label}
      </a>
      {itemTitle ? (
        <span id={descId} className="sr-only">
          {itemTitle}
        </span>
      ) : null}
    </>
  );
}

export function DownloadCalendarLink({ label }: { label: string }) {
  return (
    <a
      href="/api/calendar"
      download
      className="inline-flex min-h-9 items-center gap-2 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-medium text-ink hover:bg-surface-2"
    >
      <CalendarPlus aria-hidden="true" className="h-4 w-4 shrink-0" />
      {label}
    </a>
  );
}
