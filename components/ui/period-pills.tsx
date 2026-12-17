/**
 * @file components/ui/period-pills.tsx
 *
 * Today / Yesterday / Week / Month / Lifetime segmented control.
 *
 * @module Components
 */

'use client';

import type { DashboardPeriod } from '@/lib/period';

export const PERIOD_OPTIONS: ReadonlyArray<{ readonly id: DashboardPeriod; readonly label: string }> = [
  { id: 'today', label: 'Today' },
  { id: 'yesterday', label: 'Yesterday' },
  { id: 'week', label: '7D' },
  { id: 'month', label: '30D' },
  { id: 'lifetime', label: 'All' },
];

type PeriodPillsProps = {
  readonly value: DashboardPeriod;
  readonly onChange: (period: DashboardPeriod) => void;
};

/**
 * Renders the dashboard period filter as a crisp segmented control.
 */
export function PeriodPills({ value, onChange }: PeriodPillsProps): JSX.Element {
  return (
    <div className="inline-flex flex-wrap items-center gap-0.5 rounded-[var(--r-md)] border border-[var(--border)] bg-[var(--bg-raised)] p-0.5">
      {PERIOD_OPTIONS.map((item) => {
        const isActive = value === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onChange(item.id)}
            className={`inline-flex cursor-pointer items-center rounded-[6px] px-2.5 py-1 text-xs font-medium transition-all ${
              isActive
                ? 'bg-[var(--bg-card)] text-[var(--text-0)] shadow-sm'
                : 'text-[var(--text-2)] hover:text-[var(--text-0)]'
            }`}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
}

export default PeriodPills;
