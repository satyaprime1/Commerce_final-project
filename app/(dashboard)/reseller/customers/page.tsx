/**
 * @file app/(dashboard)/reseller/customers/page.tsx
 *
 * Customer intelligence & buyer wallet management.
 *
 * @module Dashboard
 */

'use client';

import { useCallback, useEffect, useState } from 'react';
import { RefreshCw, Search, ShieldOff, Users, Wallet, X } from 'lucide-react';
import { CustomerIntelligencePanel } from '@/components/intelligence/CustomerIntelligencePanel';
import { Badge } from '@/components/ui/Badge';
import { DataTable, type DataTableColumn } from '@/components/ui/data-table';
import { ErrorState, TableSkeleton } from '@/components/ui/fetch-states';
import { PageHeader } from '@/components/ui/page-header';
import { StatCard } from '@/components/ui/stat-card';
import { API_ROUTES } from '@/lib/navigation';

type Row = {
  readonly id: string;
  readonly buyer: string;
  readonly balance: string;
  readonly spent: string;
  readonly status: string;
};

type HistoryItem = {
  readonly id: string;
  readonly createdAt: string;
  readonly amount: string;
  readonly paymentStatus: string;
};

export default function ResellerCustomersPage(): JSX.Element {
  const [rows, setRows] = useState<Row[]>([]);
  const [stats, setStats] = useState({ totalCredit: '0.00 USDT', withBalance: 0, frozen: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [q, setQ] = useState('');
  const [withBalance, setWithBalance] = useState(false);
  const [history, setHistory] = useState<HistoryItem[] | null>(null);
  const [selected, setSelected] = useState<Row | null>(null);
  const [amount, setAmount] = useState('1.00');

  const load = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({ q, withBalance: withBalance ? '1' : '0' });
      const response = await fetch(`${API_ROUTES.resellerCustomers}?${params.toString()}`);
      const json = (await response.json()) as {
        success: boolean;
        data?: { rows: Row[]; stats: typeof stats };
        error?: { message: string };
      };
      if (!json.success || !json.data) {
        setError(json.error?.message ?? 'Unable to load customers');
        return;
      }
      setRows(json.data.rows);
      setStats(json.data.stats);
    } catch {
      setError('Unable to load customers');
    } finally {
      setLoading(false);
    }
  }, [q, withBalance]);

  useEffect(() => {
    void load();
  }, [load]);

  async function act(id: string, action: 'add' | 'deduct' | 'freeze' | 'unfreeze'): Promise<void> {
    const response = await fetch(API_ROUTES.resellerCustomer(id), {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, amountUsdt: amount }),
    });
    const json = (await response.json()) as { success: boolean; error?: { message: string } };
    if (!json.success) {
      setError(json.error?.message ?? 'Unable to update wallet');
      return;
    }
    await load();
  }

  async function showProfile(row: Row): Promise<void> {
    setSelected(row);
    const response = await fetch(API_ROUTES.resellerCustomer(row.id));
    const json = (await response.json()) as {
      success: boolean;
      data?: { history: HistoryItem[] };
    };
    if (json.success && json.data) {
      setHistory(json.data.history);
    } else {
      setHistory([]);
    }
  }

  const columns: ReadonlyArray<DataTableColumn<Row>> = [
    { key: 'buyer', header: 'Customer', render: (row) => <span className="font-medium text-[var(--text-0)]">{row.buyer}</span> },
    { key: 'balance', header: 'Wallet Credit', render: (row) => <span className="font-mono text-xs">{row.balance}</span> },
    { key: 'spent', header: 'Total Spent', render: (row) => <span className="font-mono text-xs font-medium">{row.spent}</span> },
    {
      key: 'status',
      header: 'Status',
      render: (row) => (
        <Badge variant={row.status === 'frozen' ? 'danger' : 'success'} dot>
          {row.status}
        </Badge>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (row) => (
        <div className="inline-flex flex-wrap items-center justify-end gap-1.5 text-xs">
          <button
            type="button"
            className="ab-btn-secondary h-7 px-2.5 text-xs"
            onClick={() => void showProfile(row)}
          >
            Profile &amp; Memory
          </button>
          <button
            type="button"
            className="inline-flex h-7 cursor-pointer items-center rounded-[var(--r-sm)] border border-[var(--green)]/25 bg-[var(--green-soft)] px-2 text-xs font-medium text-[var(--green)]"
            onClick={() => void act(row.id, 'add')}
          >
            + Credit
          </button>
          <button
            type="button"
            className="inline-flex h-7 cursor-pointer items-center rounded-[var(--r-sm)] border border-[var(--amber)]/25 bg-[var(--amber-soft)] px-2 text-xs font-medium text-[var(--amber)]"
            onClick={() => void act(row.id, 'deduct')}
          >
            − Deduct
          </button>
          <button
            type="button"
            className="inline-flex h-7 cursor-pointer items-center rounded-[var(--r-sm)] border border-[var(--red)]/25 bg-[var(--red-soft)] px-2 text-xs font-medium text-[var(--red)]"
            onClick={() => void act(row.id, row.status === 'frozen' ? 'unfreeze' : 'freeze')}
          >
            {row.status === 'frozen' ? 'Unfreeze' : 'Freeze'}
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Customers"
        description="Customer profiles, purchase history, Hindsight memory insights, and buyer credit balances"
        actions={
          <button type="button" onClick={() => void load()} className="ab-btn-secondary h-9 text-xs">
            <RefreshCw size={13} aria-hidden="true" /> Refresh
          </button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Total Wallet Credit" value={stats.totalCredit} icon={<Wallet size={16} />} />
        <StatCard label="Customers with Balance" value={String(stats.withBalance)} icon={<Users size={16} />} />
        <StatCard label="Frozen Wallets" value={String(stats.frozen)} icon={<ShieldOff size={16} />} />
      </div>

      <div className="flex flex-wrap items-center gap-3 rounded-[var(--r-lg)] border border-[var(--border)] bg-[var(--bg-card)] p-3.5 shadow-[var(--shadow-card)]">
        <div className="relative min-w-[220px] flex-1">
          <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-3)]" aria-hidden="true" />
          <input
            value={q}
            onChange={(event) => setQ(event.target.value)}
            placeholder="Search name, @username, or chat ID…"
            className="ab-input h-9 pl-8 text-xs"
          />
        </div>
        <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-[var(--text-2)]">
          <input
            type="checkbox"
            checked={withBalance}
            onChange={(event) => setWithBalance(event.target.checked)}
            className="h-4 w-4 rounded accent-[var(--accent)]"
          />
          Only with balance
        </label>
        <div className="flex items-center gap-2">
          <span className="text-xs text-[var(--text-2)]">Adjust (USDT):</span>
          <input
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
            className="ab-input h-9 w-24 font-mono text-xs"
            aria-label="Adjust amount"
          />
        </div>
      </div>

      {error ? <ErrorState message={error} onRetry={() => void load()} /> : null}
      {loading ? (
        <TableSkeleton />
      ) : (
        <DataTable columns={columns} rows={rows} rowKey={(row) => row.id} emptyMessage="No customers recorded yet." />
      )}

      {history && selected ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4 backdrop-blur-[2px]"
          onClick={() => {
            setHistory(null);
            setSelected(null);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            className="flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-[var(--r-xl)] border border-[var(--border)] bg-[var(--bg-card)] shadow-[var(--shadow-lg)]"
            onClick={(event) => event.stopPropagation()}
          >
            <header className="flex items-center justify-between border-b border-[var(--border)] px-6 py-4">
              <div>
                <h2 className="text-base font-semibold text-[var(--text-0)]">{selected.buyer}</h2>
                <p className="text-xs text-[var(--text-2)]">
                  Balance: {selected.balance} · Lifetime spend: {selected.spent}
                </p>
              </div>
              <button
                type="button"
                aria-label="Close customer profile"
                onClick={() => {
                  setHistory(null);
                  setSelected(null);
                }}
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-[var(--r-md)] border border-[var(--border)] text-[var(--text-2)] hover:bg-[var(--bg-raised)]"
              >
                <X size={15} />
              </button>
            </header>
            <div className="flex-1 space-y-6 overflow-y-auto p-6">
              <div>
                <h3 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-[var(--text-2)]">
                  Purchase History ({history.length})
                </h3>
                {history.length === 0 ? (
                  <p className="rounded-[var(--r-md)] border border-[var(--border)] bg-[var(--bg-page)] px-4 py-4 text-xs text-[var(--text-2)]">
                    No purchase orders recorded yet.
                  </p>
                ) : (
                  <ul className="divide-y divide-[var(--border)] rounded-[var(--r-md)] border border-[var(--border)] bg-[var(--bg-page)]">
                    {history.map((item) => (
                      <li key={item.id} className="flex items-center justify-between px-4 py-2.5 text-xs">
                        <span className="text-[var(--text-2)]">{new Date(item.createdAt).toLocaleString()}</span>
                        <span className="font-mono font-medium text-[var(--text-0)]">
                          {item.amount} · {item.paymentStatus}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <div className="border-t border-[var(--border)] pt-5">
                <CustomerIntelligencePanel customerId={selected.id} tenantId="" customerName={selected.buyer} />
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
