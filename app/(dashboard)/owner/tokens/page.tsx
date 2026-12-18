/**
 * @file app/(dashboard)/owner/tokens/page.tsx
 *
 * Owner top-up token management: create, list, filter, and revoke.
 *
 * @module Dashboard
 */

'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { Copy, KeyRound } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { DataTable, type DataTableColumn } from '@/components/ui/data-table';
import { DocumentTitle } from '@/components/ui/DocumentTitle';
import { PageError } from '@/components/ui/PageError';
import { PageHeader } from '@/components/ui/page-header';
import { SkeletonTable } from '@/components/ui/Skeleton';
import { copyToClipboard } from '@/lib/clipboard';
import { TokenStatusBadge } from '@/components/wallet/ledger-badges';
import { formatUsdt, usdtToMinor } from '@/lib/money';
import { API_ROUTES } from '@/lib/navigation';
import { ValidationError } from '@/lib/errors';
import type { TokenStatus } from '@/modules/wallet/types';

type TokenRow = {
  readonly id: string;
  readonly token: string;
  readonly amountUsdt: string;
  readonly status: TokenStatus;
  readonly tenantId: string | null;
  readonly expiresAt: string | null;
  readonly createdAt: string;
};

type ResellerOption = {
  readonly tenantId: string;
  readonly displayName: string;
  readonly tenantName: string;
  readonly status: string;
};

const TABS: ReadonlyArray<{ id: 'all' | TokenStatus; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'active', label: 'Active' },
  { id: 'redeemed', label: 'Redeemed' },
  { id: 'expired', label: 'Expired' },
  { id: 'revoked', label: 'Revoked' },
];

function minorPreview(amountStr: string): string | null {
  try {
    return usdtToMinor(amountStr).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  } catch (error: unknown) {
    if (error instanceof ValidationError) return null;
    return null;
  }
}

export default function OwnerTokensPage(): JSX.Element {
  const [rows, setRows] = useState<TokenRow[]>([]);
  const [resellers, setResellers] = useState<ResellerOption[]>([]);
  const [tab, setTab] = useState<(typeof TABS)[number]['id']>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [amount, setAmount] = useState('50.00');
  const [tenantId, setTenantId] = useState('');
  const [expiresAt, setExpiresAt] = useState('');
  const [creating, setCreating] = useState(false);
  const [revealedToken, setRevealedToken] = useState<string | null>(null);
  const [pendingId, setPendingId] = useState<string | null>(null);

  const load = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError(null);
    try {
      const url =
        tab === 'all' ? API_ROUTES.adminTokens : `${API_ROUTES.adminTokens}?status=${encodeURIComponent(tab)}`;
      const [tokenRes, resellerRes] = await Promise.all([fetch(url), fetch(`${API_ROUTES.resellers}?limit=100`)]);
      const json = (await tokenRes.json()) as {
        success: boolean;
        data?: TokenRow[];
        error?: { message: string };
      };
      if (!json.success || !json.data) {
        setError(json.error?.message ?? 'Unable to load tokens');
        setRows([]);
        return;
      }
      setRows(json.data);
      const resellerJson = (await resellerRes.json()) as {
        success: boolean;
        data?: ResellerOption[] | { rows: ResellerOption[] };
      };
      if (resellerJson.success && resellerJson.data) {
        const list = Array.isArray(resellerJson.data) ? resellerJson.data : resellerJson.data.rows;
        setResellers(list.filter((row) => row.status === 'active'));
      }
    } catch {
      setError('Unable to load tokens');
    } finally {
      setLoading(false);
    }
  }, [tab]);

  useEffect(() => {
    void load();
  }, [load]);

  const preview = useMemo(() => minorPreview(amount), [amount]);

  async function createToken(): Promise<void> {
    setCreating(true);
    setError(null);
    setRevealedToken(null);
    try {
      const response = await fetch(API_ROUTES.adminTokens, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amountUsdtStr: amount,
          ...(tenantId ? { tenantId } : {}),
          ...(expiresAt ? { expiresAt: new Date(expiresAt).toISOString() } : {}),
        }),
      });
      const json = (await response.json()) as {
        success: boolean;
        data?: { token: string };
        error?: { message: string };
      };
      if (!json.success || !json.data) {
        setError(json.error?.message ?? 'Unable to create token');
        return;
      }
      setRevealedToken(json.data.token);
      toast.success('Token generated — copy it now');
      await load();
    } finally {
      setCreating(false);
    }
  }

  async function revoke(tokenId: string): Promise<void> {
    if (!window.confirm('Revoke this token? It can no longer be redeemed.')) return;
    setPendingId(tokenId);
    try {
      const response = await fetch(API_ROUTES.adminTokenRevoke(tokenId), { method: 'POST' });
      const json = (await response.json()) as { success: boolean; error?: { message: string } };
      if (!json.success) {
        setError(json.error?.message ?? 'Unable to revoke token');
        return;
      }
      toast.success('Token revoked');
      await load();
    } finally {
      setPendingId(null);
    }
  }

  const columns: ReadonlyArray<DataTableColumn<TokenRow>> = [
    { key: 'token', header: 'Token', render: (row) => <span className="font-mono text-xs">{row.token}</span> },
    { key: 'amount', header: 'Amount', render: (row) => <span className="font-mono text-xs font-medium">{formatUsdt(BigInt(row.amountUsdt))}</span> },
    {
      key: 'assigned',
      header: 'Assigned Store',
      render: (row) => {
        if (!row.tenantId) return <span className="text-xs text-[var(--text-2)]">Any store</span>;
        const match = resellers.find((item) => item.tenantId === row.tenantId);
        return <span className="text-xs font-medium">{match?.tenantName ?? row.tenantId.slice(0, 8)}</span>;
      },
    },
    { key: 'status', header: 'Status', render: (row) => <TokenStatusBadge status={row.status} /> },
    { key: 'created', header: 'Created', render: (row) => <span className="text-xs text-[var(--text-2)]">{new Date(row.createdAt).toLocaleString()}</span> },
    { key: 'expires', header: 'Expires', render: (row) => <span className="text-xs text-[var(--text-2)]">{row.expiresAt ? new Date(row.expiresAt).toLocaleString() : 'Never'}</span> },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (row) =>
        row.status === 'active' ? (
          <button
            type="button"
            disabled={pendingId === row.id}
            onClick={() => void revoke(row.id)}
            className="cursor-pointer text-xs font-medium text-[var(--red)] hover:underline disabled:opacity-50"
          >
            Revoke
          </button>
        ) : (
          <span className="text-xs text-[var(--text-3)]">—</span>
        ),
    },
  ];

  return (
    <div className="space-y-6">
      <DocumentTitle title="Deposit Tokens — Hexo Elite Commerce" />
      <PageHeader
        title="Deposit Tokens"
        description="Generate single-use 12-digit top-up codes to credit reseller wholesale wallets"
      />

      <Card>
        <h2 className="text-sm font-semibold text-[var(--text-0)]">Generate New Token</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <label className="text-xs font-medium text-[var(--text-2)]">
            Amount (USDT)
            <input
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
              className="ab-input mt-1.5 font-mono"
            />
            <span className="mt-1 block text-[11px] font-normal text-[var(--text-3)]">
              {preview ? `= ${preview} minor units` : 'Enter a valid USDT amount'}
            </span>
          </label>
          <label className="text-xs font-medium text-[var(--text-2)]">
            Assign to reseller store
            <select value={tenantId} onChange={(event) => setTenantId(event.target.value)} className="ab-select mt-1.5 w-full">
              <option value="">Any active store</option>
              {resellers.map((reseller) => (
                <option key={reseller.tenantId} value={reseller.tenantId}>
                  {reseller.displayName} ({reseller.tenantName})
                </option>
              ))}
            </select>
          </label>
          <label className="text-xs font-medium text-[var(--text-2)]">
            Expiration (optional)
            <input
              type="datetime-local"
              value={expiresAt}
              onChange={(event) => setExpiresAt(event.target.value)}
              className="ab-input mt-1.5"
            />
          </label>
        </div>

        <button type="button" disabled={creating} onClick={() => void createToken()} className="ab-btn-primary mt-4">
          <KeyRound size={14} aria-hidden="true" />
          {creating ? 'Generating…' : 'Generate 12-Digit Token'}
        </button>

        {revealedToken ? (
          <div className="mt-4 rounded-[var(--r-md)] border border-[var(--amber)]/30 bg-[var(--amber-soft)] p-4">
            <p className="text-xs font-semibold text-[var(--amber)]">
              Shown once only — copy this token and send it to the reseller.
            </p>
            <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
              <p className="font-mono text-lg font-semibold tracking-widest text-[var(--text-0)]">{revealedToken}</p>
              <button
                type="button"
                className="ab-btn-secondary h-8 text-xs"
                onClick={() => {
                  void copyToClipboard(revealedToken).then((ok) => {
                    toast[ok ? 'success' : 'error'](ok ? 'Copied' : 'Copy failed');
                  });
                }}
              >
                <Copy size={13} aria-hidden="true" /> Copy Token
              </button>
            </div>
          </div>
        ) : null}
      </Card>

      <div className="inline-flex flex-wrap gap-1 rounded-[var(--r-md)] border border-[var(--border)] bg-[var(--bg-raised)] p-0.5">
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

      {error ? <PageError message={error} onRetry={() => void load()} /> : null}
      {loading ? (
        <SkeletonTable />
      ) : (
        <DataTable
          columns={columns}
          rows={rows}
          rowKey={(row) => row.id}
          emptyMessage={`No ${tab === 'all' ? '' : `${tab} `}tokens yet`}
        />
      )}
    </div>
  );
}
