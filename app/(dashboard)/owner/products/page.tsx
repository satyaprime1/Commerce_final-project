/**
 * @file app/(dashboard)/owner/products/page.tsx
 *
 * Owner product management: search, filters, table/grid toggle, and status actions.
 *
 * @module Dashboard
 */

'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { ArrowUpDown, Eye, LayoutGrid, List, Package, Plus, Search } from 'lucide-react';
import { ProductStatusBadge } from '@/components/catalog/product-status-badge';
import { Badge } from '@/components/ui/Badge';
import { DocumentTitle } from '@/components/ui/DocumentTitle';
import { EmptyState } from '@/components/ui/EmptyState';
import { PageError } from '@/components/ui/PageError';
import { DataTable, type DataTableColumn } from '@/components/ui/data-table';
import { PageHeader } from '@/components/ui/page-header';
import { SkeletonTable } from '@/components/ui/Skeleton';
import { formatUsdt } from '@/lib/money';
import { productTypeLabel } from '@/lib/product-labels';
import { API_ROUTES, ROUTES } from '@/lib/navigation';
import type { ProductStatus } from '@/modules/catalog/types';

type ProductRow = {
  readonly id: string;
  readonly sku: string;
  readonly title: string;
  readonly category: string | null;
  readonly deliveryType: string;
  readonly wholesalePriceMinor: string;
  readonly retailPriceMinor: string;
  readonly status: ProductStatus;
  readonly stockUnlimited: boolean;
  readonly stockCount: number | null;
  readonly supplierId?: string | null;
  readonly supplierName?: string | null;
  readonly typeLabel?: string;
  readonly salesCount?: number;
};

const TABS: ReadonlyArray<{ id: 'all' | ProductStatus; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'published', label: 'Published' },
  { id: 'draft', label: 'Draft' },
  { id: 'paused', label: 'Paused' },
  { id: 'archived', label: 'Archived' },
];

export default function OwnerProductsPage(): JSX.Element {
  const [rows, setRows] = useState<ProductRow[]>([]);
  const [tab, setTab] = useState<(typeof TABS)[number]['id']>('all');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [viewMode, setViewMode] = useState<'table' | 'grid'>('table');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [salesSort, setSalesSort] = useState<'none' | 'desc' | 'asc'>('none');

  const load = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError(null);
    try {
      const url =
        tab === 'all' ? API_ROUTES.products : `${API_ROUTES.products}?status=${encodeURIComponent(tab)}`;
      const response = await fetch(url);
      const json = (await response.json()) as {
        success: boolean;
        data?: ProductRow[];
        error?: { message: string };
      };
      if (!json.success || !json.data) {
        setError(json.error?.message ?? 'Unable to load products');
        setRows([]);
        return;
      }
      setRows(json.data);
    } catch {
      setError('Unable to load products');
    } finally {
      setLoading(false);
    }
  }, [tab]);

  useEffect(() => {
    void load();
  }, [load]);

  const setStatus = useCallback(
    async (productId: string, status: 'published' | 'paused'): Promise<void> => {
      const previous = rows.find((row) => row.id === productId)?.status;
      setRows((current) => current.map((row) => (row.id === productId ? { ...row, status } : row)));
      setPendingId(productId);
      try {
        const response = await fetch(API_ROUTES.productStatus(productId), {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status }),
        });
        const json = (await response.json()) as { success: boolean; error?: { message: string } };
        if (!json.success) {
          if (previous) {
            setRows((current) => current.map((row) => (row.id === productId ? { ...row, status: previous } : row)));
          }
          toast.error(json.error?.message ?? 'Unable to update status');
          return;
        }
        toast.success(status === 'published' ? 'Product published' : 'Product paused');
      } catch {
        if (previous) {
          setRows((current) => current.map((row) => (row.id === productId ? { ...row, status: previous } : row)));
        }
        toast.error('Unable to update status');
      } finally {
        setPendingId(null);
      }
    },
    [rows],
  );

  const categories = useMemo(() => {
    const set = new Set<string>();
    for (const row of rows) {
      if (row.category) {
        set.add(row.category);
      }
    }
    return [...set].sort();
  }, [rows]);

  const visible = useMemo(() => {
    const needle = search.trim().toLowerCase();
    const filtered = rows.filter((row) => {
      if (categoryFilter !== 'all' && row.category !== categoryFilter) {
        return false;
      }
      if (!needle) {
        return true;
      }
      return `${row.title} ${row.sku} ${row.category ?? ''}`.toLowerCase().includes(needle);
    });
    if (salesSort === 'none') {
      return filtered;
    }
    return [...filtered].sort((left, right) => {
      const delta = (left.salesCount ?? 0) - (right.salesCount ?? 0);
      return salesSort === 'asc' ? delta : -delta;
    });
  }, [rows, search, categoryFilter, salesSort]);

  const columns: ReadonlyArray<DataTableColumn<ProductRow>> = useMemo(
    () => [
      {
        key: 'title',
        header: 'Product',
        render: (row) => (
          <div className="min-w-[180px]">
            <Link
              href={ROUTES.owner.productDetail(row.id)}
              className="font-medium text-[var(--text-0)] hover:text-[var(--accent)]"
            >
              {row.title}
            </Link>
            <p className="font-mono text-xs text-[var(--text-3)]">{row.sku}</p>
          </div>
        ),
      },
      {
        key: 'category',
        header: 'Category',
        render: (row) => (
          <span className="text-xs text-[var(--text-2)]">{row.category ?? 'Uncategorized'}</span>
        ),
      },
      {
        key: 'delivery',
        header: 'Delivery',
        render: (row) => {
          const label = row.typeLabel ?? productTypeLabel(row);
          return <Badge variant="neutral">{label}</Badge>;
        },
      },
      {
        key: 'wholesale',
        header: 'Wholesale',
        render: (row) => <span className="font-mono text-xs">{formatUsdt(BigInt(row.wholesalePriceMinor))}</span>,
      },
      {
        key: 'retail',
        header: 'Retail',
        render: (row) => <span className="font-mono text-xs font-medium">{formatUsdt(BigInt(row.retailPriceMinor))}</span>,
      },
      {
        key: 'sales',
        header: 'Sales',
        render: (row) => {
          const count = row.salesCount ?? 0;
          return count === 0 ? (
            <span className="text-xs text-[var(--text-3)]">0</span>
          ) : (
            <span className="font-mono text-xs font-medium text-[var(--text-0)]">{count}</span>
          );
        },
      },
      {
        key: 'stock',
        header: 'Inventory',
        render: (row) => (
          <span className="text-xs text-[var(--text-2)]">
            {row.stockUnlimited ? 'Unlimited' : `${row.stockCount ?? 0} units`}
          </span>
        ),
      },
      { key: 'status', header: 'Status', render: (row) => <ProductStatusBadge status={row.status} /> },
      {
        key: 'actions',
        header: 'Actions',
        align: 'right',
        render: (row) => {
          const busy = pendingId === row.id;
          const toggleLabel = row.status === 'published' ? 'Pause' : 'Publish';
          const canToggle = row.status === 'draft' || row.status === 'published' || row.status === 'paused';
          return (
            <div className="flex items-center justify-end gap-2">
              <Link
                href={ROUTES.owner.productDetail(row.id)}
                className="inline-flex h-7 items-center gap-1 rounded-[var(--r-sm)] border border-[var(--border)] px-2 text-xs font-medium text-[var(--text-1)] hover:bg-[var(--bg-raised)]"
              >
                <Eye size={12} aria-hidden="true" /> Details
              </Link>
              <Link
                href={ROUTES.owner.productEdit(row.id)}
                className="inline-flex h-7 items-center rounded-[var(--r-sm)] border border-[var(--border)] px-2 text-xs font-medium text-[var(--text-1)] hover:bg-[var(--bg-raised)]"
              >
                Edit
              </Link>
              {canToggle ? (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void setStatus(row.id, row.status === 'published' ? 'paused' : 'published')}
                  className="inline-flex h-7 cursor-pointer items-center rounded-[var(--r-sm)] border border-[var(--border)] px-2 text-xs font-medium text-[var(--accent)] hover:bg-[var(--accent-surface)] disabled:opacity-50"
                >
                  {busy ? '…' : toggleLabel}
                </button>
              ) : null}
            </div>
          );
        },
      },
    ],
    [pendingId, setStatus],
  );

  return (
    <div className="space-y-5">
      <DocumentTitle title="Products — Hexo Elite Commerce" />
      <PageHeader
        title="Product Catalog"
        description="Manage digital goods, wholesale pricing, inventory, and delivery channels"
        actions={
          <Link href={ROUTES.owner.productNew} className="ab-btn-primary">
            <Plus size={15} aria-hidden="true" /> Add Product
          </Link>
        }
      />

      <div className="flex flex-col gap-3 rounded-[var(--r-lg)] border border-[var(--border)] bg-[var(--bg-card)] p-3.5 shadow-[var(--shadow-card)] lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-1 rounded-[var(--r-md)] border border-[var(--border)] bg-[var(--bg-raised)] p-0.5">
          {TABS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`cursor-pointer rounded-[6px] px-3 py-1.5 text-xs font-medium transition-all ${
                tab === item.id
                  ? 'bg-[var(--bg-card)] text-[var(--text-0)] shadow-sm'
                  : 'text-[var(--text-2)] hover:text-[var(--text-0)]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[200px] flex-1 sm:flex-initial">
            <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-3)]" aria-hidden="true" />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search title or SKU…"
              aria-label="Search products"
              className="ab-input h-9 pl-8 text-xs"
            />
          </div>
          {categories.length > 0 ? (
            <select
              value={categoryFilter}
              onChange={(event) => setCategoryFilter(event.target.value)}
              className="ab-select h-9 text-xs"
              aria-label="Filter by category"
            >
              <option value="all">All categories</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          ) : null}
          <button
            type="button"
            className="ab-btn-secondary h-9 px-3 text-xs"
            onClick={() => setSalesSort((current) => (current === 'desc' ? 'asc' : 'desc'))}
          >
            <ArrowUpDown size={13} aria-hidden="true" />
            Sales {salesSort === 'asc' ? '↑' : salesSort === 'desc' ? '↓' : ''}
          </button>
          <div className="inline-flex rounded-[var(--r-md)] border border-[var(--border)] bg-[var(--bg-raised)] p-0.5">
            <button
              type="button"
              aria-label="Table view"
              onClick={() => setViewMode('table')}
              className={`flex h-7 w-7 cursor-pointer items-center justify-center rounded-[5px] ${
                viewMode === 'table' ? 'bg-[var(--bg-card)] text-[var(--text-0)] shadow-sm' : 'text-[var(--text-3)]'
              }`}
            >
              <List size={14} />
            </button>
            <button
              type="button"
              aria-label="Grid view"
              onClick={() => setViewMode('grid')}
              className={`flex h-7 w-7 cursor-pointer items-center justify-center rounded-[5px] ${
                viewMode === 'grid' ? 'bg-[var(--bg-card)] text-[var(--text-0)] shadow-sm' : 'text-[var(--text-3)]'
              }`}
            >
              <LayoutGrid size={14} />
            </button>
          </div>
        </div>
      </div>

      {error ? <PageError message={error} onRetry={() => void load()} /> : null}
      {loading ? (
        <SkeletonTable rows={7} />
      ) : visible.length === 0 ? (
        <EmptyState
          iconNode={<Package size={20} />}
          title={rows.length === 0 ? 'No products yet' : 'No matching products'}
          description={
            rows.length === 0
              ? 'Add your first product to start selling across your bot and reseller stores.'
              : 'Try adjusting your search or filter criteria.'
          }
          {...(rows.length === 0 ? { action: { label: 'Add Product', href: ROUTES.owner.productNew } } : {})}
        />
      ) : viewMode === 'table' ? (
        <DataTable
          columns={columns}
          rows={visible}
          rowKey={(row) => row.id}
          emptyMessage="No products in this tab."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((row) => {
            const busy = pendingId === row.id;
            const canToggle = row.status === 'draft' || row.status === 'published' || row.status === 'paused';
            return (
              <article
                key={row.id}
                className="flex flex-col justify-between rounded-[var(--r-lg)] border border-[var(--border)] bg-[var(--bg-card)] p-5 shadow-[var(--shadow-card)] transition-shadow hover:shadow-[var(--shadow-md)]"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-mono text-[11px] font-medium text-[var(--text-3)]">{row.sku}</span>
                    <ProductStatusBadge status={row.status} />
                  </div>
                  <Link
                    href={ROUTES.owner.productDetail(row.id)}
                    className="mt-2 block text-base font-semibold text-[var(--text-0)] hover:text-[var(--accent)]"
                  >
                    {row.title}
                  </Link>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    <Badge variant="neutral">{row.typeLabel ?? productTypeLabel(row)}</Badge>
                    {row.category ? <Badge variant="neutral">{row.category}</Badge> : null}
                  </div>
                  <dl className="mt-4 grid grid-cols-3 gap-2 border-t border-[var(--border)] pt-3 text-xs">
                    <div>
                      <dt className="text-[var(--text-3)]">Wholesale</dt>
                      <dd className="mt-0.5 font-mono font-medium text-[var(--text-0)]">
                        {formatUsdt(BigInt(row.wholesalePriceMinor)).replace(' USDT', '')}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[var(--text-3)]">Retail</dt>
                      <dd className="mt-0.5 font-mono font-semibold text-[var(--accent)]">
                        {formatUsdt(BigInt(row.retailPriceMinor)).replace(' USDT', '')}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[var(--text-3)]">Stock</dt>
                      <dd className="mt-0.5 font-medium text-[var(--text-1)]">
                        {row.stockUnlimited ? '∞' : (row.stockCount ?? 0)}
                      </dd>
                    </div>
                  </dl>
                </div>
                <div className="mt-4 flex items-center gap-2 border-t border-[var(--border)] pt-3">
                  <Link href={ROUTES.owner.productDetail(row.id)} className="ab-btn-secondary h-8 flex-1 text-xs">
                    View
                  </Link>
                  <Link href={ROUTES.owner.productEdit(row.id)} className="ab-btn-secondary h-8 flex-1 text-xs">
                    Edit
                  </Link>
                  {canToggle ? (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void setStatus(row.id, row.status === 'published' ? 'paused' : 'published')}
                      className="ab-btn-primary h-8 flex-1 text-xs"
                    >
                      {busy ? '…' : row.status === 'published' ? 'Pause' : 'Publish'}
                    </button>
                  ) : null}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
