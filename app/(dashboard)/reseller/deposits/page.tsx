/**
 * @file app/(dashboard)/reseller/deposits/page.tsx
 *
 * Token redemption, deposit status table, and audit log.
 *
 * @module Dashboard
 */

'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { CheckCircle2, Copy, KeyRound, Search, Wallet } from 'lucide-react';
import { AnimatedCounter } from '@/components/motion/AnimatedCounter';
import { BalanceChart } from '@/components/wallet/BalanceChart';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { DataTable, type DataTableColumn } from '@/components/ui/data-table';
import { ErrorState, EmptyState, TableSkeleton } from '@/components/ui/fetch-states';
import { PageHeader } from '@/components/ui/page-header';
import { StatCard } from '@/components/ui/stat-card';
import { formatUsdt } from '@/lib/money';
import { API_ROUTES, ROUTES } from '@/lib/navigation';

type Payload = {
  readonly wallet?: {
    readonly availableMinor: string;
    readonly totalMinor: string;
    readonly reservedMinor?: string;
  };
  readonly tokens: ReadonlyArray<{
    readonly id: string;
    readonly prefix: string;
    readonly amount: string;
    readonly status: string;
    readonly date: string;
  }>;
  readonly deposits: {
    readonly totalCredited: string;
    readonly approved: number;
    readonly pending: number;
    readonly failed: number;
    readonly rows: ReadonlyArray<{
      readonly status: 'approved' | 'pending' | 'failed';
      readonly source: string;
      readonly txid: string;
      readonly endpoint: string;
      readonly result: string;
      readonly credited: string;
      readonly user: string;
      readonly when: string;
    }>;
  };
  readonly audit: ReadonlyArray<{
    readonly id: string;
    readonly eventType: string;
    readonly user: string;
    readonly amount: string;
    readonly method: string;
    readonly description: string;
    readonly timestamp: string;
  }>;
};

function formatUsdtDisplay(minor: string): string {
  try {
    return formatUsdt(BigInt(minor));
  } catch {
    return '0.00 USDT';
  }
}

function statusVariant(status: string): 'success' | 'warning' | 'danger' {
  if (status === 'approved') return 'success';
  if (status === 'pending') return 'warning';
  return 'danger';
}

function auditDotClass(eventType: string): string {
  const lowered = eventType.toLowerCase();
  if (lowered.includes('fail') || lowered.includes('reject')) return 'bg-[var(--red)]';
  if (lowered.includes('pend')) return 'bg-[var(--amber)]';
  return 'bg-[var(--success)]';
}

export default function ResellerDepositsPage(): JSX.Element {
  const [data, setData] = useState<Payload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [token, setToken] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [redeemed, setRedeemed] = useState(false);
  const [ledger, setLedger] = useState<
    ReadonlyArray<{ id: string; entryType: string; amount: string; note: string | null; createdAt: string; balanceAfter: string }>
  >([]);
  const [payments, setPayments] = useState<{ binance: boolean; address: string }>({ binance: false, address: '' });
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('all');
  const [source, setSource] = useState('all');
  const digitsOnly = token.replace(/\D/g, '').slice(0, 12);
  const formatValid = useMemo(() => /^[1-9][0-9]{11}$/.test(digitsOnly), [digitsOnly]);

  const load = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({ q, status, source });
      const response = await fetch(`${API_ROUTES.resellerDeposits}?${params.toString()}`);
      const json = (await response.json()) as { success: boolean; data?: Payload; error?: { message: string } };
      if (!json.success || !json.data) {
        setError(json.error?.message ?? 'Unable to load deposits');
        return;
      }
      setData(json.data);
    } catch {
      setError('Unable to load deposits');
    } finally {
      setLoading(false);
    }
  }, [q, status, source]);

  useEffect(() => {
    void load();
    void fetch(`${API_ROUTES.walletLedger}?limit=12`)
      .then(async (response) => {
        const json = (await response.json()) as { success?: boolean; data?: { entries?: typeof ledger } };
        if (json.success && json.data?.entries) {
          setLedger(json.data.entries);
        }
      })
      .catch(() => undefined);
    void fetch(API_ROUTES.resellerSettings)
      .then(async (response) => {
        const json = (await response.json()) as {
          success?: boolean;
          data?: { settings?: { binancePayEnabled?: boolean; usdtWalletBep20?: string | null } };
        };
        const settings = json.data?.settings;
        if (json.success && settings) {
          setPayments({
            binance: settings.binancePayEnabled === true,
            address: settings.usdtWalletBep20 ?? '',
          });
        }
      })
      .catch(() => undefined);
  }, [load]);

  async function redeem(): Promise<void> {
    const response = await fetch(API_ROUTES.walletRedeem, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token: digitsOnly }),
    });
    const json = (await response.json()) as {
      success: boolean;
      data?: { amountCredited?: string; newBalance?: string };
      error?: { message: string };
    };
    if (!json.success) {
      setError(json.error?.message ?? 'Unable to redeem token');
      toast.error(json.error?.message ?? 'Unable to redeem token');
      return;
    }
    const added = json.data?.amountCredited ? formatUsdt(BigInt(json.data.amountCredited)) : '';
    const next = json.data?.newBalance ? formatUsdt(BigInt(json.data.newBalance)) : '';
    const notice = added && next ? `+${added} added. New balance: ${next}` : 'Token redeemed';
    setMessage(notice);
    setRedeemed(true);
    toast.success(notice);
    setToken('');
    await load();
  }

  const tokenColumns: ReadonlyArray<DataTableColumn<Payload['tokens'][number]>> = [
    { key: 'prefix', header: 'Token', render: (row) => <span className="font-mono text-xs">{row.prefix}••••</span> },
    { key: 'amount', header: 'Amount', render: (row) => <span className="font-mono text-xs font-medium">{row.amount}</span> },
    { key: 'status', header: 'Status', render: (row) => <Badge variant="neutral">{row.status}</Badge> },
    { key: 'date', header: 'Date', render: (row) => <span className="text-xs text-[var(--text-2)]">{new Date(row.date).toLocaleString()}</span> },
  ];

  const depositColumns: ReadonlyArray<DataTableColumn<Payload['deposits']['rows'][number]>> = [
    {
      key: 'status',
      header: 'Status',
      render: (row) => (
        <Badge variant={statusVariant(row.status)} dot>
          {row.status}
        </Badge>
      ),
    },
    { key: 'source', header: 'Source', render: (row) => row.source },
    { key: 'txid', header: 'TxID / Note', render: (row) => <span className="font-mono text-xs">{row.txid}</span> },
    { key: 'endpoint', header: 'Endpoint', render: (row) => <span className="text-xs text-[var(--text-2)]">{row.endpoint}</span> },
    { key: 'result', header: 'Result', render: (row) => row.result },
    { key: 'credited', header: 'Credited', render: (row) => <span className="font-mono text-xs font-medium">{row.credited}</span> },
    { key: 'user', header: 'User', render: (row) => row.user },
    { key: 'when', header: 'Timestamp', render: (row) => <span className="text-xs text-[var(--text-2)]">{new Date(row.when).toLocaleString()}</span> },
  ];

  return (
    <div className="space-y-6">
      <PageHeader title="Wallet & Deposits" description="Redeem top-up tokens, inspect ledger history, and review payment claims" />
      {error ? <ErrorState message={error} onRetry={() => void load()} /> : null}
      {loading || !data ? (
        <TableSkeleton />
      ) : (
        <>
          {data.wallet ? (
            <Card>
              <div className="grid gap-6 lg:grid-cols-2">
                <div>
                  <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-[var(--text-3)]">
                    <Wallet size={14} className="text-[var(--accent)]" aria-hidden="true" />
                    Wholesale Wallet Balance
                  </div>
                  <p className="mt-2 font-mono text-3xl font-semibold text-[var(--text-0)]">
                    <AnimatedCounter value={Number(data.wallet.totalMinor) / 1_000_000} decimals={2} suffix=" USDT" />
                  </p>
                  <div className="mt-4 grid gap-3 sm:grid-cols-3">
                    <div className="rounded-[var(--r-md)] border border-[var(--border)] bg-[var(--bg-raised)]/50 p-3">
                      <p className="text-[11px] text-[var(--text-2)]">Available</p>
                      <p className="mt-0.5 font-mono text-sm font-semibold text-[var(--green)]">
                        {formatUsdtDisplay(data.wallet.availableMinor)}
                      </p>
                    </div>
                    <div className="rounded-[var(--r-md)] border border-[var(--border)] bg-[var(--bg-raised)]/50 p-3">
                      <p className="text-[11px] text-[var(--text-2)]">Reserved</p>
                      <p className="mt-0.5 font-mono text-sm font-semibold text-[var(--text-0)]">
                        {formatUsdtDisplay(data.wallet.reservedMinor ?? '0')}
                      </p>
                    </div>
                    <div className="rounded-[var(--r-md)] border border-[var(--border)] bg-[var(--bg-raised)]/50 p-3">
                      <p className="text-[11px] text-[var(--text-2)]">Pending Deposits</p>
                      <p className="mt-0.5 font-mono text-sm font-semibold text-[var(--amber)]">{data.deposits.pending}</p>
                    </div>
                  </div>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <Link href={ROUTES.reseller.settings} className="ab-btn-primary h-8 text-xs">
                      {payments.binance ? 'Binance Pay Ready' : 'Configure Binance Pay'}
                    </Link>
                    <button
                      type="button"
                      className="ab-btn-secondary h-8 text-xs"
                      onClick={() => {
                        if (payments.address) {
                          void navigator.clipboard.writeText(payments.address);
                          toast.success('BEP20 address copied');
                          return;
                        }
                        toast.message('Add a BEP20 address in settings');
                      }}
                    >
                      <Copy size={12} aria-hidden="true" />
                      {payments.address ? 'Copy BEP20 Address' : 'Add BEP20 Address'}
                    </button>
                    <Link href={ROUTES.reseller.walletHistory} className="ab-btn-secondary h-8 text-xs">
                      Full Ledger
                    </Link>
                  </div>
                  {payments.address ? (
                    <p className="mt-2 break-all font-mono text-[11px] text-[var(--text-3)]">{payments.address}</p>
                  ) : null}
                </div>
                <div className="flex flex-col justify-end rounded-[var(--r-md)] border border-[var(--border)] bg-[var(--bg-raised)]/40 p-4">
                  <p className="mb-2 text-xs font-medium text-[var(--text-2)]">Balance Trend</p>
                  <BalanceChart points={[...ledger].reverse().map((row) => Number(row.balanceAfter) / 1_000_000)} />
                </div>
              </div>
            </Card>
          ) : null}

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label="Total Credited" value={data.deposits.totalCredited} />
            <StatCard label="Approved" value={String(data.deposits.approved)} />
            <StatCard label="Pending" value={String(data.deposits.pending)} />
            <StatCard label="Failed" value={String(data.deposits.failed)} />
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <div className="flex items-center gap-2">
                <KeyRound size={16} className="text-[var(--accent)]" aria-hidden="true" />
                <h2 className="text-sm font-semibold text-[var(--text-0)]">Redeem Deposit Token</h2>
              </div>
              <p className="mt-1 text-xs text-[var(--text-2)]">Enter a 12-digit top-up token issued by the platform owner.</p>
              <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                <input
                  value={digitsOnly}
                  onChange={(event) => setToken(event.target.value)}
                  placeholder="12-digit token"
                  className="ab-input flex-1 font-mono tracking-widest"
                />
                <button type="button" disabled={!formatValid} onClick={() => void redeem()} className="ab-btn-primary">
                  Redeem
                </button>
              </div>
              {redeemed && message ? (
                <p className="mt-3 flex items-center gap-1.5 text-xs font-medium text-[var(--green)]">
                  <CheckCircle2 size={14} aria-hidden="true" /> {message}
                </p>
              ) : null}
              <div className="mt-5">
                <DataTable columns={tokenColumns} rows={data.tokens} rowKey={(row) => row.id} emptyMessage="No tokens assigned yet." />
              </div>
            </Card>

            <Card>
              <h2 className="mb-3 text-sm font-semibold text-[var(--text-0)]">Recent Ledger Activity</h2>
              {ledger.length === 0 ? (
                <p className="py-6 text-center text-xs text-[var(--text-2)]">No ledger entries yet.</p>
              ) : (
                <ul className="divide-y divide-[var(--border)]">
                  {ledger.slice(0, 8).map((row) => (
                    <li key={row.id} className="flex items-center justify-between py-2.5 text-xs">
                      <div>
                        <p className="font-medium capitalize text-[var(--text-0)]">{row.entryType.replaceAll('_', ' ')}</p>
                        <p className="text-[11px] text-[var(--text-3)]">{row.note || new Date(row.createdAt).toLocaleString()}</p>
                      </div>
                      <span className="font-mono font-medium text-[var(--text-0)]">{formatUsdtDisplay(row.amount)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>

          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-sm font-semibold text-[var(--text-0)]">Transaction History</h2>
              <div className="flex flex-wrap gap-2">
                <div className="relative">
                  <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-3)]" aria-hidden="true" />
                  <input
                    value={q}
                    onChange={(event) => setQ(event.target.value)}
                    placeholder="Search TxID / user / note…"
                    className="ab-input h-9 w-56 pl-8 text-xs"
                  />
                </div>
                <select value={status} onChange={(event) => setStatus(event.target.value)} className="ab-select h-9 text-xs">
                  <option value="all">All statuses</option>
                  <option value="approved">Approved</option>
                  <option value="pending">Pending</option>
                  <option value="failed">Failed</option>
                </select>
                <select value={source} onChange={(event) => setSource(event.target.value)} className="ab-select h-9 text-xs">
                  <option value="all">All sources</option>
                  <option value="binance_pay">Binance Pay</option>
                  <option value="usdt_bep20">USDT BEP20</option>
                </select>
              </div>
            </div>
            <DataTable
              columns={depositColumns}
              rows={data.deposits.rows}
              rowKey={(row) => `${row.txid}-${row.when}`}
              emptyMessage="No deposit records."
            />
          </section>

          <section className="space-y-3">
            <h2 className="text-sm font-semibold text-[var(--text-0)]">Audit Log</h2>
            {data.audit.length === 0 ? (
              <EmptyState message="No audit events yet." />
            ) : (
              <Card padding="p-0">
                <ul className="divide-y divide-[var(--border)]">
                  {data.audit.map((row) => (
                    <li key={row.id} className="flex items-start gap-3 px-5 py-3.5">
                      <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${auditDotClass(row.eventType)}`} />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-medium text-[var(--text-0)]">{row.description}</p>
                        <p className="mt-0.5 text-[11px] text-[var(--text-2)]">
                          {row.user} · {row.amount} · {row.method}
                        </p>
                      </div>
                      <span className="shrink-0 text-[11px] text-[var(--text-3)]">
                        {new Date(row.timestamp).toLocaleString()}
                      </span>
                    </li>
                  ))}
                </ul>
              </Card>
            )}
          </section>
        </>
      )}
    </div>
  );
}
