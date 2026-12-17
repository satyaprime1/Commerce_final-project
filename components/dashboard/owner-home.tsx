/**
 * @file components/dashboard/owner-home.tsx
 *
 * Owner operations overview: KPIs, revenue analytics, recent orders, store performance, and AI insights.
 *
 * @module Components
 */

'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  Bot,
  Brain,
  CheckCircle2,
  KeyRound,
  Package,
  Settings,
  ShoppingBag,
  Sparkles,
  Store,
  Users,
  Wallet,
} from 'lucide-react';
import { DashboardHero } from '@/components/dashboard/DashboardHero';
import { LivePulse } from '@/components/dashboard/LivePulse';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { StatCard } from '@/components/ui/stat-card';
import { formatRelativeTime } from '@/lib/relative-time';
import { API_ROUTES, ROUTES } from '@/lib/navigation';

export type OwnerRecentOrder = {
  readonly id: string;
  readonly productTitle: string;
  readonly reseller: string;
  readonly amount: string;
  readonly method: string;
  readonly status: string;
  readonly createdAt: string;
};

export type OwnerHomeProps = {
  readonly revenueUsdt: string;
  readonly paidOrders: number;
  readonly totalOrders: number;
  readonly pendingOrders: number;
  readonly ordersToday: number;
  readonly paidToday: number;
  readonly fulfillingToday: number;
  readonly productCount: number;
  readonly inStockCount: number;
  readonly lowStockCount: number;
  readonly activeResellers: number;
  readonly pendingResellers: number;
  readonly totalResellers: number;
  readonly totalCustomers: number;
  readonly pendingActions: number;
  readonly completionPercent: number;
  readonly paymentLive: boolean;
  readonly supplierLive: boolean;
  readonly botsConnected: number;
  readonly recentOrders: ReadonlyArray<OwnerRecentOrder>;
  readonly topResellers: ReadonlyArray<{ readonly name: string; readonly revenue: string; readonly orders: number }>;
  readonly topProducts: ReadonlyArray<{ readonly title: string; readonly orders: number }>;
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

function PlatformInsightWidget(): JSX.Element {
  const [insight, setInsight] = useState<string | null>(null);
  const [degraded, setDegraded] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    void fetch(API_ROUTES.intelligencePlatform, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: 'Summarize key store and customer behavior patterns right now.' }),
    })
      .then(async (res) => (await res.json()) as { platformIntelligence?: string | null; degraded?: boolean })
      .then((json) => {
        if (cancelled) return;
        setInsight(typeof json.platformIntelligence === 'string' ? json.platformIntelligence : null);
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
          <h2 className="text-sm font-semibold text-[var(--text-0)]">Hindsight AI Insights</h2>
        </div>
        <Badge variant={degraded ? 'warning' : 'accent'} dot>
          {degraded ? 'Standby' : 'Active'}
        </Badge>
      </div>
      <div className="mt-3">
        {loading ? (
          <div className="space-y-2">
            <div className="skeleton h-3.5 w-full rounded" />
            <div className="skeleton h-3.5 w-4/5 rounded" />
          </div>
        ) : insight ? (
          <p className="line-clamp-4 text-xs leading-relaxed text-[var(--text-1)]">{insight}</p>
        ) : (
          <p className="text-xs leading-relaxed text-[var(--text-2)]">
            {degraded
              ? 'Memory service is offline or not configured. Platform insights will appear automatically once Hindsight responds.'
              : 'No platform patterns recalled yet. Insights populate as orders and customer conversations accrue.'}
          </p>
        )}
      </div>
      <div className="mt-4 flex items-center gap-3 border-t border-[var(--border)] pt-3">
        <Link
          href={ROUTES.owner.intelligence}
          className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent)] hover:underline"
        >
          Open Control Tower <ArrowUpRight size={13} aria-hidden="true" />
        </Link>
        <Link
          href={ROUTES.owner.assistant}
          className="ml-auto inline-flex items-center gap-1 text-xs font-medium text-[var(--text-2)] hover:text-[var(--text-0)]"
        >
          <Sparkles size={12} aria-hidden="true" /> Ask Hexa AI
        </Link>
      </div>
    </Card>
  );
}

export function OwnerHome({
  revenueUsdt,
  paidOrders,
  totalOrders,
  ordersToday,
  paidToday,
  fulfillingToday,
  productCount,
  lowStockCount,
  activeResellers,
  pendingResellers,
  totalCustomers,
  pendingActions,
  completionPercent,
  paymentLive,
  supplierLive,
  botsConnected,
  recentOrders,
  topResellers,
  topProducts,
}: OwnerHomeProps): JSX.Element {
  return (
    <div className="space-y-6">
      <DashboardHero
        subtitle={`${activeResellers} active reseller stores · ${productCount} published products · ${botsConnected} connected bots`}
        badge={
          <Badge variant={paymentLive ? 'success' : 'warning'} dot>
            {paymentLive ? 'Payments Live' : 'Sandbox Mode'}
          </Badge>
        }
        actions={
          <>
            <Link href={ROUTES.owner.assistant} className="ab-btn-secondary">
              <Sparkles size={15} className="text-[var(--accent)]" aria-hidden="true" />
              Ask Hexa AI
            </Link>
            <Link href={ROUTES.owner.productNew} className="ab-btn-primary">
              <Package size={15} aria-hidden="true" />
              Add Product
            </Link>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total Revenue"
          value={`${revenueUsdt} USDT`}
          trend={`${paidOrders} paid of ${totalOrders} total orders`}
          {...(paidOrders > 0 ? { trendPositive: true } : {})}
          icon={<Wallet size={16} />}
        />
        <StatCard
          label="Total Orders"
          value={String(totalOrders)}
          trend={`${ordersToday} today · ${paidToday} paid · ${fulfillingToday} fulfilling`}
          icon={<ShoppingBag size={16} />}
        />
        <StatCard
          label="Active Customers"
          value={String(totalCustomers)}
          trend={`${activeResellers} stores · ${pendingResellers} pending approval`}
          icon={<Users size={16} />}
        />
        <StatCard
          label="Completion Rate"
          value={`${completionPercent}%`}
          trend={pendingActions === 0 ? 'All queues clear' : `${pendingActions} items need attention`}
          trendPositive={pendingActions === 0}
          icon={pendingActions === 0 ? <CheckCircle2 size={16} /> : <AlertTriangle size={16} />}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <LivePulse
            href="/api/owner/orders?tab=all&limit=100"
            title="Revenue Analytics"
            subtitle="Daily platform order volume across all stores (7 days)"
          />
        </div>
        <div className="space-y-4">
          <PlatformInsightWidget />
          <Card>
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[var(--text-0)]">Platform Health</h2>
              <Activity size={15} className="text-[var(--text-3)]" aria-hidden="true" />
            </div>
            <ul className="mt-3 divide-y divide-[var(--border)] text-xs">
              <li className="flex items-center justify-between py-2">
                <span className="text-[var(--text-2)]">Payment gateway</span>
                <Badge variant={paymentLive ? 'success' : 'warning'}>{paymentLive ? 'Live' : 'Demo'}</Badge>
              </li>
              <li className="flex items-center justify-between py-2">
                <span className="text-[var(--text-2)]">Supplier connector</span>
                <Badge variant={supplierLive ? 'success' : 'warning'}>{supplierLive ? 'Live' : 'Sandbox'}</Badge>
              </li>
              <li className="flex items-center justify-between py-2">
                <span className="text-[var(--text-2)]">Connected bots</span>
                <span className="font-mono font-medium text-[var(--text-0)]">{botsConnected}</span>
              </li>
              <li className="flex items-center justify-between py-2">
                <span className="text-[var(--text-2)]">Low stock alerts</span>
                <span className={`font-mono font-medium ${lowStockCount > 0 ? 'text-[var(--amber)]' : 'text-[var(--text-0)]'}`}>
                  {lowStockCount}
                </span>
              </li>
            </ul>
          </Card>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2" padding="p-0">
          <div className="flex items-center justify-between border-b border-[var(--border)] px-5 py-3.5">
            <div>
              <h2 className="text-sm font-semibold text-[var(--text-0)]">Recent Orders</h2>
              <p className="text-xs text-[var(--text-2)]">Latest activity across owner and reseller stores</p>
            </div>
            <Link
              href={ROUTES.owner.orders}
              className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent)] hover:underline"
            >
              View all <ArrowUpRight size={13} aria-hidden="true" />
            </Link>
          </div>
          {recentOrders.length === 0 ? (
            <div className="p-5">
              <EmptyState
                title="No orders yet"
                description="Orders from owner and reseller Telegram bots will appear here in real time."
                action={{ label: 'Add Product', href: ROUTES.owner.productNew }}
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full text-left">
                <thead>
                  <tr className="border-b border-[var(--border)] bg-[var(--bg-raised)]/50">
                    <th className="px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-2)]">Time</th>
                    <th className="px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-2)]">Product</th>
                    <th className="px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-2)]">Store</th>
                    <th className="px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-2)]">Amount</th>
                    <th className="px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-2)]">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]">
                  {recentOrders.map((order) => (
                    <tr key={order.id} className="transition-colors hover:bg-[var(--bg-raised)]/60">
                      <td className="whitespace-nowrap px-4 py-3 text-xs text-[var(--text-2)]">
                        {formatRelativeTime(order.createdAt)}
                      </td>
                      <td className="px-4 py-3 text-sm font-medium">
                        <Link href={ROUTES.owner.orderDetail(order.id)} className="text-[var(--text-0)] hover:text-[var(--accent)]">
                          {order.productTitle}
                        </Link>
                      </td>
                      <td className="px-4 py-3 text-xs text-[var(--text-2)]">{order.reseller}</td>
                      <td className="whitespace-nowrap px-4 py-3 font-mono text-xs font-medium text-[var(--text-0)]">
                        {order.amount}
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={statusVariant(order.status)} dot>
                          {order.status.replaceAll('_', ' ')}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <div className="space-y-4">
          <Card>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[var(--text-0)]">Store Performance</h2>
              <Store size={15} className="text-[var(--text-3)]" aria-hidden="true" />
            </div>
            {topResellers.length === 0 ? (
              <p className="text-xs text-[var(--text-2)]">No reseller store sales recorded yet.</p>
            ) : (
              <ul className="divide-y divide-[var(--border)]">
                {topResellers.map((item) => (
                  <li key={item.name} className="flex items-center justify-between py-2.5 text-xs">
                    <span className="truncate font-medium text-[var(--text-0)]">{item.name}</span>
                    <span className="shrink-0 font-mono text-[var(--text-2)]">
                      {item.revenue} · {item.orders}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[var(--text-0)]">Top Products</h2>
              <Package size={15} className="text-[var(--text-3)]" aria-hidden="true" />
            </div>
            {topProducts.length === 0 ? (
              <p className="text-xs text-[var(--text-2)]">No product order volume yet.</p>
            ) : (
              <ul className="divide-y divide-[var(--border)]">
                {topProducts.map((item) => (
                  <li key={item.title} className="flex items-center justify-between py-2.5 text-xs">
                    <span className="truncate font-medium text-[var(--text-0)]">{item.title}</span>
                    <span className="shrink-0 font-mono text-[var(--text-2)]">{item.orders} orders</span>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card>
            <h2 className="mb-3 text-sm font-semibold text-[var(--text-0)]">Quick Actions</h2>
            <div className="grid grid-cols-2 gap-2">
              <Link href={ROUTES.owner.resellersInvite} className="ab-btn-secondary h-9 px-2.5 text-xs">
                <Users size={13} aria-hidden="true" /> Invite Store
              </Link>
              <Link href={ROUTES.owner.tokens} className="ab-btn-secondary h-9 px-2.5 text-xs">
                <KeyRound size={13} aria-hidden="true" /> Issue Token
              </Link>
              <Link href={ROUTES.owner.bots} className="ab-btn-secondary h-9 px-2.5 text-xs">
                <Bot size={13} aria-hidden="true" /> Bots
              </Link>
              <Link href={ROUTES.owner.settings} className="ab-btn-secondary h-9 px-2.5 text-xs">
                <Settings size={13} aria-hidden="true" /> Settings
              </Link>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}

export default OwnerHome;
