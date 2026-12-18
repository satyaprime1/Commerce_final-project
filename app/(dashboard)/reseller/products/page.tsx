/**
 * @file app/(dashboard)/reseller/products/page.tsx
 *
 * Reseller store catalog: browse owner products, configure retail pricing, and manage store visibility.
 *
 * @module Dashboard
 */

'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { Check, Package, Percent, Search, ShoppingBag, Tag } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { ErrorState } from '@/components/ui/fetch-states';
import { EmptyState } from '@/components/ui/EmptyState';
import { DocumentTitle } from '@/components/ui/DocumentTitle';
import { PageHeader } from '@/components/ui/page-header';
import { SkeletonPage } from '@/components/ui/Skeleton';
import { formatUsdt, usdtToMinor } from '@/lib/money';
import { API_ROUTES } from '@/lib/navigation';
import { getMarginMinor, getMarginPercent } from '@/modules/pricing';

type CatalogListing = {
  readonly id: string;
  readonly retailPriceMinor: string;
  readonly isVisible: boolean;
};

type CatalogRow = {
  readonly id: string;
  readonly title: string;
  readonly description: string | null;
  readonly category: string | null;
  readonly deliveryType: string;
  readonly wholesalePriceMinor: string;
  readonly retailPriceMinor: string;
  readonly stockUnlimited: boolean;
  readonly stockCount: number | null;
  readonly estimatedDeliveryMinutes: number | null;
  readonly listing: CatalogListing | null;
  readonly isListed: boolean;
};

type Tab = 'available' | 'store';

function usdtFromMinor(minor: string): string {
  return formatUsdt(BigInt(minor)).replace(' USDT', '');
}

function deliveryLabel(value: string): string {
  if (value === 'file_reusable') return 'File delivery';
  if (value === 'inventory_unit') return 'License key';
  if (value === 'supplier_api') return 'Supplier API';
  return 'Manual';
}

function stockLabel(row: CatalogRow): string {
  if (row.stockUnlimited) return 'Unlimited';
  return `${row.stockCount ?? 0} in stock`;
}

function marginFor(wholesaleMinor: string, retailUsdt: string): { text: string; tone: 'ok' | 'low' | 'error' } | null {
  try {
    const wholesale = BigInt(wholesaleMinor);
    const retail = usdtToMinor(retailUsdt || '0');
    if (retail < wholesale) {
      return { text: 'Must be above wholesale cost', tone: 'error' };
    }
    const profit = getMarginMinor(wholesale, retail);
    const percent = getMarginPercent(wholesale, retail);
    return {
      text: `+${formatUsdt(profit)} (${percent.toFixed(0)}%) margin`,
      tone: percent < 10 ? 'low' : 'ok',
    };
  } catch {
    return null;
  }
}

export default function ResellerProductsPage(): JSX.Element {
  const [tab, setTab] = useState<Tab>('available');
  const [rows, setRows] = useState<CatalogRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [markup, setMarkup] = useState('0');
  const [savingId, setSavingId] = useState<string | null>(null);

  const load = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError(null);
    try {
      const [catalogRes, settingsRes] = await Promise.all([
        fetch(API_ROUTES.resellerCatalog),
        fetch(API_ROUTES.resellerSettings),
      ]);
      const json = (await catalogRes.json()) as {
        success: boolean;
        data?: CatalogRow[];
        error?: { message: string };
      };
      if (!json.success || !json.data) {
        setError(json.error?.message ?? 'Unable to load products');
        return;
      }
      setRows(json.data);
      setDrafts((current) => {
        const next = { ...current };
        for (const row of json.data ?? []) {
          if (next[row.id] === undefined) {
            next[row.id] = usdtFromMinor(row.listing?.retailPriceMinor ?? row.retailPriceMinor);
          }
        }
        return next;
      });
      const settingsJson = (await settingsRes.json()) as {
        success: boolean;
        data?: { settings: { markupPercent: number } };
      };
      if (settingsJson.success && settingsJson.data) {
        setMarkup(String(settingsJson.data.settings.markupPercent));
      }
    } catch {
      setError('Unable to load products');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const categories = useMemo(() => {
    const set = new Set<string>();
    for (const row of rows) {
      if (row.category) set.add(row.category);
    }
    return [...set].sort();
  }, [rows]);

  const listedCount = rows.filter((row) => row.isListed).length;
  const visibleRows = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const filtered = rows.filter((row) => {
      if (categoryFilter !== 'all' && row.category !== categoryFilter) return false;
      if (needle.length > 0 && !`${row.title} ${row.category ?? ''}`.toLowerCase().includes(needle)) return false;
      return tab === 'store' ? row.isListed : true;
    });
    return filtered;
  }, [query, categoryFilter, rows, tab]);

  async function savePrice(row: CatalogRow): Promise<void> {
    const draft = drafts[row.id] ?? '';
    const margin = marginFor(row.wholesalePriceMinor, draft);
    if (margin?.tone === 'error' || margin === null) {
      setError(margin?.text ?? 'Enter a price above cost');
      return;
    }
    setSavingId(row.id);
    setError(null);
    try {
      const retailPriceMinor = usdtToMinor(draft).toString();
      const response = row.listing
        ? await fetch(API_ROUTES.resellerListing(row.listing.id), {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ retailPriceStr: retailPriceMinor }),
          })
        : await fetch(API_ROUTES.resellerCatalog, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ productId: row.id, retailPriceMinor }),
          });
      const json = (await response.json()) as { success: boolean; error?: { message: string } };
      if (!json.success) {
        setError(json.error?.message ?? 'Unable to save price');
        return;
      }
      toast.success(row.listing ? 'Price updated' : 'Added to store');
      await load();
    } catch {
      setError('Unable to save price');
    } finally {
      setSavingId(null);
    }
  }

  async function toggleVisible(row: CatalogRow): Promise<void> {
    if (!row.listing) return;
    const nextVisible = !row.listing.isVisible;
    setRows((current) =>
      current.map((item) =>
        item.id === row.id && item.listing ? { ...item, listing: { ...item.listing, isVisible: nextVisible } } : item,
      ),
    );
    const response = await fetch(API_ROUTES.resellerListing(row.listing.id), {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isVisible: nextVisible }),
    });
    const json = (await response.json()) as { success: boolean; error?: { message: string } };
    if (!json.success) {
      setRows((current) =>
        current.map((item) =>
          item.id === row.id && item.listing
            ? { ...item, listing: { ...item.listing, isVisible: row.listing!.isVisible } }
            : item,
        ),
      );
      toast.error(json.error?.message ?? 'Unable to update visibility');
    }
  }

  async function removeListing(row: CatalogRow): Promise<void> {
    if (!row.listing) return;
    const response = await fetch(API_ROUTES.resellerListing(row.listing.id), {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isVisible: false }),
    });
    const json = (await response.json()) as { success: boolean; error?: { message: string } };
    if (!json.success) {
      setError(json.error?.message ?? 'Unable to remove listing');
      return;
    }
    toast.success('Hidden from store');
    await load();
  }

  async function applyMarkup(): Promise<void> {
    const percent = Number(markup);
    if (!Number.isFinite(percent) || percent < 0) {
      setError('Enter a markup percent of 0 or more');
      return;
    }
    const response = await fetch(API_ROUTES.resellerMarkup, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ markupPercent: percent }),
    });
    const json = (await response.json()) as { success: boolean; error?: { message: string } };
    if (!json.success) {
      setError(json.error?.message ?? 'Unable to apply markup');
      return;
    }
    const hundredths = BigInt(Math.round(percent * 100));
    const unlisted = rows.filter((row) => !row.isListed);
    for (const row of unlisted) {
      const retail = (BigInt(row.wholesalePriceMinor) * (10000n + hundredths)) / 10000n;
      const created = await fetch(API_ROUTES.resellerCatalog, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId: row.id, retailPriceMinor: retail.toString() }),
      });
      const createdJson = (await created.json()) as { success: boolean; error?: { message: string } };
      if (!createdJson.success) {
        setError(createdJson.error?.message ?? 'Unable to list every product');
        return;
      }
    }
    toast.success(`Applied ${percent}% markup across catalog`);
    setDrafts({});
    await load();
  }

  return (
    <div className="space-y-5">
      <DocumentTitle title="Products & Pricing — Hexo Elite Commerce" />
      <PageHeader
        title="Products & Pricing"
        description="Published owner products appear automatically. Set your retail margin and publish to your Telegram bot."
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="flex flex-col justify-between gap-3 rounded-[var(--r-lg)] border border-[var(--border)] bg-[var(--bg-card)] p-4 shadow-[var(--shadow-card)] lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex rounded-[var(--r-md)] border border-[var(--border)] bg-[var(--bg-raised)] p-0.5">
              <button
                type="button"
                onClick={() => setTab('available')}
                className={`cursor-pointer rounded-[6px] px-3 py-1.5 text-xs font-medium transition-all ${
                  tab === 'available'
                    ? 'bg-[var(--bg-card)] text-[var(--text-0)] shadow-sm'
                    : 'text-[var(--text-2)] hover:text-[var(--text-0)]'
                }`}
              >
                All Catalog ({rows.length})
              </button>
              <button
                type="button"
                onClick={() => setTab('store')}
                className={`cursor-pointer rounded-[6px] px-3 py-1.5 text-xs font-medium transition-all ${
                  tab === 'store'
                    ? 'bg-[var(--bg-card)] text-[var(--text-0)] shadow-sm'
                    : 'text-[var(--text-2)] hover:text-[var(--text-0)]'
                }`}
              >
                Listed in Store ({listedCount})
              </button>
            </div>
            {categories.length > 0 ? (
              <select
                value={categoryFilter}
                onChange={(event) => setCategoryFilter(event.target.value)}
                className="ab-select h-9 text-xs"
                aria-label="Filter category"
              >
                <option value="all">All categories</option>
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            ) : null}
          </div>
          <div className="relative">
            <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-3)]" aria-hidden="true" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search products by title or category…"
              className="ab-input pl-8"
              aria-label="Search products"
            />
          </div>
        </div>

        <div className="rounded-[var(--r-lg)] border border-[var(--border)] bg-[var(--bg-card)] p-4 shadow-[var(--shadow-card)]">
          <div className="flex items-center gap-2">
            <Percent size={15} className="text-[var(--accent)]" aria-hidden="true" />
            <p className="text-sm font-semibold text-[var(--text-0)]">Bulk Markup</p>
          </div>
          <p className="mt-1 text-xs text-[var(--text-2)]">Sets selling price = wholesale cost × (1 + markup%)</p>
          <div className="mt-3 flex gap-2">
            <input
              value={markup}
              onChange={(event) => setMarkup(event.target.value)}
              className="ab-input w-24 font-mono"
              aria-label="Markup percent"
              inputMode="decimal"
            />
            <button type="button" onClick={() => void applyMarkup()} className="ab-btn-primary flex-1 text-xs">
              Apply to All
            </button>
          </div>
        </div>
      </div>

      {error ? <ErrorState message={error} onRetry={() => void load()} /> : null}
      {loading ? (
        <SkeletonPage />
      ) : visibleRows.length === 0 ? (
        <EmptyState
          iconNode={tab === 'store' ? <ShoppingBag size={20} /> : <Package size={20} />}
          title={tab === 'store' ? 'No products listed in your store' : 'No matching products'}
          description={
            tab === 'store'
              ? 'Browse the owner catalog and add products to start selling via your Telegram bot.'
              : 'Try a different search or wait for the owner to publish products.'
          }
          action={
            tab === 'store'
              ? { label: 'Browse Catalog', onClick: () => setTab('available') }
              : { label: 'Refresh', onClick: () => void load() }
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {visibleRows.map((row) => {
            const draft = drafts[row.id] ?? '';
            const margin = marginFor(row.wholesalePriceMinor, draft);
            const toneBadge =
              margin?.tone === 'error' ? 'danger' : margin?.tone === 'low' ? 'warning' : 'success';
            const isVisible = row.listing?.isVisible ?? false;

            return (
              <article
                key={row.id}
                className="flex flex-col justify-between rounded-[var(--r-lg)] border border-[var(--border)] bg-[var(--bg-card)] p-5 shadow-[var(--shadow-card)]"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h2 className="truncate text-base font-semibold text-[var(--text-0)]">{row.title}</h2>
                      <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                        <Badge variant="neutral">{deliveryLabel(row.deliveryType)}</Badge>
                        <Badge variant="neutral">{stockLabel(row)}</Badge>
                        {row.category ? (
                          <Badge variant="accent">
                            <Tag size={10} aria-hidden="true" /> {row.category}
                          </Badge>
                        ) : null}
                      </div>
                    </div>
                    {row.listing ? (
                      <button
                        type="button"
                        onClick={() => void toggleVisible(row)}
                        className={`inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-full border px-2.5 text-xs font-medium transition-colors ${
                          isVisible
                            ? 'border-[var(--green)]/25 bg-[var(--green-soft)] text-[var(--green)]'
                            : 'border-[var(--border)] bg-[var(--bg-raised)] text-[var(--text-2)]'
                        }`}
                      >
                        <span className={`h-1.5 w-1.5 rounded-full ${isVisible ? 'bg-[var(--success)]' : 'bg-[var(--text-3)]'}`} />
                        {isVisible ? 'Visible' : 'Hidden'}
                      </button>
                    ) : null}
                  </div>
                  {row.description ? (
                    <p className="mt-2.5 line-clamp-2 text-xs text-[var(--text-2)]">{row.description}</p>
                  ) : null}
                </div>

                <div className="mt-4 border-t border-[var(--border)] pt-4">
                  <div className="flex flex-wrap items-end justify-between gap-3">
                    <div className="flex items-end gap-3">
                      <div>
                        <p className="text-[11px] font-medium text-[var(--text-3)]">Wholesale cost</p>
                        <p className="mt-1 font-mono text-sm font-medium text-[var(--text-1)]">
                          {formatUsdt(BigInt(row.wholesalePriceMinor))}
                        </p>
                      </div>
                      <label className="flex flex-col gap-1 text-[11px] font-medium text-[var(--text-2)]">
                        Your retail (USDT)
                        <input
                          value={draft}
                          onChange={(event) => setDrafts((current) => ({ ...current, [row.id]: event.target.value }))}
                          className="ab-input h-8 w-28 font-mono text-xs"
                          inputMode="decimal"
                          aria-label={`Price for ${row.title}`}
                        />
                      </label>
                    </div>
                    {margin ? <Badge variant={toneBadge}>{margin.text}</Badge> : null}
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={savingId === row.id}
                      onClick={() => void savePrice(row)}
                      className="ab-btn-primary h-8 flex-1 text-xs"
                    >
                      <Check size={13} aria-hidden="true" />
                      {savingId === row.id ? 'Saving…' : row.listing ? 'Save Price' : 'Add to Store'}
                    </button>
                    {row.listing ? (
                      <button
                        type="button"
                        onClick={() => void removeListing(row)}
                        className="ab-btn-secondary h-8 text-xs text-[var(--red)] hover:border-[var(--red)]/30 hover:bg-[var(--red-soft)]"
                      >
                        Hide
                      </button>
                    ) : null}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
