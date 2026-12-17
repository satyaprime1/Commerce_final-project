/**
 * @file app/(dashboard)/reseller/deliveries/page.tsx
 *
 * Manual delivery queue for the reseller.
 *
 * @module Dashboard
 */

'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Bell, BellOff, CheckCircle2, Search, Send } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { DataTable, type DataTableColumn } from '@/components/ui/data-table';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState, TableSkeleton } from '@/components/ui/fetch-states';
import { PageHeader } from '@/components/ui/page-header';
import { API_ROUTES } from '@/lib/navigation';

type Row = {
  readonly orderId: string;
  readonly customerLabel: string;
  readonly productTitle: string;
  readonly amount: string;
  readonly waitingMs: number;
  readonly status: 'pending' | 'completed' | 'failed';
};

function formatWait(ms: number): string {
  const minutes = Math.max(0, Math.floor(ms / 60000));
  if (minutes < 60) return `${minutes}m`;
  return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
}

function playBeep(): void {
  const ctx = new AudioContext();
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.frequency.value = 880;
  gain.gain.value = 0.05;
  osc.start();
  osc.stop(ctx.currentTime + 0.15);
}

export default function ResellerDeliveriesPage(): JSX.Element {
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('pending');
  const [report, setReport] = useState('all');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [sound, setSound] = useState(false);
  const [content, setContent] = useState<Record<string, string>>({});
  const seen = useRef<Set<string>>(new Set());

  const load = useCallback(async (): Promise<void> => {
    setError(null);
    try {
      const params = new URLSearchParams({ q, status, report, from, to });
      const response = await fetch(`${API_ROUTES.resellerDeliveries}?${params.toString()}`);
      const json = (await response.json()) as {
        success: boolean;
        data?: { rows: Row[] };
        error?: { message: string };
      };
      if (!json.success || !json.data) {
        setError(json.error?.message ?? 'Unable to load deliveries');
        return;
      }
      const next = json.data.rows;
      const pendingIds = next.filter((row) => row.status === 'pending').map((row) => row.orderId);
      if (sound && seen.current.size > 0) {
        const fresh = pendingIds.some((id) => !seen.current.has(id));
        if (fresh) playBeep();
      }
      seen.current = new Set(pendingIds);
      setRows(next);
    } catch {
      setError('Unable to load deliveries');
    } finally {
      setLoading(false);
    }
  }, [q, status, report, from, to, sound]);

  useEffect(() => {
    void load();
    const timer = window.setInterval(() => void load(), 10000);
    return () => window.clearInterval(timer);
  }, [load]);

  async function deliver(orderId: string): Promise<void> {
    const body = content[orderId] ?? '';
    const response = await fetch(API_ROUTES.resellerDeliver(orderId), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content: body }),
    });
    const json = (await response.json()) as { success: boolean; error?: { message: string } };
    if (!json.success) {
      setError(json.error?.message ?? 'Unable to deliver');
      return;
    }
    await load();
  }

  const columns: ReadonlyArray<DataTableColumn<Row>> = [
    {
      key: 'order',
      header: 'Order',
      render: (row) => <span className="font-mono text-xs font-medium">{row.orderId.slice(0, 8).toUpperCase()}</span>,
    },
    { key: 'customer', header: 'Customer', render: (row) => row.customerLabel },
    { key: 'product', header: 'Product', render: (row) => <span className="font-medium">{row.productTitle}</span> },
    { key: 'amount', header: 'Amount', render: (row) => <span className="font-mono text-xs">{row.amount}</span> },
    { key: 'wait', header: 'Waiting', render: (row) => <span className="font-mono text-xs text-[var(--text-2)]">{formatWait(row.waitingMs)}</span> },
    {
      key: 'action',
      header: 'Delivery Content',
      render: (row) =>
        row.status === 'pending' ? (
          <div className="flex min-w-[16rem] gap-2">
            <input
              value={content[row.orderId] ?? ''}
              onChange={(event) => setContent((current) => ({ ...current, [row.orderId]: event.target.value }))}
              placeholder="License key or link…"
              className="ab-input h-8 flex-1 text-xs"
            />
            <button
              type="button"
              onClick={() => void deliver(row.orderId)}
              className="ab-btn-primary h-8 px-3 text-xs"
            >
              <Send size={12} aria-hidden="true" /> Deliver
            </button>
          </div>
        ) : (
          <Badge variant={row.status === 'completed' ? 'success' : 'danger'} dot>
            {row.status}
          </Badge>
        ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Deliveries"
        description="Manual delivery queue for paid orders awaiting fulfillment"
        actions={
          <button
            type="button"
            onClick={() => setSound((value) => !value)}
            className={`ab-btn-secondary h-9 text-xs ${sound ? 'border-[var(--accent)] text-[var(--accent)]' : ''}`}
          >
            {sound ? <Bell size={14} aria-hidden="true" /> : <BellOff size={14} aria-hidden="true" />}
            {sound ? 'Alerts On' : 'Alerts Off'}
          </button>
        }
      />

      <div className="flex flex-wrap items-center gap-2 rounded-[var(--r-lg)] border border-[var(--border)] bg-[var(--bg-card)] p-3.5 shadow-[var(--shadow-card)]">
        <div className="relative min-w-[200px] flex-1">
          <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-3)]" aria-hidden="true" />
          <input
            value={q}
            onChange={(event) => setQ(event.target.value)}
            placeholder="Search product or order…"
            className="ab-input h-9 pl-8 text-xs"
          />
        </div>
        <select value={status} onChange={(event) => setStatus(event.target.value)} className="ab-select h-9 text-xs">
          <option value="all">All statuses</option>
          <option value="pending">Pending</option>
          <option value="completed">Completed</option>
          <option value="failed">Failed</option>
        </select>
        <select value={report} onChange={(event) => setReport(event.target.value)} className="ab-select h-9 text-xs">
          <option value="all">All periods</option>
          <option value="today">Today</option>
          <option value="yesterday">Yesterday</option>
          <option value="week">This week</option>
        </select>
        <input type="date" value={from} onChange={(event) => setFrom(event.target.value)} className="ab-input h-9 w-auto text-xs" />
        <input type="date" value={to} onChange={(event) => setTo(event.target.value)} className="ab-input h-9 w-auto text-xs" />
      </div>

      {error ? <ErrorState message={error} onRetry={() => void load()} /> : null}
      {loading ? (
        <TableSkeleton />
      ) : rows.length === 0 && status === 'pending' ? (
        <EmptyState
          iconNode={<CheckCircle2 size={20} className="text-[var(--green)]" />}
          title="No pending deliveries"
          description="All paid manual orders have been fulfilled."
        />
      ) : (
        <DataTable columns={columns} rows={rows} rowKey={(row) => row.orderId} emptyMessage="No deliveries match these filters." />
      )}
    </div>
  );
}
