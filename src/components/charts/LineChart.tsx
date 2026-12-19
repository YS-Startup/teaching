"use client";

import { useState, type KeyboardEvent, type PointerEvent } from "react";

export interface LinePoint {
  label: string;
  value: number;
}

const WIDTH = 640;
const HEIGHT = 220;
const PAD = { left: 52, right: 64, top: 14, bottom: 34 };

/**
 * A single-series line for change over time. One series, so no legend: the
 * title names it. The last point is labelled directly; the crosshair and the
 * keyboard (arrow keys) reveal the others, and the table view has them all.
 * Values are rates between 0 and 1, shown as percentages.
 */
export function LineChart({
  points,
  format = "percent",
  ariaLabel,
}: {
  points: LinePoint[];
  /** Named here rather than passed as a function, which cannot cross the server/client boundary. */
  format?: "percent" | "number";
  ariaLabel: string;
}) {
  const [active, setActive] = useState<number | null>(null);
  if (points.length === 0) return null;
  const formatValue = (value: number) =>
    format === "percent" ? `${Math.round(value * 100)}%` : String(Math.round(value * 100) / 100);

  const plotW = WIDTH - PAD.left - PAD.right;
  const plotH = HEIGHT - PAD.top - PAD.bottom;
  const values = points.map((point) => point.value);
  // Lines do not need a zero baseline; the axis labels show the range plainly.
  const min = Math.max(0, Math.floor((Math.min(...values) - 0.02) * 20) / 20);
  const max = Math.min(1, Math.ceil((Math.max(...values) + 0.01) * 20) / 20);
  const span = max - min || 1;
  const step = span <= 0.1 ? 0.05 : span <= 0.25 ? 0.1 : 0.25;
  const ticks: number[] = [];
  for (let tick = min; tick <= max + 1e-9; tick += step) ticks.push(Number(tick.toFixed(4)));

  const x = (index: number) => PAD.left + (points.length === 1 ? plotW / 2 : (index / (points.length - 1)) * plotW);
  const y = (value: number) => PAD.top + plotH - ((value - min) / span) * plotH;
  const path = points.map((point, index) => `${index === 0 ? "M" : "L"}${x(index).toFixed(1)} ${y(point.value).toFixed(1)}`).join(" ");
  const area = `${path} L${x(points.length - 1).toFixed(1)} ${(PAD.top + plotH).toFixed(1)} L${x(0).toFixed(1)} ${(PAD.top + plotH).toFixed(1)} Z`;
  const last = points.length - 1;

  function onPointerMove(event: PointerEvent<SVGSVGElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    const svgX = ((event.clientX - rect.left) / rect.width) * WIDTH;
    const index = Math.round(((svgX - PAD.left) / plotW) * last);
    setActive(Math.min(last, Math.max(0, index)));
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "ArrowRight") setActive(Math.min(last, (active ?? -1) + 1));
    else if (event.key === "ArrowLeft") setActive(Math.max(0, (active ?? last + 1) - 1));
    else if (event.key === "Home") setActive(0);
    else if (event.key === "End") setActive(last);
    else if (event.key === "Escape") setActive(null);
    else return;
    event.preventDefault();
  }

  const activePoint = active === null ? null : points[active];
  const activeX = active === null ? 0 : (x(active) / WIDTH) * 100;

  return (
    <>
    <div
      className="relative"
      tabIndex={0}
      role="img"
      aria-label={ariaLabel}
      onKeyDown={onKeyDown}
      onFocus={() => setActive((current) => current ?? last)}
      onBlur={() => setActive(null)}
    >
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        className="block h-auto w-full"
        onPointerMove={onPointerMove}
        onPointerLeave={() => setActive(null)}
        aria-hidden="true"
      >
        {ticks.map((tick) => (
          <g key={tick}>
            <line x1={PAD.left} x2={WIDTH - PAD.right} y1={y(tick)} y2={y(tick)} stroke="var(--chart-grid)" strokeWidth={1} />
            <text x={PAD.left - 8} y={y(tick) + 4} textAnchor="end" fontSize={11} fill="var(--chart-text)" className="tabular">
              {formatValue(tick)}
            </text>
          </g>
        ))}
        <line x1={PAD.left} x2={WIDTH - PAD.right} y1={PAD.top + plotH} y2={PAD.top + plotH} stroke="var(--chart-axis)" strokeWidth={1} />
        <path d={area} fill="var(--chart-1)" fillOpacity={0.1} />
        <path d={path} fill="none" stroke="var(--chart-1)" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
        {points.map((point, index) => (
          <text
            key={point.label}
            x={x(index)}
            y={HEIGHT - 10}
            textAnchor="middle"
            fontSize={11}
            fill="var(--chart-text)"
            className="tabular"
          >
            {point.label}
          </text>
        ))}
        {active !== null ? (
          <>
            <line x1={x(active)} x2={x(active)} y1={PAD.top} y2={PAD.top + plotH} stroke="var(--chart-axis)" strokeWidth={1} />
            <circle cx={x(active)} cy={y(points[active].value)} r={5} fill="var(--chart-1)" stroke="var(--surface)" strokeWidth={2} />
          </>
        ) : null}
        <circle cx={x(last)} cy={y(points[last].value)} r={5} fill="var(--chart-1)" stroke="var(--surface)" strokeWidth={2} />
        <text x={x(last) + 10} y={y(points[last].value) + 4} fontSize={12} fontWeight={600} fill="var(--text)">
          {formatValue(points[last].value)}
        </text>
      </svg>
      {activePoint ? (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 -translate-x-1/2 rounded-md border border-line bg-surface px-2 py-1 text-xs shadow-sm"
          style={{ left: `${Math.min(88, Math.max(12, activeX))}%` }}
        >
          <p className="font-semibold text-ink">{formatValue(activePoint.value)}</p>
          <p className="text-ink-2">{activePoint.label}</p>
        </div>
      ) : null}
    </div>
    <p className="sr-only" aria-live="polite">
      {activePoint ? `${activePoint.label}: ${formatValue(activePoint.value)}` : ""}
    </p>
    </>
  );
}
