import { StatusBadge } from "@/components/ui/StatusBadge";
import { shortDate } from "@/lib/format";
import type { AttendanceRecord } from "@/lib/domain/attendance";

const CELL: Record<string, string> = {
  present: "bg-good-soft text-good-ink",
  absent: "bg-critical-soft text-critical-ink",
  late: "bg-warn-soft text-warn-ink",
  excused: "bg-surface-2 text-ink-2",
};
const LETTER: Record<string, string> = { present: "P", absent: "A", late: "L", excused: "E" };

/**
 * The last school days as a strip of lettered cells. The letter and the
 * legend carry the meaning; colour only reinforces it.
 */
export function AttendanceStrip({ records, labels }: { records: AttendanceRecord[]; labels: Record<string, string> }) {
  if (records.length === 0) return null;
  return (
    <div>
      <ol className="flex flex-wrap gap-1.5">
        {records.map((record) => (
          <li
            key={record.date}
            className={`flex h-7 w-7 items-center justify-center rounded text-xs font-semibold ${CELL[record.status] ?? CELL.excused}`}
            title={`${shortDate(record.date)}: ${labels[record.status] ?? record.status}`}
          >
            <span aria-hidden="true">{LETTER[record.status] ?? "?"}</span>
            <span className="sr-only">
              {shortDate(record.date)}: {labels[record.status] ?? record.status}
            </span>
          </li>
        ))}
      </ol>
      <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-xs">
        {(["present", "late", "absent", "excused"] as const).map((status) => (
          <li key={status} className="flex items-center gap-1.5">
            <span className={`inline-flex h-5 w-5 items-center justify-center rounded font-semibold ${CELL[status]}`} aria-hidden="true">
              {LETTER[status]}
            </span>
            <span className="text-ink-2">{labels[status]}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Legend-only variant used where the strip is described in text. */
export function AttendanceLegend({ labels }: { labels: Record<string, string> }) {
  return (
    <div className="flex flex-wrap gap-2">
      {(["present", "late", "absent", "excused"] as const).map((status) => (
        <StatusBadge key={status} status={status} label={labels[status]} />
      ))}
    </div>
  );
}
