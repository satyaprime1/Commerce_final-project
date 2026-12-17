/**
 * @file app/(dashboard)/owner/products/[productId]/page.tsx
 *
 * Product detail: metadata, file management, and status controls.
 *
 * @module Dashboard
 */

'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { ArrowLeft, Copy, Download, FileText, Pencil, Trash2, Upload } from 'lucide-react';
import { ProductStatusBadge } from '@/components/catalog/product-status-badge';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { PageHeader } from '@/components/ui/page-header';
import { SkeletonPage } from '@/components/ui/Skeleton';
import { formatUsdt } from '@/lib/money';
import { productTypeLabel } from '@/lib/product-labels';
import { API_ROUTES, ROUTES } from '@/lib/navigation';
import type { ProductStatus } from '@/modules/catalog/types';

type AssetDto = {
  readonly id: string;
  readonly productId: string;
  readonly contentType: string;
  readonly fileSizeBytes: number | null;
  readonly isPreview: boolean;
  readonly version: number;
};

type ProductDto = {
  readonly id: string;
  readonly sku: string;
  readonly title: string;
  readonly description: string | null;
  readonly category: string | null;
  readonly deliveryType: string;
  readonly status: ProductStatus;
  readonly wholesalePriceMinor: string;
  readonly retailPriceMinor: string;
  readonly stockUnlimited: boolean;
  readonly stockCount: number | null;
  readonly resellerEligible: boolean;
  readonly maxPurchaseQty: number;
  readonly estimatedDeliveryMinutes: number | null;
  readonly version: number;
  readonly supplierId: string | null;
  readonly supplierSku: string | null;
  readonly supplierName: string | null;
  readonly assets: AssetDto[];
};

type DetailPageProps = {
  readonly params: { readonly productId: string };
};

function formatBytes(bytes: number | null): string {
  if (bytes === null) return 'Unknown size';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function ProductDetailPage({ params }: DetailPageProps): JSX.Element {
  const [product, setProduct] = useState<ProductDto | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);
  const [downloadExpiry, setDownloadExpiry] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  const load = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(API_ROUTES.product(params.productId));
      const json = (await response.json()) as {
        success: boolean;
        data?: ProductDto;
        error?: { message: string };
      };
      if (!json.success || !json.data) {
        setError(json.error?.message ?? 'Unable to load product');
        setProduct(null);
        return;
      }
      setProduct(json.data);
    } catch {
      setError('Unable to load product');
    } finally {
      setLoading(false);
    }
  }, [params.productId]);

  useEffect(() => {
    void load();
  }, [load]);

  async function changeStatus(status: 'published' | 'paused' | 'archived'): Promise<void> {
    if (status === 'archived' && !window.confirm('Archive this product? This cannot be easily reversed.')) {
      return;
    }
    if (status !== 'archived' && !window.confirm(`Set status to ${status}?`)) {
      return;
    }
    setBusy(true);
    try {
      const response = await fetch(API_ROUTES.productStatus(params.productId), {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      const json = (await response.json()) as { success: boolean; error?: { message: string } };
      if (!json.success) {
        setError(json.error?.message ?? 'Unable to update status');
        return;
      }
      toast.success(`Product ${status}`);
      await load();
    } finally {
      setBusy(false);
    }
  }

  async function uploadFile(file: File, isPreview: boolean): Promise<void> {
    setBusy(true);
    setError(null);
    try {
      const body = new FormData();
      body.set('productId', params.productId);
      body.set('file', file);
      body.set('isPreview', isPreview ? 'true' : 'false');
      const response = await fetch(API_ROUTES.productUpload, { method: 'POST', body });
      const json = (await response.json()) as { success: boolean; error?: { message: string } };
      if (!json.success) {
        setError(json.error?.message ?? 'Upload failed');
        return;
      }
      toast.success('File uploaded');
      await load();
    } finally {
      setBusy(false);
    }
  }

  async function removeAsset(assetId: string): Promise<void> {
    if (!window.confirm('Delete this file?')) return;
    setBusy(true);
    try {
      const response = await fetch(API_ROUTES.productAsset(params.productId, assetId), {
        method: 'DELETE',
      });
      const json = (await response.json()) as { success: boolean; error?: { message: string } };
      if (!json.success) {
        setError(json.error?.message ?? 'Unable to delete file');
        return;
      }
      toast.success('File deleted');
      await load();
    } finally {
      setBusy(false);
    }
  }

  async function generateLink(assetId: string): Promise<void> {
    setBusy(true);
    try {
      const response = await fetch(API_ROUTES.productDownload(params.productId, assetId));
      const json = (await response.json()) as {
        success: boolean;
        data?: { url: string; expiresAt: string };
        error?: { message: string };
      };
      if (!json.success || !json.data) {
        setError(json.error?.message ?? 'Unable to generate download link');
        return;
      }
      setDownloadUrl(json.data.url);
      setDownloadExpiry(json.data.expiresAt);
    } finally {
      setBusy(false);
    }
  }

  if (loading) return <SkeletonPage />;
  if (!product) {
    return (
      <Card>
        <p className="text-sm text-[var(--red)]">{error ?? 'Product not found'}</p>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={product.title}
        description={`SKU: ${product.sku}`}
        actions={
          <>
            <Link href={ROUTES.owner.products} className="ab-btn-secondary">
              <ArrowLeft size={14} aria-hidden="true" /> Catalog
            </Link>
            <Link href={ROUTES.owner.productEdit(product.id)} className="ab-btn-primary">
              <Pencil size={14} aria-hidden="true" /> Edit Product
            </Link>
          </>
        }
      />

      {error ? (
        <p className="rounded-[var(--r-md)] border border-[var(--red)]/25 bg-[var(--red-soft)] px-4 py-3 text-sm text-[var(--red)]">
          {error}
        </p>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-4">
            <h2 className="text-sm font-semibold text-[var(--text-0)]">Product Overview</h2>
            <ProductStatusBadge status={product.status} />
          </div>
          <dl className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <dt className="text-xs font-medium text-[var(--text-3)]">Category</dt>
              <dd className="mt-1 text-sm text-[var(--text-0)]">{product.category ?? '—'}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-[var(--text-3)]">Delivery Channel</dt>
              <dd className="mt-1">
                <Badge variant="neutral">{productTypeLabel(product)}</Badge>
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-[var(--text-3)]">Wholesale Price</dt>
              <dd className="mt-1 font-mono text-sm font-semibold text-[var(--text-0)]">
                {formatUsdt(BigInt(product.wholesalePriceMinor))}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-[var(--text-3)]">Retail Price</dt>
              <dd className="mt-1 font-mono text-sm font-semibold text-[var(--accent)]">
                {formatUsdt(BigInt(product.retailPriceMinor))}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-[var(--text-3)]">Inventory</dt>
              <dd className="mt-1 text-sm text-[var(--text-0)]">
                {product.stockUnlimited ? 'Unlimited stock' : `${product.stockCount ?? 0} units`}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-[var(--text-3)]">Reseller Eligibility</dt>
              <dd className="mt-1 text-sm text-[var(--text-0)]">
                {product.resellerEligible ? 'Eligible for reseller stores' : 'Owner store only'}
              </dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-xs font-medium text-[var(--text-3)]">Description</dt>
              <dd className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-[var(--text-1)]">
                {product.description ?? 'No description provided.'}
              </dd>
            </div>
          </dl>
        </Card>

        <div className="space-y-4">
          <Card>
            <h2 className="text-sm font-semibold text-[var(--text-0)]">Lifecycle Status</h2>
            <p className="mt-1 text-xs text-[var(--text-2)]">Control product availability across bots.</p>
            <div className="mt-4 flex flex-wrap gap-2">
              {product.status !== 'archived' ? (
                product.status !== 'published' ? (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void changeStatus('published')}
                    className="ab-btn-primary w-full"
                  >
                    Publish Product
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void changeStatus('paused')}
                    className="ab-btn-secondary w-full"
                  >
                    Pause Product
                  </button>
                )
              ) : (
                <p className="text-xs text-[var(--text-2)]">Archived products cannot be republished.</p>
              )}
            </div>
          </Card>

          <Card className="border-[var(--red)]/25">
            <h2 className="text-sm font-semibold text-[var(--red)]">Danger Zone</h2>
            <p className="mt-1 text-xs text-[var(--text-2)]">Archiving permanently removes the product from active sales.</p>
            <button
              type="button"
              disabled={busy || product.status === 'archived'}
              onClick={() => void changeStatus('archived')}
              className="mt-4 inline-flex h-9 w-full cursor-pointer items-center justify-center rounded-[var(--r-md)] border border-[var(--red)]/25 bg-[var(--red-soft)] text-xs font-medium text-[var(--red)] hover:bg-[var(--red)]/15 disabled:opacity-50"
            >
              Archive Product
            </button>
          </Card>
        </div>
      </div>

      {product.supplierId || product.deliveryType === 'supplier_api' ? (
        <Card>
          <h2 className="text-sm font-semibold text-[var(--text-0)]">Supplier Fulfillment</h2>
          <p className="mt-1 text-sm text-[var(--text-2)]">
            Fulfilled automatically by <strong className="text-[var(--text-0)]">{product.supplierName ?? 'the connected supplier'}</strong>.
            No manual file upload required.
          </p>
          <p className="mt-2 font-mono text-xs text-[var(--text-3)]">Supplier SKU: {product.supplierSku ?? '—'}</p>
        </Card>
      ) : (
        <Card>
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-4">
            <div>
              <h2 className="text-sm font-semibold text-[var(--text-0)]">Digital Assets &amp; Files</h2>
              <p className="text-xs text-[var(--text-2)]">Stored privately; delivered via time-limited signed URLs</p>
            </div>
            <div>
              <input
                ref={fileInput}
                type="file"
                className="hidden"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) {
                    void uploadFile(file, false);
                    event.target.value = '';
                  }
                }}
              />
              <button
                type="button"
                disabled={busy}
                onClick={() => fileInput.current?.click()}
                className="ab-btn-secondary h-9 text-xs"
              >
                <Upload size={14} aria-hidden="true" /> Upload File
              </button>
            </div>
          </div>

          {product.assets.length === 0 ? (
            <p className="py-8 text-center text-sm text-[var(--text-2)]">No delivery files uploaded yet.</p>
          ) : (
            <ul className="divide-y divide-[var(--border)]">
              {product.assets.map((asset) => (
                <li key={asset.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <div className="flex items-center gap-3">
                    <span className="flex h-9 w-9 items-center justify-center rounded-[var(--r-md)] border border-[var(--border)] bg-[var(--bg-raised)] text-[var(--text-2)]">
                      <FileText size={16} aria-hidden="true" />
                    </span>
                    <div>
                      <p className="text-sm font-medium text-[var(--text-0)]">
                        {asset.isPreview ? 'Preview' : 'Delivery Asset'} · {asset.contentType}
                      </p>
                      <p className="text-xs text-[var(--text-2)]">{formatBytes(asset.fileSizeBytes)}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void generateLink(asset.id)}
                      className="ab-btn-secondary h-8 px-2.5 text-xs"
                    >
                      <Download size={13} aria-hidden="true" /> Signed Link
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void removeAsset(asset.id)}
                      className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[var(--r-md)] text-[var(--text-3)] hover:bg-[var(--red-soft)] hover:text-[var(--red)]"
                      aria-label="Delete asset"
                    >
                      <Trash2 size={14} aria-hidden="true" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}

          {downloadUrl ? (
            <div className="mt-4 rounded-[var(--r-md)] border border-[var(--border)] bg-[var(--bg-raised)] p-4">
              <p className="text-xs font-medium text-[var(--amber)]">
                Signed URL expires {downloadExpiry ? new Date(downloadExpiry).toLocaleString() : 'in 1 hour'}.
              </p>
              <p className="mt-2 break-all font-mono text-xs text-[var(--text-0)]">{downloadUrl}</p>
              <button
                type="button"
                onClick={() => {
                  void navigator.clipboard.writeText(downloadUrl);
                  toast.success('Signed URL copied');
                }}
                className="ab-btn-secondary mt-3 h-8 text-xs"
              >
                <Copy size={13} aria-hidden="true" /> Copy URL
              </button>
            </div>
          ) : null}
        </Card>
      )}
    </div>
  );
}
