/**
 * @file app/(dashboard)/owner/wallets/page.tsx
 *
 * Owner overview of reseller wallets with manual credit/debit adjustments.
 *
 * @module Dashboard
 */

'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { ArrowUpRight, KeyRound, Search, Wallet } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { DataTable, type DataTableColumn } from '@/components/ui/data-table';
import { DocumentTitle } from '@/components/ui/DocumentTitle';
import { PageError } from '@/components/ui/PageError';
import { PageHeader } from '@/components/ui/page-header';
import { SkeletonTable } from '@/components/ui/Skeleton';
import { AnimatedCounter } from '@/components/motion/AnimatedCounter';
import { formatRelativeTime } from '@/lib/relative-time';
import { formatUsdt } from '@/lib/money';
import { API_ROUTES, ROUTES } from '@/lib/navigation';

type OwnerWallet = {
  readonly totalMinor: string;
  readonly availableMinor: string;
  readonly reservedMinor: string;
  readonly recent: ReadonlyArray<{ readonly id: string; readonly amountMinor: string; readonly createdAt: string }>;
};

type WalletRow = {
  readonly walletId: string;
  readonly tenantId: string;
  readonly tenantName: string;
  readonly resellerName: string;
  readonly balanceTotal: string;
  readonly balanceReserved: string;
  readonly balanceAvailable: string;
  readonly lastActivityAt: string;
};

export default function OwnerWalletsPage(): JSX.Element {
  const [rows, setRows] = useState<WalletRow[]>([]);
  const [owner, setOwner] = useState<OwnerWallet | null>(null);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [adjustId, setAdjustId] = useState<string | null>(null);
  const [mode, setMode] = useState<'credit' | 'debit'>('credit');
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(API_ROUTES.adminWallets);
      const json = (await response.json()) as {
        success: boolean;
        data?: { wallets: WalletRow[]; owner: OwnerWallet };
        error?: { message: string };
      };
      if (!json.success || !json.data) {
        setError(json.error?.message ?? 'Unable to load wallets');
        setRows([]);
        return;
      }
      setRows(json.data.wallets);
      setOwner(json.data.owner);
    } catch {
      setError('Unable to load wallets');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function submitAdjust(): Promise<void> {
    if (!adjustId) return;
    setSaving(true);
    setError(null);
    try {
      const url = mode === 'credit' ? API_ROUTES.adminWalletCredit(adjustId) : API_ROUTES.adminWalletDebit(adjustId);
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amountUsdtStr: amount, note }),
      });
      const json = (await response.json()) as { success: boolean; error?: { message: string } };
      if (!json.success) {
        setError(json.error?.message ?? 'Unable to adjust wallet');
        return;
      }
      toast.success('Wallet adjusted');
      setAdjustId(null);
      setAmount('');
      setNote('');
      await load();
    } finally {
      setSaving(false);
    }
  }

  const columns: ReadonlyArray<DataTableColumn<WalletRow>> = [
    { key: 'reseller', header: 'Owner', render: (row) => <span className="font-medium">{row.resellerName}</span> },
    { key: 'tenant', header: 'Store', render: (row) => <span className="text-[var(--text-2)]">{row.tenantName}</span> },
    { key: 'total', header: 'Total', render: (row) => <span className="font-mono text-xs">{formatUsdt(BigInt(row.balanceTotal))}</span> },
    { key: 'reserved', header: 'Reserved', render: (row) => <span className="font-mono text-xs text-[var(--text-2)]">{formatUsdt(BigInt(row.balanceReserved))}</span> },
    { key: 'available', header: 'Available', render: (row) => <span className="font-mono text-xs font-semibold text-[var(--green)]">{formatUsdt(BigInt(row.balanceAvailable))}</span> },
    {
      key: 'activity',
      header: 'Last Activity',
      render: (row) => <span className="text-xs text-[var(--text-2)]">{formatRelativeTime(row.lastActivityAt)}</span>,
    },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (row) => (
        <div className="flex items-center justify-end gap-2">
          <Link href={ROUTES.owner.walletDetail(row.walletId)} className="ab-btn-secondary h-7 px-2.5 text-xs">
            Ledger
          </Link>
          <button
            type="button"
            className="ab-btn-primary h-7 px-2.5 text-xs"
            onClick={() => {
              setAdjustId(row.walletId);
              setMode('credit');
            }}
          >
            Adjust
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <DocumentTitle title="Wallets — Hexo Elite Commerce" />
      <PageHeader
        title="Wallets & Ledgers"
        description="Owner store balance and prepaid reseller wholesale accounts"
        actions={
          <Link href={ROUTES.owner.tokens} className="ab-btn-primary">
            <KeyRound size={14} aria-hidden="true" /> Issue Top-up Token
          </Link>
        }
      />

      {owner ? (
        <Card>
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--border)] pb-4">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-[var(--r-md)] bg-[var(--accent-surface)] text-[var(--accent)]">
                <Wallet size={18} aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-sm font-semibold text-[var(--text-0)]">Owner Store Wallet</h2>
                <p className="text-xs text-[var(--text-2)]">Direct revenue collected from your owner Telegram store</p>
              </div>
            </div>
            <Link href={`${ROUTES.owner.orders}?store=mine`} className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent)] hover:underline">
              View store orders <ArrowUpRight size={13} aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            <div className="rounded-[var(--r-md)] border border-[var(--border)] bg-[var(--bg-raised)]/50 p-4">
              <p className="text-xs font-medium text-[var(--text-2)]">Total Balance</p>
              <p className="mt-1 font-mono text-2xl font-semibold text-[var(--text-0)]">
                <AnimatedCounter value={Number(owner.totalMinor) / 1_000_000} decimals={2} suffix=" USDT" />
              </p>
            </div>
            <div className="rounded-[var(--r-md)] border border-[var(--border)] bg-[var(--bg-raised)]/50 p-4">
              <p className="text-xs font-medium text-[var(--text-2)]">Available</p>
              <p className="mt-1 font-mono text-xl font-semibold text-[var(--green)]">{formatUsdt(BigInt(owner.availableMinor))}</p>
            </div>
            <div className="rounded-[var(--r-md)] border border-[var(--border)] bg-[var(--bg-raised)]/50 p-4">
              <p className="text-xs font-medium text-[var(--text-2)]">Reserved</p>
              <p className="mt-1 font-mono text-xl font-semibold text-[var(--text-1)]">{formatUsdt(BigInt(owner.reservedMinor))}</p>
            </div>
          </div>

          <ul className="mt-4 divide-y divide-[var(--border)]">
            {owner.recent.length === 0 ? (
              <li className="py-2 text-xs text-[var(--text-3)]">No paid orders from your owner store yet.</li>
            ) : (
              owner.recent.map((item) => (
                <li key={item.id} className="flex items-center justify-between py-2.5 text-xs">
                  <span className="font-mono text-[var(--text-2)]">{item.id.slice(0, 8).toUpperCase()}</span>
                  <span className="font-mono font-medium text-[var(--text-0)]">
                    {formatUsdt(BigInt(item.amountMinor))} · <span className="font-sans font-normal text-[var(--text-2)]">{formatRelativeTime(item.createdAt)}</span>
                  </span>
                </li>
              ))
            )}
          </ul>
        </Card>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-sm font-semibold text-[var(--text-0)]">Reseller Wallets ({rows.length})</h2>
        <div className="relative min-w-[240px]">
          <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-3)]" aria-hidden="true" />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search reseller or store…"
            aria-label="Search resellers"
            className="ab-input h-9 pl-8 text-xs"
          />
        </div>
      </div>

      {error ? <PageError message={error} onRetry={() => void load()} /> : null}
      {loading ? (
        <SkeletonTable />
      ) : (
        <DataTable
          columns={columns}
          rows={rows.filter((row) => {
            const needle = search.trim().toLowerCase();
            return needle.length === 0 || `${row.resellerName} ${row.tenantName}`.toLowerCase().includes(needle);
          })}
          rowKey={(row) => row.walletId}
          emptyMessage="No reseller wallets yet"
        />
      )}

      {adjustId ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4 backdrop-blur-[1px]">
          <div className="w-full max-w-md rounded-[var(--r-xl)] border border-[var(--border)] bg-[var(--bg-card)] p-6 shadow-[var(--shadow-lg)]">
            <h2 className="text-base font-semibold text-[var(--text-0)]">Adjust Wallet Balance</h2>
            <p className="mt-1 text-xs text-[var(--text-2)]">Creates an immutable credit or debit entry in the reseller&apos;s ledger.</p>
            <div className="mt-4 inline-flex rounded-[var(--r-md)] border border-[var(--border)] bg-[var(--bg-raised)] p-0.5">
              <button
                type="button"
                onClick={() => setMode('credit')}
                className={`cursor-pointer rounded-[6px] px-4 py-1.5 text-xs font-medium ${mode === 'credit' ? 'bg-[var(--green-soft)] text-[var(--green)] shadow-sm' : 'text-[var(--text-2)]'}`}
              >
                Credit (+)
              </button>
              <button
                type="button"
                onClick={() => setMode('debit')}
                className={`cursor-pointer rounded-[6px] px-4 py-1.5 text-xs font-medium ${mode === 'debit' ? 'bg-[var(--red-soft)] text-[var(--red)] shadow-sm' : 'text-[var(--text-2)]'}`}
              >
                Debit (−)
              </button>
            </div>
            <label className="mt-4 block text-xs font-medium text-[var(--text-2)]">
              Amount (USDT)
              <input
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
                placeholder="10.00"
                className="ab-input mt-1 font-mono"
              />
            </label>
            <label className="mt-3 block text-xs font-medium text-[var(--text-2)]">
              Audit Note
              <input
                value={note}
                onChange={(event) => setNote(event.target.value)}
                placeholder="Reason for adjustment"
                className="ab-input mt-1"
              />
            </label>
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" className="ab-btn-secondary h-9 text-xs" onClick={() => setAdjustId(null)}>
                Cancel
              </button>
              <button type="button" disabled={saving} onClick={() => void submitAdjust()} className="ab-btn-primary h-9 text-xs">
                {saving ? 'Saving…' : 'Apply Adjustment'}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
