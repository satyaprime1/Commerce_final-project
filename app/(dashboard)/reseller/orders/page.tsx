/**
 * @file app/(dashboard)/reseller/orders/page.tsx
 *
 * Reseller orders: search, status, period, pagination, CSV export, and detail drawer.
 *
 * @module Dashboard
 */

'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { Download, Eye, Search, ShoppingBag } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { DataTable, type DataTableColumn } from '@/components/ui/data-table';
import { ErrorState, TableSkeleton } from '@/components/ui/fetch-states';
import { EmptyState } from '@/components/ui/EmptyState';
import { OrderDetailModal } from '@/components/ui/OrderDetailModal';
import { PageHeader } from '@/components/ui/page-header';
import { PeriodPills } from '@/components/ui/period-pills';
import { formatRelativeTime } from '@/lib/relative-time';
import { API_ROUTES, ROUTES } from '@/lib/navigation';
import type { DashboardPeriod } from '@/lib/period';

type Row = {
  readonly orderId: string;
  readonly createdAt: string;
  readonly productTitle: string;
  readonly customerLabel: string;
  readonly quantity: number;
  readonly total: string;
  readonly method: string;
  readonly badge: 'paid' | 'pending' | 'failed' | 'refunded';
};

const STATUS_PILLS: ReadonlyArray<{ id: string; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'paid', label: 'Paid' },
  { id: 'pending', label: 'Pending' },
  { id: 'failed', label: 'Failed' },
  { id: 'refunded', label: 'Refunded' },
];

function badgeVariant(badge: Row['badge']): 'success' | 'warning' | 'danger' | 'neutral' {
  if (badge === 'paid') return 'success';
  if (badge === 'pending') return 'warning';
  if (badge === 'failed') return 'danger';
  return 'neutral';
}

export default function ResellerOrdersPage(): JSX.Element {
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('all');
  const [period, setPeriod] = useState<DashboardPeriod>('lifetime');
  const [pageSize, setPageSize] = useState(20);
  const [page, setPage] = useState(1);
  const [rows, setRows] = useState<Row[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);

  const load = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({
        q,
        status,
        period,
        page: String(page),
        pageSize: String(pageSize),
      });
      const response = await fetch(`${API_ROUTES.resellerOrders}?${params.toString()}`);
      const json = (await response.json()) as {
        success: boolean;
        data?: { rows: Row[]; total: number };
        error?: { message: string };
      };
      if (!json.success || !json.data) {
        setError(json.error?.message ?? 'Unable to load orders');
        return;
      }
      setRows(json.data.rows);
      setTotal(json.data.total);
    } catch {
      setError('Unable to load orders');
    } finally {
      setLoading(false);
    }
  }, [q, status, period, page, pageSize]);

  useEffect(() => {
    void load();
  }, [load]);

  function exportCsv(): void {
    const header = 'DATE,PRODUCT,CUSTOMER,QTY,TOTAL,METHOD,STATUS,ORDER_ID';
    const body = rows
      .map((row) =>
        [row.createdAt, row.productTitle, row.customerLabel, row.quantity, row.total, row.method, row.badge, row.orderId]
          .map((value) => `"${String(value).replace(/"/g, '""')}"`)
          .join(','),
      )
      .join('\n');
    const blob = new Blob([`${header}\n${body}`], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'orders.csv';
    anchor.click();
    URL.revokeObjectURL(url);
  }

  const columns: ReadonlyArray<DataTableColumn<Row>> = [
    {
      key: 'id',
      header: 'Order',
      render: (row) => (
        <Link href={ROUTES.reseller.orderDetail(row.orderId)} className="font-mono text-xs font-medium text-[var(--accent)] hover:underline">
          {row.orderId.slice(0, 8).toUpperCase()}
        </Link>
      ),
    },
    { key: 'product', header: 'Product', render: (row) => <span className="font-medium">{row.productTitle}</span> },
    { key: 'customer', header: 'Customer', render: (row) => <span className="text-[var(--text-2)]">{row.customerLabel}</span> },
    { key: 'qty', header: 'Qty', render: (row) => <span className="font-mono text-xs">{row.quantity}</span> },
    { key: 'total', header: 'Total', render: (row) => <span className="font-mono text-xs font-medium">{row.total}</span> },
    { key: 'method', header: 'Method', render: (row) => <span className="text-xs text-[var(--text-2)]">{row.method}</span> },
    {
      key: 'status',
      header: 'Status',
      render: (row) => (
        <Badge variant={badgeVariant(row.badge)} dot>
          {row.badge}
        </Badge>
      ),
    },
    { key: 'date', header: 'Placed', render: (row) => <span className="text-xs text-[var(--text-2)]">{formatRelativeTime(row.createdAt)}</span> },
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
    <div className="space-y-5">
      <PageHeader
        title="Orders"
        description="Search, inspect, and export customer transactions from your Telegram storefront"
        actions={
          <div className="flex flex-wrap items-center gap-2.5">
            <PeriodPills
              value={period}
              onChange={(next) => {
                setPage(1);
                setPeriod(next);
              }}
            />
            <button type="button" onClick={exportCsv} className="ab-btn-secondary h-9 text-xs">
              <Download size={14} aria-hidden="true" /> Export CSV
            </button>
          </div>
        }
      />

      <div className="flex flex-col gap-3 rounded-[var(--r-lg)] border border-[var(--border)] bg-[var(--bg-card)] p-4 shadow-[var(--shadow-card)] lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-1.5">
          {STATUS_PILLS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setPage(1);
                setStatus(item.id);
              }}
              className={`cursor-pointer rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                status === item.id
                  ? 'bg-[var(--accent)] text-white'
                  : 'bg-[var(--bg-raised)] text-[var(--text-2)] hover:text-[var(--text-0)]'
              }`}
            >
              {item.label}
              {status === item.id ? ` (${total})` : ''}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[220px] flex-1 sm:flex-initial">
            <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-3)]" aria-hidden="true" />
            <input
              value={q}
              onChange={(event) => {
                setPage(1);
                setQ(event.target.value);
              }}
              placeholder="Search order ID, customer, product…"
              className="ab-input h-9 pl-8 text-xs"
            />
          </div>
          <select
            value={pageSize}
            onChange={(event) => {
              setPage(1);
              setPageSize(Number(event.target.value));
            }}
            className="ab-select h-9 text-xs"
          >
            <option value={20}>20 / page</option>
            <option value={50}>50 / page</option>
            <option value={100}>100 / page</option>
          </select>
        </div>
      </div>

      {error ? <ErrorState message={error} onRetry={() => void load()} /> : null}
      {loading ? (
        <TableSkeleton />
      ) : rows.length === 0 ? (
        <EmptyState
          iconNode={<ShoppingBag size={20} />}
          title="No orders yet"
          description="List products in your store and share your Telegram bot link to receive orders."
          action={{ label: 'Go to Products', href: ROUTES.reseller.products }}
        />
      ) : (
        <DataTable columns={columns} rows={rows} rowKey={(row) => row.orderId} emptyMessage="No orders match these filters." />
      )}

      <div className="flex items-center justify-between text-xs text-[var(--text-2)]">
        <span>
          {total} results · Page {page}
        </span>
        <div className="flex gap-2">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((value) => value - 1)}
            className="ab-btn-secondary h-8 px-3 text-xs disabled:opacity-40"
          >
            Previous
          </button>
          <button
            type="button"
            disabled={page * pageSize >= total}
            onClick={() => setPage((value) => value + 1)}
            className="ab-btn-secondary h-8 px-3 text-xs disabled:opacity-40"
          >
            Next
          </button>
        </div>
      </div>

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
