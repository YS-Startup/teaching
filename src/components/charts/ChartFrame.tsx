"use client";

import { useState, type ReactNode } from "react";
import { useLanguage } from "@/components/i18n/LanguageProvider";

export interface ChartTable {
  columns: string[];
  rows: (string | number)[][];
}

/**
 * Frame for every chart: title, one-sentence description, the chart itself,
 * and a table view with the same numbers. The table is the accessible
 * equivalent, so no value is reachable only by hovering.
 */
export function ChartFrame({
  title,
  description,
  legend,
  children,
  table,
}: {
  title: string;
  description: string;
  legend?: ReactNode;
  children: ReactNode;
  table: ChartTable;
}) {
  const { t } = useLanguage();
  const [showTable, setShowTable] = useState(false);
  return (
    <figure className="bg-surface border border-line rounded-lg p-4">
      <figcaption className="mb-3">
        <p className="text-base font-semibold text-ink">{title}</p>
        <p className="text-sm text-ink-2">{description}</p>
      </figcaption>
      {legend}
      {showTable ? (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <caption className="sr-only">{title}</caption>
            <thead>
              <tr className="border-b border-line text-left text-ink-2">
                {table.columns.map((column) => (
                  <th key={column} scope="col" className="py-2 pr-4 font-medium">
                    {column}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {table.rows.map((row, index) => (
                <tr key={index} className="border-b border-line last:border-b-0">
                  {row.map((cell, cellIndex) => (
                    <td key={cellIndex} className="py-2 pr-4 tabular">
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        children
      )}
      <button
        type="button"
        onClick={() => setShowTable((value) => !value)}
        aria-pressed={showTable}
        className="mt-3 min-h-9 rounded-md px-2 text-sm font-medium text-brand underline underline-offset-2 hover:text-brand-strong"
      >
        {showTable ? t("common.chartView") : t("common.tableView")}
      </button>
    </figure>
  );
}
