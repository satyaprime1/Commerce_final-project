'use client';

/**
 * @file app/(dashboard)/owner/payments/payments-monitor.tsx
 *
 * Client payment monitoring table with tabs and auto-refresh.
 *
 * @module Dashboard
 */

import { useCallback, useEffect, useState } from 'react';
import { Badge } from '@/components/ui/Badge';
import { DataTable, type DataTableColumn } from '@/components/ui/data-table';
import { OrderDetailModal } from '@/components/ui/OrderDetailModal';
import { PageHeader } from '@/components/ui/page-header';
import { SkeletonTable } from '@/components/ui/Skeleton';
import { API_ROUTES } from '@/lib/navigation';

type Tab = 'pending' | 'verified' | 'failed' | 'all';

type PaymentRow = {
  readonly orderId: string;
  readonly channel: string;
  readonly productTitle: string;
  readonly amount: string;
  readonly method: string | null;
  readonly submittedAt: string;
  readonly paymentStatus: string;
};

type PaymentsMonitorProps = {
  readonly modeLabel: string;
};

const TABS: ReadonlyArray<{ id: Tab; label: string }> = [
  { id: 'pending', label: 'Pending' },
  { id: 'verified', label: 'Verified' },
  { id: 'failed', label: 'Failed' },
  { id: 'all', label: 'All' },
];

function statusVariant(status: string): 'success' | 'warning' | 'danger' | 'neutral' {
  if (status === 'verified') return 'success';
  if (status === 'failed' || status === 'expired') return 'danger';
  if (status === 'pending_verification') return 'warning';
  return 'neutral';
}

export function PaymentsMonitor({ modeLabel }: PaymentsMonitorProps): JSX.Element {
  const [tab, setTab] = useState<Tab>('pending');
  const [rows, setRows] = useState<PaymentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [autoRefresh, setAutoRefresh] = useState(false);
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);

  const load = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`${API_ROUTES.adminPayments}?tab=${tab}`);
      const json = (await response.json()) as {
        success: boolean;
        data?: { rows: PaymentRow[] };
        error?: { message: string };
      };
      if (!json.success || !json.data) {
        setError(json.error?.message ?? 'Unable to load payments');
        setRows([]);
        return;
      }
      setRows(json.data.rows);
    } catch {
      setError('Unable to load payments');
    } finally {
      setLoading(false);
    }
  }, [tab]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!autoRefresh) return undefined;
    const timer = setInterval(() => void load(), 30_000);
    return () => clearInterval(timer);
  }, [autoRefresh, load]);

  const columns: ReadonlyArray<DataTableColumn<PaymentRow>> = [
    {
      key: 'orderId',
      header: 'Order ID',
      render: (row) => <span className="font-mono text-xs font-medium">{row.orderId.slice(0, 8).toUpperCase()}</span>,
    },
    { key: 'channel', header: 'Channel', render: (row) => <span className="text-xs text-[var(--text-2)]">{row.channel}</span> },
    { key: 'product', header: 'Product', render: (row) => <span className="font-medium">{row.productTitle}</span> },
    { key: 'amount', header: 'Amount', render: (row) => <span className="font-mono text-xs font-medium">{row.amount}</span> },
    { key: 'method', header: 'Method', render: (row) => <span className="text-xs text-[var(--text-2)]">{row.method ?? '—'}</span> },
    { key: 'submitted', header: 'Submitted', render: (row) => <span className="text-xs text-[var(--text-2)]">{new Date(row.submittedAt).toLocaleString()}</span> },
    {
      key: 'status',
      header: 'Status',
      render: (row) => (
        <Badge variant={statusVariant(row.paymentStatus)} dot>
          {row.paymentStatus.replaceAll('_', ' ')}
        </Badge>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (row) => (
        <button
          type="button"
          onClick={() => setSelectedOrderId(row.orderId)}
          className={
            row.paymentStatus === 'pending_verification'
              ? 'ab-btn-primary h-7 px-2.5 text-xs'
              : 'ab-btn-secondary h-7 px-2.5 text-xs'
          }
        >
          {row.paymentStatus === 'pending_verification' ? 'Review' : 'View'}
        </button>
      ),
    },
  ];

  const emptyMessage =
    tab === 'pending'
      ? 'No payments waiting for verification.'
      : tab === 'verified'
        ? 'No verified payments yet.'
        : tab === 'failed'
          ? 'No failed payments.'
          : 'No payments yet.';

  return (
    <div className="space-y-5">
      <PageHeader
        title="Payment Monitoring"
        description="Review Binance Pay and BEP20 claims across stores"
        actions={<Badge variant="neutral">{modeLabel}</Badge>}
      />

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--r-lg)] border border-[var(--border)] bg-[var(--bg-card)] p-3.5 shadow-[var(--shadow-card)]">
        <div className="inline-flex rounded-[var(--r-md)] border border-[var(--border)] bg-[var(--bg-raised)] p-0.5">
          {TABS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`cursor-pointer rounded-[6px] px-3 py-1.5 text-xs font-medium transition-all ${
                tab === item.id ? 'bg-[var(--bg-card)] text-[var(--text-0)] shadow-sm' : 'text-[var(--text-2)] hover:text-[var(--text-0)]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
        <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-[var(--text-2)]">
          <input
            type="checkbox"
            checked={autoRefresh}
            onChange={(event) => setAutoRefresh(event.target.checked)}
            className="h-4 w-4 rounded accent-[var(--accent)]"
          />
          Auto-refresh (30s)
        </label>
      </div>

      {error ? <p className="text-sm text-[var(--red)]">{error}</p> : null}
      {loading ? (
        <SkeletonTable />
      ) : (
        <DataTable columns={columns} rows={rows} emptyMessage={emptyMessage} rowKey={(row) => row.orderId} />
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
