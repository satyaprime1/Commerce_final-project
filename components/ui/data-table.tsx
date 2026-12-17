/**
 * @file components/ui/data-table.tsx
 *
 * Clean SaaS data table with sticky/tracked headers, hover states, and empty state.
 *
 * @module Components
 */

import type { ReactNode } from 'react';
import { Inbox } from 'lucide-react';

export type DataTableColumn<T> = {
  readonly key: string;
  readonly header: string;
  readonly render: (row: T) => ReactNode;
  readonly align?: 'left' | 'right';
};

type DataTableProps<T> = {
  readonly columns: ReadonlyArray<DataTableColumn<T>>;
  readonly rows: ReadonlyArray<T>;
  readonly emptyMessage: string;
  readonly rowKey: (row: T) => string;
};

/**
 * Renders a crisp bordered data table or a clean empty state.
 */
export function DataTable<T>({ columns, rows, emptyMessage, rowKey }: DataTableProps<T>): JSX.Element {
  if (rows.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-[var(--r-lg)] border border-[var(--border)] bg-[var(--bg-card)] px-6 py-12 text-center shadow-[var(--shadow-card)]">
        <span className="mb-3 flex h-10 w-10 items-center justify-center rounded-[var(--r-md)] border border-[var(--border)] bg-[var(--bg-raised)] text-[var(--text-3)]">
          <Inbox size={18} aria-hidden="true" />
        </span>
        <p className="text-sm font-medium text-[var(--text-1)]">{emptyMessage}</p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-[var(--r-lg)] border border-[var(--border)] bg-[var(--bg-card)] shadow-[var(--shadow-card)]">
      <div className="overflow-x-auto">
        <table className="min-w-full text-left text-sm">
          <thead>
            <tr className="border-b border-[var(--border)] bg-[var(--bg-raised)]/60">
              {columns.map((column) => (
                <th
                  key={column.key}
                  className={`whitespace-nowrap px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-2)] ${
                    column.align === 'right' ? 'text-right' : 'text-left'
                  }`}
                >
                  {column.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border)]">
            {rows.map((row) => (
              <tr
                key={rowKey(row)}
                className="transition-colors duration-100 hover:bg-[var(--bg-raised)]/60"
              >
                {columns.map((column) => (
                  <td
                    key={column.key}
                    className={`px-4 py-3 text-sm text-[var(--text-0)] ${
                      column.align === 'right' ? 'text-right' : 'text-left'
                    }`}
                  >
                    {column.render(row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default DataTable;
