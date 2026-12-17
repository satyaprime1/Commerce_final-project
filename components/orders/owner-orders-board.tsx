'use client';

/**
 * @file components/orders/owner-orders-board.tsx
 *
 * Owner order management with store/supplier filters, status tabs, search, and detail drawer.
 *
 * @module Components
 */

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Clock, Eye, Search, ShoppingBag, Wallet } from 'lucide-react';
import { MarkFulfilledButton } from '@/components/orders/mark-fulfilled-button';
import { TrackBadge } from '@/components/orders/track-badge';
import { Badge } from '@/components/ui/Badge';
import { DataTable, type DataTableColumn } from '@/components/ui/data-table';
import { OrderDetailModal } from '@/components/ui/OrderDetailModal';
import { PageError } from '@/components/ui/PageError';
import { PageHeader } from '@/components/ui/page-header';
import { SkeletonTable } from '@/components/ui/Skeleton';
import { StatCard } from '@/components/ui/stat-card';
import { formatRelativeTime } from '@/lib/relative-time';
import { API_ROUTES, ROUTES } from '@/lib/navigation';
import type { OwnerOrderTab } from '@/modules/fulfillment';

type OrderRow = {
  readonly orderId: string;
  readonly channel: string;
  readonly source: string;
  readonly productTitle: string;
  readonly amount: string;
  readonly paymentStatus: string;
  readonly fundingStatus: string;
  readonly fulfillmentStatus: string;
  readonly deliveryStatus: string;
  readonly createdAt: string;
  readonly overdue: boolean;
};

const TABS: ReadonlyArray<{ id: OwnerOrderTab; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'awaiting_payment', label: 'Awaiting Payment' },
  { id: 'pending_fulfillment', label: 'Pending Fulfillment' },
  { id: 'manual_pending', label: 'Manual Action' },
  { id: 'completed', label: 'Completed' },
  { id: 'failed', label: 'Failed' },
];

type Stats = {
  readonly totalToday: number;
  readonly pendingPayment: number;
  readonly pendingFulfillment: number;
  readonly completedToday: number;
};

type OwnerOrdersBoardProps = {
  readonly stats: Stats;
};

export function OwnerOrdersBoard({ stats }: OwnerOrdersBoardProps): JSX.Element {
  const [tab, setTab] = useState<OwnerOrderTab>('all');
  const searchParams = useSearchParams();
  const initialStore = searchParams.get('store');
  const [store, setStore] = useState<'all' | 'mine' | 'resellers'>(
    initialStore === 'mine' || initialStore === 'resellers' ? initialStore : 'all',
  );
  const [tenant, setTenant] = useState('all');
  const [supplier, setSupplier] = useState('all');
  const [facets, setFacets] = useState<{ tenants: Array<{ id: string; name: string }>; suppliers: string[] }>({
    tenants: [],
    suppliers: [],
  });
  const [query, setQuery] = useState('');
  const [rows, setRows] = useState<OrderRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);

  const load = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({ tab, limit: '50', q: query, store, tenant, supplier });
      const response = await fetch(`${API_ROUTES.ownerOrders}?${params.toString()}`);
      const json = (await response.json()) as {
        success: boolean;
        data?: {
          rows: OrderRow[];
          facets?: { tenants: Array<{ id: string; name: string }>; suppliers: string[] };
        };
        error?: { message: string };
      };
      if (!json.success || !json.data) {
        setError(json.error?.message ?? 'Unable to load orders');
        setRows([]);
        return;
      }
      setRows(json.data.rows);
      if (json.data.facets) {
        setFacets(json.data.facets);
      }
    } catch {
      setError('Unable to load orders');
    } finally {
      setLoading(false);
    }
  }, [tab, query, store, tenant, supplier]);

  useEffect(() => {
    void load();
  }, [load]);

  const columns: ReadonlyArray<DataTableColumn<OrderRow>> = [
    {
      key: 'ref',
      header: 'Order',
      render: (row) => (
        <Link
          href={ROUTES.owner.orderDetail(row.orderId)}
          className="font-mono text-xs font-medium text-[var(--accent)] hover:underline"
        >
          {row.orderId.slice(0, 8).toUpperCase()}
        </Link>
      ),
    },
    {
      key: 'product',
      header: 'Product',
      render: (row) => <span className="font-medium text-[var(--text-0)]">{row.productTitle}</span>,
    },
    {
      key: 'source',
      header: 'Source',
      render: (row) => (
        <Badge variant={row.source === 'Own Product' ? 'success' : 'accent'}>{row.source}</Badge>
      ),
    },
    { key: 'channel', header: 'Channel', render: (row) => <span className="text-xs text-[var(--text-2)]">{row.channel}</span> },
    { key: 'amount', header: 'Amount', render: (row) => <span className="font-mono text-xs font-medium">{row.amount}</span> },
    { key: 'payment', header: 'Payment', render: (row) => <TrackBadge status={row.paymentStatus} /> },
    { key: 'fulfillment', header: 'Fulfillment', render: (row) => <TrackBadge status={row.fulfillmentStatus} /> },
    { key: 'delivery', header: 'Delivery', render: (row) => <TrackBadge status={row.deliveryStatus} /> },
    {
      key: 'age',
      header: 'Placed',
      render: (row) => (
        <span className="whitespace-nowrap text-xs text-[var(--text-2)]">
          {formatRelativeTime(row.createdAt)}
          {row.overdue ? (
            <span className="ml-1.5 rounded bg-[var(--amber-soft)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--amber)]">
              Overdue
            </span>
          ) : null}
        </span>
      ),
    },
    {
      key: 'action',
      header: 'Action',
      render: (row) =>
        row.fulfillmentStatus === 'manual_pending' ? <MarkFulfilledButton orderId={row.orderId} /> : null,
    },
    {
      key: 'view',
      header: '',
      align: 'right',
      render: (row) => (
        <button
          type="button"
          aria-label="View order"
          onClick={() => setSelectedOrderId(row.orderId)}
          className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[var(--r-md)] text-[var(--text-3)] hover:bg-[var(--bg-raised)] hover:text-[var(--text-0)]"
        >
          <Eye size={15} />
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader title="Orders" description="Monitor payments, fulfillment, and delivery tracks across all stores" />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Orders Today" value={String(stats.totalToday)} icon={<ShoppingBag size={16} />} />
        <StatCard label="Pending Payment" value={String(stats.pendingPayment)} icon={<Wallet size={16} />} />
        <StatCard label="Pending Fulfillment" value={String(stats.pendingFulfillment)} icon={<Clock size={16} />} />
        <StatCard label="Completed Today" value={String(stats.completedToday)} icon={<CheckCircle2 size={16} />} />
      </div>

      <div className="space-y-3 rounded-[var(--r-lg)] border border-[var(--border)] bg-[var(--bg-card)] p-4 shadow-[var(--shadow-card)]">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="inline-flex flex-wrap rounded-[var(--r-md)] border border-[var(--border)] bg-[var(--bg-raised)] p-0.5">
            {(
              [
                ['all', 'All Stores'],
                ['mine', 'My Store'],
                ['resellers', 'Reseller Stores'],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                onClick={() => setStore(value)}
                className={`cursor-pointer rounded-[6px] px-3 py-1.5 text-xs font-medium transition-all ${
                  store === value
                    ? 'bg-[var(--bg-card)] text-[var(--text-0)] shadow-sm'
                    : 'text-[var(--text-2)] hover:text-[var(--text-0)]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative min-w-[200px] flex-1 sm:flex-initial">
              <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-3)]" aria-hidden="true" />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Order ID (first 8 chars)…"
                className="ab-input h-9 pl-8 text-xs"
              />
            </div>
            <select
              value={tenant}
              onChange={(event) => setTenant(event.target.value)}
              className="ab-select h-9 text-xs"
              aria-label="Reseller"
            >
              <option value="all">Reseller: All</option>
              {facets.tenants.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
            <select
              value={supplier}
              onChange={(event) => setSupplier(event.target.value)}
              className="ab-select h-9 text-xs"
              aria-label="Supplier"
            >
              <option value="all">Supplier: All</option>
              <option value="own">Own Products</option>
              {facets.suppliers
                .filter((name) => name !== 'Own Products')
                .map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5 border-t border-[var(--border)] pt-3">
          {TABS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`cursor-pointer rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                tab === item.id
                  ? 'bg-[var(--accent)] text-white'
                  : 'bg-[var(--bg-raised)] text-[var(--text-2)] hover:text-[var(--text-0)]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {error ? <PageError message={error} onRetry={() => void load()} /> : null}
      {loading ? (
        <SkeletonTable />
      ) : (
        <DataTable
          columns={columns}
          rows={rows}
          emptyMessage={
            tab === 'awaiting_payment'
              ? 'No orders waiting for payment'
              : tab === 'manual_pending'
                ? 'No orders need manual attention'
                : 'No orders in this filter.'
          }
          rowKey={(row) => row.orderId}
        />
      )}

      <OrderDetailModal
        orderId={selectedOrderId}
        onClose={() => setSelectedOrderId(null)}
        onActionComplete={() => {
          void load();
        }}
      />
    </div>
  );
}
