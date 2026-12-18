/**
 * @file app/(dashboard)/reseller/page.tsx
 *
 * Reseller dashboard home: period KPIs, revenue analytics, recent orders, wallet ring, and AI insights.
 *
 * @module Dashboard
 */

'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import {
  ArrowUpRight,
  Bot,
  Brain,
  Check,
  Package,
  ShoppingBag,
  Sparkles,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { DashboardHero } from '@/components/dashboard/DashboardHero';
import { LivePulse } from '@/components/dashboard/LivePulse';
import { DonutChart } from '@/components/charts/DonutChart';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { DocumentTitle } from '@/components/ui/DocumentTitle';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState, SkeletonPage } from '@/components/ui/fetch-states';
import { PeriodPills } from '@/components/ui/period-pills';
import { StatCard } from '@/components/ui/stat-card';
import { formatRelativeTime } from '@/lib/relative-time';
import { formatUsdt } from '@/lib/money';
import { API_ROUTES, ROUTES } from '@/lib/navigation';
import type { DashboardPeriod } from '@/lib/period';

type Overview = {
  readonly period: DashboardPeriod;
  readonly storeName: string;
  readonly profileStatus: string;
  readonly tenantStatus?: string;
  readonly stats: {
    readonly revenueMinor: string;
    readonly paidOrders: number;
    readonly pendingOrders: number;
    readonly productsListed: number;
    readonly walletAvailableMinor: string;
  };
  readonly recent: ReadonlyArray<{
    readonly id: string;
    readonly productTitle: string;
    readonly total: string;
    readonly paymentStatus: string;
    readonly createdAt: string;
  }>;
};

function statusVariant(status: string): 'success' | 'warning' | 'danger' | 'neutral' {
  if (status === 'verified' || status === 'ready' || status === 'paid') {
    return 'success';
  }
  if (status === 'failed' || status === 'canceled' || status === 'expired') {
    return 'danger';
  }
  if (status === 'awaiting' || status === 'pending_verification' || status === 'queued') {
    return 'warning';
  }
  return 'neutral';
}

function StoreInsightPreview(): JSX.Element {
  const [insight, setInsight] = useState<string | null>(null);
  const [degraded, setDegraded] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    void fetch(API_ROUTES.intelligenceStore, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    })
      .then(async (res) => (await res.json()) as { intelligence?: string | null; degraded?: boolean })
      .then((json) => {
        if (cancelled) return;
        setInsight(typeof json.intelligence === 'string' ? json.intelligence : null);
        setDegraded(json.degraded === true);
      })
      .catch(() => {
        if (!cancelled) setDegraded(true);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <Card>
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-[var(--r-md)] bg-[var(--accent-surface)] text-[var(--accent)]">
            <Brain size={14} aria-hidden="true" />
          </span>
          <h2 className="text-sm font-semibold text-[var(--text-0)]">Store Memory Insights</h2>
        </div>
        <Badge variant={degraded ? 'warning' : 'accent'} dot>
          {degraded ? 'Standby' : 'Hindsight'}
        </Badge>
      </div>
      <div className="mt-3">
        {loading ? (
          <div className="space-y-2">
            <div className="skeleton h-3.5 w-full rounded" />
            <div className="skeleton h-3.5 w-3/4 rounded" />
          </div>
        ) : insight ? (
          <p className="line-clamp-4 text-xs leading-relaxed text-[var(--text-1)]">{insight}</p>
        ) : (
          <p className="text-xs leading-relaxed text-[var(--text-2)]">
            {degraded
              ? 'Buyer Memory is currently offline. Store-level recommendations will appear here when connected.'
              : 'No store insights yet. As customers interact with your bot, Hexa AI learns preferences and objections.'}
          </p>
        )}
      </div>
      <div className="mt-4 flex items-center justify-between border-t border-[var(--border)] pt-3">
        <Link
          href={ROUTES.reseller.intelligence}
          className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent)] hover:underline"
        >
          Customer Intelligence <ArrowUpRight size={13} aria-hidden="true" />
        </Link>
        <Link
          href={ROUTES.reseller.assistant}
          className="inline-flex items-center gap-1 text-xs font-medium text-[var(--text-2)] hover:text-[var(--text-0)]"
        >
          <Sparkles size={12} aria-hidden="true" /> Ask Hexa AI
        </Link>
      </div>
    </Card>
  );
}

export default function ResellerDashboardPage(): JSX.Element {
  const [period, setPeriod] = useState<DashboardPeriod>('today');
  const [data, setData] = useState<Overview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [storeName, setStoreName] = useState('');
  const [savingName, setSavingName] = useState(false);

  const load = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`${API_ROUTES.resellerOverview}?period=${period}`);
      const json = (await response.json()) as {
        success: boolean;
        data?: Overview;
        error?: { message: string };
      };
      if (!json.success || !json.data) {
        setError(json.error?.message ?? 'Unable to load dashboard');
        return;
      }
      setData(json.data);
      setStoreName(json.data.storeName);
    } catch {
      setError('Unable to load dashboard');
    } finally {
      setLoading(false);
    }
  }, [period]);

  useEffect(() => {
    void load();
  }, [load]);

  async function saveName(): Promise<void> {
    setSavingName(true);
    try {
      const res = await fetch(API_ROUTES.resellerSettings, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ storeName }),
      });
      if (!res.ok) {
        toast.error('Unable to save store name');
        return;
      }
      toast.success('Store name saved');
      await load();
    } finally {
      setSavingName(false);
    }
  }

  return (
    <div className="space-y-6">
      <DocumentTitle title="Overview — Hexo Elite Commerce" />
      <DashboardHero
        subtitle="Store performance, orders, wallet balance, and buyer memory insights"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <PeriodPills value={period} onChange={setPeriod} />
            <Link href={ROUTES.reseller.assistant} className="ab-btn-secondary">
              <Sparkles size={15} className="text-[var(--accent)]" aria-hidden="true" />
              Ask Hexa AI
            </Link>
          </div>
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--r-lg)] border border-[var(--border)] bg-[var(--bg-card)] px-4 py-3 shadow-[var(--shadow-card)]">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="text-xs font-medium text-[var(--text-2)]">Store name</span>
          <input
            value={storeName}
            onChange={(event) => setStoreName(event.target.value)}
            className="ab-input h-8 w-56 text-sm font-medium"
            aria-label="Store name"
          />
          <button
            type="button"
            onClick={() => void saveName()}
            disabled={savingName}
            className="ab-btn-secondary h-8 px-3 text-xs"
          >
            {savingName ? 'Saving…' : <><Check size={13} aria-hidden="true" /> Save</>}
          </button>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link href={ROUTES.reseller.products} className="ab-btn-primary h-8 px-3 text-xs">
            <Package size={13} aria-hidden="true" /> Add Products
          </Link>
          <Link href={ROUTES.reseller.deposits} className="ab-btn-secondary h-8 px-3 text-xs">
            <Wallet size={13} aria-hidden="true" /> Deposit Funds
          </Link>
          <Link href={ROUTES.reseller.bot} className="ab-btn-secondary h-8 px-3 text-xs">
            <Bot size={13} aria-hidden="true" /> Configure Bot
          </Link>
        </div>
      </div>

      {data?.profileStatus === 'pending' || data?.tenantStatus === 'pending' ? (
        <div className="rounded-[var(--r-md)] border border-[var(--amber)]/25 bg-[var(--amber-soft)] px-4 py-3 text-xs font-medium text-[var(--amber)]">
          Account pending owner activation. Contact platform support.
        </div>
      ) : null}
      {data?.tenantStatus === 'suspended' ? (
        <div className="rounded-[var(--r-md)] border border-[var(--red)]/25 bg-[var(--red-soft)] px-4 py-3 text-xs font-medium text-[var(--red)]">
          Account suspended. Contact platform support.
        </div>
      ) : null}

      {error ? <ErrorState message={error} onRetry={() => void load()} /> : null}
      {loading || !data ? loading ? <SkeletonPage /> : null : <ResellerDashboardBody data={data} />}
    </div>
  );
}

function ResellerDashboardBody({ data }: { readonly data: Overview }): JSX.Element {
  const available = formatUsdt(BigInt(data.stats.walletAvailableMinor));
  const totalOrders = data.stats.paidOrders + data.stats.pendingOrders;
  const conversionRate = totalOrders > 0 ? Math.round((data.stats.paidOrders / totalOrders) * 100) : 0;

  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Revenue (paid)"
          value={formatUsdt(BigInt(data.stats.revenueMinor))}
          trend={`${data.stats.paidOrders} paid orders`}
          {...(data.stats.paidOrders > 0 ? { trendPositive: true } : {})}
          icon={<Wallet size={16} />}
        />
        <StatCard
          label="Paid Orders"
          value={String(data.stats.paidOrders)}
          trend={`${data.stats.pendingOrders} awaiting · ${conversionRate}% conversion`}
          icon={<ShoppingBag size={16} />}
        />
        <StatCard
          label="Products Listed"
          value={String(data.stats.productsListed)}
          trend="Visible in Telegram bot"
          icon={<Package size={16} />}
        />
        <StatCard
          label="Wallet Balance"
          value={available}
          trend="Available wholesale USDT"
          icon={<TrendingUp size={16} />}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <LivePulse
            href="/api/reseller/orders?period=month&pageSize=100"
            title="Store Revenue Analytics"
            subtitle="Daily store sales over the past 7 days"
          />
        </div>
        <div className="space-y-4">
          <StoreInsightPreview />
          <Card className="flex flex-col items-center">
            <div className="mb-3 flex w-full items-center justify-between">
              <h2 className="text-sm font-semibold text-[var(--text-0)]">Wallet Balance</h2>
              <Link href={ROUTES.reseller.deposits} className="text-xs font-medium text-[var(--accent)] hover:underline">
                Top up
              </Link>
            </div>
            <DonutChart
              value={100}
              total={available.replace(' USDT', '')}
              label="USDT available"
              color="var(--success)"
              segments={[{ value: 100, color: 'var(--success)', label: 'Available' }]}
            />
            <div className="mt-4 w-full border-t border-[var(--border)] pt-3 text-xs text-[var(--text-2)]">
              <p className="flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-[var(--success)]" /> Available credit
                </span>
                <span className="font-mono font-medium text-[var(--text-0)]">{available}</span>
              </p>
            </div>
          </Card>
        </div>
      </div>

      <Card padding="p-0">
        <div className="flex items-center justify-between border-b border-[var(--border)] px-5 py-3.5">
          <div>
            <h2 className="text-sm font-semibold text-[var(--text-0)]">Recent Orders</h2>
            <p className="text-xs text-[var(--text-2)]">Latest customer transactions for the selected period</p>
          </div>
          <Link
            href={ROUTES.reseller.orders}
            className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent)] hover:underline"
          >
            View all <ArrowUpRight size={13} aria-hidden="true" />
          </Link>
        </div>
        {data.recent.length === 0 ? (
          <div className="p-5">
            <EmptyState
              title="No orders yet"
              description="Orders will appear here when customers purchase from your Telegram bot."
              action={{ label: 'Configure Bot', href: ROUTES.reseller.bot }}
            />
          </div>
        ) : (
          <ul className="divide-y divide-[var(--border)]">
            {data.recent.map((row) => (
              <li
                key={row.id}
                className="flex items-center justify-between gap-4 px-5 py-3 transition-colors hover:bg-[var(--bg-raised)]/60"
              >
                <div className="min-w-0">
                  <Link
                    href={ROUTES.reseller.orderDetail(row.id)}
                    className="truncate text-sm font-medium text-[var(--text-0)] hover:text-[var(--accent)]"
                  >
                    {row.productTitle}
                  </Link>
                  <p className="text-xs text-[var(--text-2)]">{formatRelativeTime(row.createdAt)}</p>
                </div>
                <div className="flex shrink-0 items-center gap-3">
                  <Badge variant={statusVariant(row.paymentStatus)} dot>
                    {row.paymentStatus.replaceAll('_', ' ')}
                  </Badge>
                  <span className="font-mono text-xs font-medium text-[var(--text-0)]">
                    {formatUsdt(BigInt(row.total))}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}
