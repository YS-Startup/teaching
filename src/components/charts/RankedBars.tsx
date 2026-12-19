export interface BarRow {
  label: string;
  value: number;
  /** Text shown at the bar's tip. */
  display: string;
  detail?: string;
}

/**
 * Ranked horizontal bars for comparing magnitudes. One hue for every bar:
 * the length carries the value, so colour is not asked to repeat it.
 * Each bar is at most 24px thick, square at the baseline and rounded at the tip.
 */
export function RankedBars({ rows, max }: { rows: BarRow[]; max?: number }) {
  if (rows.length === 0) return null;
  const top = max ?? Math.max(...rows.map((row) => row.value), 1);
  return (
    <ul className="space-y-3">
      {rows.map((row) => {
        const width = Math.max(row.value > 0 ? 2 : 0, (row.value / top) * 100);
        return (
          <li key={row.label} className="grid grid-cols-[minmax(5rem,9rem)_1fr_auto] items-center gap-3" title={row.detail}>
            <span className="truncate text-sm text-ink">{row.label}</span>
            <span className="block h-4 bg-surface-2" aria-hidden="true">
              <span className="block h-4 rounded-r-[4px] bg-chart-1" style={{ width: `${width}%` }} />
            </span>
            <span className="text-sm font-medium text-ink tabular">{row.display}</span>
          </li>
        );
      })}
    </ul>
  );
}

export interface Segment {
  key: string;
  label: string;
  value: number;
  /** Tailwind background class for the block. */
  colorClass: string;
  icon?: React.ReactNode;
}

/**
 * One whole split into a few parts: a segmented bar with a legend. Every part
 * has a name, a count and a share in the legend, so the split never depends on
 * colour or on hovering.
 */
export function SegmentedBar({ segments, total }: { segments: Segment[]; total: number }) {
  if (total === 0) return null;
  return (
    <div>
      <div className="flex h-7 gap-[2px]">
        {segments
          .filter((segment) => segment.value > 0)
          .map((segment) => (
            <span
              key={segment.key}
              className={`h-7 min-w-[6px] rounded-[4px] ${segment.colorClass}`}
              style={{ flexGrow: segment.value }}
              title={`${segment.label}: ${segment.value} (${Math.round((segment.value / total) * 100)}%)`}
            />
          ))}
      </div>
      <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-2">
        {segments.map((segment) => (
          <li key={segment.key} className="flex items-center gap-2 text-sm">
            {segment.icon}
            <span className="text-ink">{segment.label}</span>
            <span className="font-medium text-ink tabular">
              {segment.value} ({Math.round((segment.value / total) * 100)}%)
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export interface MeterRow {
  label: string;
  value: number;
  display: string;
}

/** Several ratios, each against the same whole: a name, a bar and a figure. */
export function MeterList({ rows }: { rows: MeterRow[] }) {
  if (rows.length === 0) return null;
  return (
    <ul className="space-y-3">
      {rows.map((row) => (
        <li key={row.label}>
          <div className="mb-1 flex items-baseline justify-between gap-3">
            <span className="text-sm text-ink">{row.label}</span>
            <span className="text-sm font-medium text-ink tabular">{row.display}</span>
          </div>
          <span className="block h-2 rounded-full bg-[#cce3fd]" aria-hidden="true">
            <span className="block h-2 rounded-full bg-chart-1" style={{ width: `${Math.round(Math.min(1, Math.max(0, row.value)) * 100)}%` }} />
          </span>
        </li>
      ))}
    </ul>
  );
}
