/**
 * @file app/(dashboard)/owner/supplier/page.tsx
 *
 * Connected supplier accounts and link to the fulfillment queue.
 */

'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { ArrowUpRight, Plus, RefreshCw, Settings, Truck, Wallet } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { PageHeader } from '@/components/ui/page-header';
import { SkeletonCard } from '@/components/ui/Skeleton';
import { API_ROUTES, ROUTES } from '@/lib/navigation';

type SupplierCard = {
  readonly supplierId: string;
  readonly supplierName: string;
  readonly baseUrl: string;
  readonly status: string;
  readonly balance: string;
  readonly membership: string | null;
  readonly lastSyncAt: string | null;
  readonly productCount: number;
  readonly hasApiKey: boolean;
};

function ago(value: string | null): string {
  if (!value) return 'Never';
  const minutes = Math.max(0, Math.round((Date.now() - new Date(value).getTime()) / 60000));
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes}m ago`;
  return `${Math.round(minutes / 60)}h ago`;
}

export default function OwnerSuppliersPage(): JSX.Element {
  const [rows, setRows] = useState<SupplierCard[]>([]);
  const [pending, setPending] = useState(0);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async (): Promise<void> => {
    setLoading(true);
    try {
      const response = await fetch(API_ROUTES.supplierBalance);
      const json = (await response.json()) as {
        success: boolean;
        data?: { balances: SupplierCard[]; pendingReviewCount: number };
      };
      if (json.success && json.data) {
        setRows(json.data.balances);
        setPending(json.data.pendingReviewCount);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function sync(supplierId: string): Promise<void> {
    setBusy(supplierId);
    try {
      const response = await fetch(API_ROUTES.supplierSync, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ supplierId }),
      });
      const json = (await response.json()) as { success: boolean; data?: { results: Array<{ synced: number; newProducts: number }> } };
      if (!json.success) {
        toast.error('Sync failed');
        return;
      }
      const summary = json.data?.results[0];
      toast.success(summary ? `Synced ${summary.synced} products (${summary.newProducts} new)` : 'Sync finished');
      await load();
    } finally {
      setBusy(null);
    }
  }

  async function balance(supplierId: string): Promise<void> {
    setBusy(supplierId);
    try {
      await fetch(`${API_ROUTES.supplierBalance}?refresh=${supplierId}`);
      toast.success('Balance updated');
      await load();
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Suppliers"
        description={pending > 0 ? `${pending} imported products awaiting pricing review` : 'Connect external supplier APIs to automate catalog & fulfillment'}
        actions={
          <>
            <Link href={ROUTES.owner.supplierOrders} className="ab-btn-secondary">
              Fulfillment Queue <ArrowUpRight size={14} aria-hidden="true" />
            </Link>
            <Link href={ROUTES.owner.supplierConnect} className="ab-btn-primary">
              <Plus size={14} aria-hidden="true" /> Connect Supplier
            </Link>
          </>
        }
      />

      {loading ? (
        <div className="grid gap-4 lg:grid-cols-2">
          <SkeletonCard className="h-48" />
          <SkeletonCard className="h-48" />
        </div>
      ) : rows.length === 0 ? (
        <EmptyState
          iconNode={<Truck size={20} />}
          title="No suppliers connected yet"
          description="Connect a supplier API to automatically import products and fulfill customer orders."
          action={{ label: 'Connect Supplier', href: ROUTES.owner.supplierConnect }}
        />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {rows.map((row) => (
            <Card key={row.supplierId} className="flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-base font-semibold text-[var(--text-0)]">{row.supplierName}</h2>
                    <p className="mt-0.5 font-mono text-xs text-[var(--text-2)]">{row.baseUrl}</p>
                  </div>
                  <Badge variant={row.status === 'active' ? 'success' : 'neutral'} dot>
                    {row.status}
                  </Badge>
                </div>
                <dl className="mt-4 grid grid-cols-3 gap-3 rounded-[var(--r-md)] border border-[var(--border)] bg-[var(--bg-raised)]/50 p-3 text-xs">
                  <div>
                    <dt className="text-[var(--text-3)]">Balance</dt>
                    <dd className="mt-0.5 font-mono font-semibold text-[var(--text-0)]">{row.balance} USDT</dd>
                  </div>
                  <div>
                    <dt className="text-[var(--text-3)]">Products</dt>
                    <dd className="mt-0.5 font-mono font-medium text-[var(--text-0)]">{row.productCount} synced</dd>
                  </div>
                  <div>
                    <dt className="text-[var(--text-3)]">Last Sync</dt>
                    <dd className="mt-0.5 text-[var(--text-1)]">{ago(row.lastSyncAt)}</dd>
                  </div>
                </dl>
              </div>
              <div className="mt-4 flex flex-wrap gap-2 border-t border-[var(--border)] pt-4">
                <Link href={ROUTES.owner.supplierDetail(row.supplierId)} className="ab-btn-primary h-8 text-xs">
                  View Products
                </Link>
                <button type="button" className="ab-btn-secondary h-8 text-xs" disabled={busy === row.supplierId} onClick={() => void sync(row.supplierId)}>
                  <RefreshCw size={12} aria-hidden="true" /> Sync Now
                </button>
                <button type="button" className="ab-btn-secondary h-8 text-xs" disabled={busy === row.supplierId} onClick={() => void balance(row.supplierId)}>
                  <Wallet size={12} aria-hidden="true" /> Refresh Balance
                </button>
                <Link href={ROUTES.owner.supplierSettings(row.supplierId)} className="ab-btn-secondary h-8 text-xs">
                  <Settings size={12} aria-hidden="true" /> Settings
                </Link>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
