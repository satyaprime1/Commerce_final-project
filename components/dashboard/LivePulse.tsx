'use client';

import { useEffect, useMemo, useState } from 'react';
import { TrendingUp } from 'lucide-react';
import { RevenueChart, type RevenuePoint } from '@/components/charts/RevenueChart';

type PulseRow = {
  readonly id: string;
  readonly title: string;
  readonly amount: number;
  readonly createdAt: string;
};

type LivePulseProps = {
  readonly href: string;
  readonly title: string;
  readonly subtitle?: string;
};

/**
 * Polls an orders endpoint and renders a clean 7-day revenue analytics chart.
 */
export function LivePulse({ href, title, subtitle = 'Last 7 days order volume' }: LivePulseProps): JSX.Element {
  const [rows, setRows] = useState<PulseRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    async function load(): Promise<void> {
      try {
        const response = await fetch(href);
        const json = (await response.json()) as {
          success?: boolean;
          data?: { rows?: Array<Record<string, unknown>> };
        };
        if (!json.success || !json.data?.rows || cancelled) {
          return;
        }
        const next = json.data.rows.map((row) => ({
          id: String(row.orderId ?? row.id ?? ''),
          title: String(row.productTitle ?? 'Order'),
          amount:
            Number(row.totalMinor ?? 0) / 1_000_000 ||
            Number(String(row.amount ?? row.total ?? '0').replace(/[^\d.]/g, '')) ||
            0,
          createdAt: String(row.createdAt ?? ''),
        }));
        setRows(next.filter((row) => row.id.length > 0));
      } catch {
        // Keep existing snapshot on transient network failures.
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }
    void load();
    const timer = window.setInterval(() => void load(), 30_000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [href]);

  const series: RevenuePoint[] = useMemo(() => {
    const byDay = new Map<string, { label: string; value: number; count: number }>();
    for (let offset = 6; offset >= 0; offset -= 1) {
      const day = new Date();
      day.setDate(day.getDate() - offset);
      const iso = day.toISOString().slice(0, 10);
      const label = day.toLocaleDateString(undefined, { weekday: 'short' });
      byDay.set(iso, { label, value: 0, count: 0 });
    }
    for (const row of rows) {
      const key = row.createdAt.slice(0, 10);
      const entry = byDay.get(key);
      if (entry) {
        entry.value += row.amount;
        entry.count += 1;
      }
    }
    return [...byDay.values()];
  }, [rows]);

  const total7d = useMemo(() => series.reduce((sum, item) => sum + item.value, 0), [series]);
  const orders7d = useMemo(() => series.reduce((sum, item) => sum + (item.count ?? 0), 0), [series]);

  return (
    <section className="rounded-[var(--r-lg)] border border-[var(--border)] bg-[var(--bg-card)] p-5 shadow-[var(--shadow-card)]">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-semibold text-[var(--text-0)]">{title}</h2>
            <span className="inline-flex items-center gap-1 rounded-full bg-[var(--accent-surface)] px-2 py-0.5 text-[11px] font-medium text-[var(--accent)]">
              <TrendingUp size={11} aria-hidden="true" />
              7D Live
            </span>
          </div>
          <p className="mt-0.5 text-xs text-[var(--text-2)]">{subtitle}</p>
        </div>
        <div className="text-right">
          <p className="text-lg font-semibold tabular-nums text-[var(--text-0)]">
            {total7d.toFixed(2)} USDT
          </p>
          <p className="text-xs text-[var(--text-2)]">
            {orders7d} {orders7d === 1 ? 'order' : 'orders'} in 7d
          </p>
        </div>
      </div>
      {loading ? (
        <div className="skeleton shimmer h-[200px] w-full rounded-[var(--r-md)]" />
      ) : (
        <RevenueChart data={series} height={200} />
      )}
    </section>
  );
}
