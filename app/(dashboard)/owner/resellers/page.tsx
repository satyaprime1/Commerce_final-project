/**
 * @file app/(dashboard)/owner/resellers/page.tsx
 *
 * Multi-store reseller management with KPI summary, filters, and activation controls.
 *
 * @module Dashboard
 */

'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { CheckCircle2, Clock, Plus, Search, ShieldAlert, Store } from 'lucide-react';
import { DocumentTitle } from '@/components/ui/DocumentTitle';
import { EmptyState } from '@/components/ui/EmptyState';
import { PageError } from '@/components/ui/PageError';
import { PageHeader } from '@/components/ui/page-header';
import { SkeletonTable } from '@/components/ui/Skeleton';
import { StatCard } from '@/components/ui/stat-card';
import { StatusBadge } from '@/components/ui/status-badge';
import { formatUsdt } from '@/lib/money';
import { API_ROUTES, ROUTES } from '@/lib/navigation';
import { formatRelativeTime } from '@/lib/relative-time';
import type { AccountStatus } from '@/modules/identity/types';

type ResellerRow = {
  readonly tenantId: string;
  readonly displayName: string;
  readonly email: string;
  readonly tenantName: string;
  readonly status: AccountStatus;
  readonly joinedAt: string;
  readonly walletAvailableMinor?: string;
  readonly orderCount?: number;
};

function initials(name: string): string {
  const parts = name.trim().split(/\s+/);
  return `${parts[0]?.[0] ?? 'S'}${parts[1]?.[0] ?? ''}`.toUpperCase();
}

export default function OwnerResellersPage(): JSX.Element {
  const [rows, setRows] = useState<ResellerRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<'all' | AccountStatus>('all');
  const [sort, setSort] = useState<'newest' | 'name'>('newest');

  const load = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`${API_ROUTES.resellers}?limit=100`);
      const json = (await response.json()) as {
        success: boolean;
        data?: ResellerRow[] | { rows: ResellerRow[] };
        error?: { message: string };
      };
      if (!json.success || !json.data) {
        setError(json.error?.message ?? 'Unable to load resellers');
        setRows([]);
        return;
      }
      setRows(Array.isArray(json.data) ? json.data : json.data.rows);
    } catch {
      setError('Unable to load resellers');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function setStatusFor(tenantId: string, next: 'active' | 'suspended', previous: AccountStatus): Promise<void> {
    setPendingId(tenantId);
    setRows((current) => current.map((row) => (row.tenantId === tenantId ? { ...row, status: next } : row)));
    try {
      const response = await fetch(API_ROUTES.resellerStatus(tenantId), {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: next }),
      });
      const json = (await response.json()) as { success: boolean; error?: { message: string } };
      if (!json.success) {
        setRows((current) => current.map((row) => (row.tenantId === tenantId ? { ...row, status: previous } : row)));
        toast.error(json.error?.message ?? 'Unable to update status');
        return;
      }
      toast.success(next === 'active' ? 'Store activated' : previous === 'pending' ? 'Store rejected' : 'Store suspended');
    } catch {
      setRows((current) => current.map((row) => (row.tenantId === tenantId ? { ...row, status: previous } : row)));
      toast.error('Unable to update status');
    } finally {
      setPendingId(null);
    }
  }

  const counts = useMemo(
    () => ({
      total: rows.length,
      active: rows.filter((row) => row.status === 'active').length,
      pending: rows.filter((row) => row.status === 'pending').length,
      suspended: rows.filter((row) => row.status === 'suspended').length,
    }),
    [rows],
  );

  const visible = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return rows
      .filter((row) => (status === 'all' ? true : row.status === status))
      .filter((row) =>
        needle.length === 0
          ? true
          : `${row.displayName} ${row.email} ${row.tenantName}`.toLowerCase().includes(needle),
      )
      .sort((left, right) =>
        sort === 'name'
          ? left.displayName.localeCompare(right.displayName)
          : new Date(right.joinedAt).getTime() - new Date(left.joinedAt).getTime(),
      );
  }, [rows, search, sort, status]);

  return (
    <div className="space-y-6">
      <DocumentTitle title="Stores & Resellers — Hexo Elite Commerce" />
      <PageHeader
        title="Stores & Resellers"
        description="Manage reseller storefronts, tenant isolation, approvals, and store performance"
        actions={
          <Link href={ROUTES.owner.resellersInvite} className="ab-btn-primary">
            <Plus size={15} aria-hidden="true" /> Invite Reseller
          </Link>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total Stores" value={String(counts.total)} icon={<Store size={16} />} />
        <StatCard label="Active Stores" value={String(counts.active)} icon={<CheckCircle2 size={16} />} />
        <StatCard
          label="Pending Approval"
          value={String(counts.pending)}
          trend={counts.pending > 0 ? 'Requires review' : 'None waiting'}
          trendPositive={counts.pending === 0}
          icon={<Clock size={16} />}
        />
        <StatCard label="Suspended" value={String(counts.suspended)} icon={<ShieldAlert size={16} />} />
      </div>

      <div className="flex flex-col gap-3 rounded-[var(--r-lg)] border border-[var(--border)] bg-[var(--bg-card)] p-3.5 shadow-[var(--shadow-card)] lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-1 rounded-[var(--r-md)] border border-[var(--border)] bg-[var(--bg-raised)] p-0.5" role="tablist" aria-label="Reseller status">
          {(
            [
              ['all', `All (${counts.total})`],
              ['pending', `Pending (${counts.pending})`],
              ['active', `Active (${counts.active})`],
              ['suspended', `Suspended (${counts.suspended})`],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              role="tab"
              aria-selected={status === value}
              onClick={() => setStatus(value)}
              className={`cursor-pointer rounded-[6px] px-3 py-1.5 text-xs font-medium transition-all ${
                status === value
                  ? 'bg-[var(--bg-card)] text-[var(--text-0)] shadow-sm'
                  : 'text-[var(--text-2)] hover:text-[var(--text-0)]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[220px] flex-1 sm:flex-initial">
            <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-3)]" aria-hidden="true" />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search store, owner, email…"
              className="ab-input h-9 pl-8 text-xs"
              aria-label="Search resellers"
            />
          </div>
          <select
            value={sort}
            onChange={(event) => setSort(event.target.value as typeof sort)}
            className="ab-select h-9 text-xs"
            aria-label="Sort stores"
          >
            <option value="newest">Newest first</option>
            <option value="name">Name A–Z</option>
          </select>
        </div>
      </div>

      {error ? <PageError message={error} onRetry={() => void load()} /> : null}
      {loading ? (
        <SkeletonTable rows={6} />
      ) : visible.length === 0 ? (
        <EmptyState
          iconNode={<Store size={20} />}
          title="No stores match"
          description="Invite a reseller store owner to distribute your digital catalog through their own Telegram bot."
          action={{ label: 'Invite Reseller', href: ROUTES.owner.resellersInvite }}
        />
      ) : (
        <div className="overflow-hidden rounded-[var(--r-lg)] border border-[var(--border)] bg-[var(--bg-card)] shadow-[var(--shadow-card)]">
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[var(--border)] bg-[var(--bg-raised)]/60">
                  <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-2)]">Owner</th>
                  <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-2)]">Store Name</th>
                  <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-2)]">Status</th>
                  <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-2)]">Wallet</th>
                  <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-2)]">Orders</th>
                  <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-2)]">Joined</th>
                  <th className="px-4 py-3 text-right text-[11px] font-semibold uppercase tracking-wider text-[var(--text-2)]">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {visible.map((row) => {
                  const busy = pendingId === row.tenantId;
                  return (
                    <tr key={row.tenantId} className="transition-colors hover:bg-[var(--bg-raised)]/60">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--accent-surface)] text-xs font-semibold text-[var(--accent)]">
                            {initials(row.displayName)}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate font-medium text-[var(--text-0)]">{row.displayName}</p>
                            <p className="truncate text-xs text-[var(--text-2)]">{row.email || '—'}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 font-medium text-[var(--text-0)]">{row.tenantName}</td>
                      <td className="px-4 py-3">
                        <StatusBadge status={row.status} />
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-[var(--text-0)]">
                        {row.walletAvailableMinor ? formatUsdt(BigInt(row.walletAvailableMinor)) : '—'}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-[var(--text-1)]">{row.orderCount ?? 0}</td>
                      <td className="px-4 py-3 text-xs text-[var(--text-2)]">{formatRelativeTime(row.joinedAt)}</td>
                      <td className="px-4 py-3 text-right">
                        {row.status === 'pending' ? (
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void setStatusFor(row.tenantId, 'active', row.status)}
                              className="inline-flex h-7 cursor-pointer items-center rounded-[var(--r-sm)] bg-[var(--accent)] px-2.5 text-xs font-medium text-white hover:bg-[var(--accent-hover)] disabled:opacity-50"
                            >
                              Activate
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void setStatusFor(row.tenantId, 'suspended', row.status)}
                              className="inline-flex h-7 cursor-pointer items-center rounded-[var(--r-sm)] border border-[var(--red)]/25 bg-[var(--red-soft)] px-2.5 text-xs font-medium text-[var(--red)] disabled:opacity-50"
                            >
                              Reject
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() =>
                              void setStatusFor(
                                row.tenantId,
                                row.status === 'active' ? 'suspended' : 'active',
                                row.status,
                              )
                            }
                            className={`inline-flex h-7 cursor-pointer items-center rounded-[var(--r-sm)] border px-2.5 text-xs font-medium disabled:opacity-50 ${
                              row.status === 'active'
                                ? 'border-[var(--red)]/25 text-[var(--red)] hover:bg-[var(--red-soft)]'
                                : 'border-[var(--green)]/25 text-[var(--green)] hover:bg-[var(--green-soft)]'
                            }`}
                          >
                            {row.status === 'active' ? 'Suspend' : 'Unsuspend'}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
