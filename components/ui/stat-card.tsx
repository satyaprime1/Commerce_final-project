'use client';

import type { ReactNode } from 'react';
import { AnimatedCounter } from '@/components/motion/AnimatedCounter';

type StatCardProps = {
  readonly label: string;
  readonly value: string;
  readonly trend?: string;
  readonly trendPositive?: boolean;
  readonly icon?: ReactNode;
  readonly chart?: ReactNode;
  readonly delay?: number;
};

/**
 * Clean SaaS KPI metric card with tabular numerals, subtle icon container, and trend line.
 */
export function StatCard({
  label,
  value,
  trend,
  trendPositive,
  icon,
  chart,
}: StatCardProps): JSX.Element {
  const trendColor =
    trendPositive === undefined
      ? 'text-[var(--text-2)]'
      : trendPositive
        ? 'text-[var(--green)]'
        : 'text-[var(--red)]';
  const parsed = parseStatValue(value);

  return (
    <article className="rounded-[var(--r-lg)] border border-[var(--border)] bg-[var(--bg-card)] p-5 shadow-[var(--shadow-card)] transition-shadow duration-150 hover:shadow-[var(--shadow-md)]">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs font-medium text-[var(--text-2)]">{label}</p>
        {icon ? (
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--r-md)] border border-[var(--border)] bg-[var(--bg-raised)] text-[var(--text-2)]">
            {icon}
          </span>
        ) : null}
      </div>
      <p className="mt-2.5 text-2xl font-semibold tracking-tight tabular-nums text-[var(--text-0)]">
        {parsed ? (
          <AnimatedCounter
            value={parsed.num}
            prefix={parsed.prefix}
            suffix={parsed.suffix}
            decimals={parsed.decimals}
          />
        ) : (
          value
        )}
      </p>
      {trend ? (
        <p className={`mt-1.5 text-xs font-medium ${trendColor}`}>{trend}</p>
      ) : null}
      {chart ? <div className="mt-3">{chart}</div> : null}
    </article>
  );
}

function parseStatValue(value: string): { num: number; prefix: string; suffix: string; decimals: number } | null {
  const match = /^([^0-9-]*)(-?\d+(?:\.\d+)?)(.*)$/.exec(value.trim());
  if (match === null) {
    return null;
  }
  const raw = match[2];
  if (raw === undefined) {
    return null;
  }
  const decimals = raw.includes('.') ? (raw.split('.')[1]?.length ?? 0) : 0;
  return { prefix: match[1] ?? '', num: Number(raw), suffix: match[3] ?? '', decimals };
}

export default StatCard;
