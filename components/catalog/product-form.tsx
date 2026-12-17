/**
 * @file components/catalog/product-form.tsx
 *
 * Shared create/edit product form. Price inputs are USDT decimals; conversion
 * to minor units happens on submit.
 *
 * @module Components
 */

'use client';

import { type FormEvent, useMemo, useState } from 'react';
import { formatUsdt, usdtToMinor } from '@/lib/money';
import { getMarginMinor, getMarginPercent } from '@/modules/pricing';
import type { DeliveryType } from '@/modules/catalog/types';

export type ProductFormValues = {
  readonly sku: string;
  readonly title: string;
  readonly description: string;
  readonly category: string;
  readonly deliveryType: DeliveryType;
  readonly wholesaleUsdt: string;
  readonly retailUsdt: string;
  readonly stockUnlimited: boolean;
  readonly stockCount: string;
  readonly resellerEligible: boolean;
  readonly maxPurchaseQty: string;
  readonly estimatedDeliveryMinutes: string;
  readonly supplierSku: string;
  readonly supplierMetadata: string;
};

type ProductFormProps = {
  readonly mode: 'create' | 'edit';
  readonly initial?: ProductFormValues;
  readonly error?: string | null;
  readonly submitting?: boolean;
  readonly supplierLocked?: { readonly name: string; readonly sku: string } | null;
  readonly onSubmit: (values: ProductFormValues) => Promise<void>;
};

const DELIVERY_OPTIONS: ReadonlyArray<{ value: DeliveryType; label: string }> = [
  { value: 'file_reusable', label: 'Reusable file' },
  { value: 'inventory_unit', label: 'Inventory unit' },
  { value: 'manual', label: 'Manual delivery' },
  { value: 'supplier_api', label: 'Supplier API' },
];

const EMPTY: ProductFormValues = {
  sku: '',
  title: '',
  description: '',
  category: '',
  deliveryType: 'file_reusable',
  wholesaleUsdt: '',
  retailUsdt: '',
  stockUnlimited: true,
  stockCount: '',
  resellerEligible: true,
  maxPurchaseQty: '1',
  estimatedDeliveryMinutes: '',
  supplierSku: '',
  supplierMetadata: '',
};

/**
 * Owner product create/edit form with live reseller margin calculator.
 */
export function ProductForm({
  mode,
  initial,
  error,
  submitting,
  supplierLocked,
  onSubmit,
}: ProductFormProps): JSX.Element {
  const [values, setValues] = useState<ProductFormValues>(initial ?? EMPTY);

  const marginCopy = useMemo(() => {
    try {
      const wholesale = usdtToMinor(values.wholesaleUsdt || '0');
      const retail = usdtToMinor(values.retailUsdt || '0');
      if (wholesale <= 0n || retail <= 0n || retail < wholesale) {
        return null;
      }
      const minor = getMarginMinor(wholesale, retail);
      const percent = getMarginPercent(wholesale, retail);
      return `Resellers earn ${formatUsdt(minor)} (${percent.toFixed(2)}%) margin`;
    } catch {
      return null;
    }
  }, [values.wholesaleUsdt, values.retailUsdt]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    await onSubmit(values);
  }

  return (
    <form onSubmit={(event) => void handleSubmit(event)} className="max-w-3xl space-y-6">
      <section className="rounded-[var(--r-lg)] border border-[var(--border)] bg-[var(--bg-card)] p-5 shadow-[var(--shadow-card)]">
        <h2 className="text-sm font-semibold text-[var(--text-0)]">Product Details</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className="flex flex-col gap-1.5 text-xs font-medium text-[var(--text-2)]">
            SKU
            <input
              required
              readOnly={mode === 'edit'}
              value={values.sku}
              onChange={(event) => setValues({ ...values, sku: event.target.value.toUpperCase() })}
              className={`ab-input font-mono ${mode === 'edit' ? 'bg-[var(--bg-raised)] opacity-75' : ''}`}
              placeholder="PROD-001"
            />
          </label>
          <label className="flex flex-col gap-1.5 text-xs font-medium text-[var(--text-2)]">
            Category
            <input
              maxLength={50}
              value={values.category}
              onChange={(event) => setValues({ ...values, category: event.target.value })}
              className="ab-input"
              placeholder="e.g. Subscriptions, Licenses"
            />
          </label>
          <label className="flex flex-col gap-1.5 text-xs font-medium text-[var(--text-2)] sm:col-span-2">
            Title
            <input
              required
              minLength={2}
              maxLength={100}
              value={values.title}
              onChange={(event) => setValues({ ...values, title: event.target.value })}
              className="ab-input"
              placeholder="Product display name"
            />
          </label>
          <label className="flex flex-col gap-1.5 text-xs font-medium text-[var(--text-2)] sm:col-span-2">
            Description
            <textarea
              maxLength={2000}
              rows={4}
              value={values.description}
              onChange={(event) => setValues({ ...values, description: event.target.value })}
              className="ab-input"
              placeholder="Describe what the buyer receives and any usage instructions…"
            />
          </label>
        </div>
      </section>

      <section className="rounded-[var(--r-lg)] border border-[var(--border)] bg-[var(--bg-card)] p-5 shadow-[var(--shadow-card)]">
        <h2 className="text-sm font-semibold text-[var(--text-0)]">Pricing &amp; Margin</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className="flex flex-col gap-1.5 text-xs font-medium text-[var(--text-2)]">
            Wholesale price (USDT)
            <input
              required
              inputMode="decimal"
              value={values.wholesaleUsdt}
              onChange={(event) => setValues({ ...values, wholesaleUsdt: event.target.value })}
              className="ab-input font-mono"
              placeholder="10.00"
            />
            <span className="text-[11px] font-normal text-[var(--text-3)]">Cost paid by resellers</span>
          </label>
          <label className="flex flex-col gap-1.5 text-xs font-medium text-[var(--text-2)]">
            Suggested retail price (USDT)
            <input
              required
              inputMode="decimal"
              value={values.retailUsdt}
              onChange={(event) => setValues({ ...values, retailUsdt: event.target.value })}
              className="ab-input font-mono"
              placeholder="15.00"
            />
            <span className="text-[11px] font-normal text-[var(--text-3)]">Default bot listing price</span>
          </label>
        </div>
        {marginCopy ? (
          <p className="mt-3 inline-flex rounded-full bg-[var(--green-soft)] px-3 py-1 text-xs font-medium text-[var(--green)]">
            {marginCopy}
          </p>
        ) : null}
        <label className="mt-4 flex cursor-pointer items-center gap-2.5 text-sm text-[var(--text-1)]">
          <input
            type="checkbox"
            checked={values.resellerEligible}
            onChange={(event) => setValues({ ...values, resellerEligible: event.target.checked })}
            className="h-4 w-4 rounded accent-[var(--accent)]"
          />
          Reseller eligible (allow reseller stores to list this product)
        </label>
      </section>

      <section className="rounded-[var(--r-lg)] border border-[var(--border)] bg-[var(--bg-card)] p-5 shadow-[var(--shadow-card)]">
        <h2 className="text-sm font-semibold text-[var(--text-0)]">Delivery &amp; Inventory</h2>
        <div className="mt-4 space-y-4">
          {supplierLocked ? (
            <div className="rounded-[var(--r-md)] border border-[var(--border)] bg-[var(--bg-raised)] p-4">
              <p className="text-sm font-medium text-[var(--text-0)]">Supplier product</p>
              <p className="mt-1 text-xs text-[var(--text-2)]">
                Fulfilled automatically by <strong>{supplierLocked.name}</strong>.
              </p>
              <p className="mt-1 font-mono text-xs text-[var(--text-3)]">Supplier SKU: {supplierLocked.sku}</p>
            </div>
          ) : (
            <label className="flex flex-col gap-1.5 text-xs font-medium text-[var(--text-2)]">
              Delivery type
              <select
                value={values.deliveryType}
                onChange={(event) =>
                  setValues({ ...values, deliveryType: event.target.value as DeliveryType })
                }
                className="ab-select"
              >
                {DELIVERY_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
          )}

          {!supplierLocked && values.deliveryType === 'supplier_api' ? (
            <div className="grid gap-4 rounded-[var(--r-md)] border border-[var(--border)] bg-[var(--bg-raised)] p-4">
              <label className="flex flex-col gap-1.5 text-xs font-medium text-[var(--text-2)]">
                Supplier SKU
                <input
                  required
                  maxLength={120}
                  value={values.supplierSku}
                  onChange={(event) => setValues({ ...values, supplierSku: event.target.value })}
                  className="ab-input font-mono"
                />
              </label>
              <label className="flex flex-col gap-1.5 text-xs font-medium text-[var(--text-2)]">
                Supplier metadata (optional JSON)
                <textarea
                  rows={3}
                  value={values.supplierMetadata}
                  onChange={(event) => setValues({ ...values, supplierMetadata: event.target.value })}
                  className="ab-input font-mono text-xs"
                  placeholder='{"category":"digital"}'
                />
              </label>
            </div>
          ) : null}

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="flex flex-col justify-center">
              <label className="flex cursor-pointer items-center gap-2 text-sm text-[var(--text-1)]">
                <input
                  type="checkbox"
                  checked={values.stockUnlimited}
                  onChange={(event) => setValues({ ...values, stockUnlimited: event.target.checked })}
                  className="h-4 w-4 rounded accent-[var(--accent)]"
                />
                Unlimited stock
              </label>
            </div>
            {!values.stockUnlimited ? (
              <label className="flex flex-col gap-1.5 text-xs font-medium text-[var(--text-2)]">
                Stock count
                <input
                  required
                  type="number"
                  min={1}
                  value={values.stockCount}
                  onChange={(event) => setValues({ ...values, stockCount: event.target.value })}
                  className="ab-input"
                />
              </label>
            ) : null}
            <label className="flex flex-col gap-1.5 text-xs font-medium text-[var(--text-2)]">
              Max purchase qty
              <input
                type="number"
                min={1}
                max={100}
                value={values.maxPurchaseQty}
                onChange={(event) => setValues({ ...values, maxPurchaseQty: event.target.value })}
                className="ab-input"
              />
            </label>
            <label className="flex flex-col gap-1.5 text-xs font-medium text-[var(--text-2)]">
              Est. delivery (mins)
              <input
                type="number"
                min={1}
                value={values.estimatedDeliveryMinutes}
                onChange={(event) => setValues({ ...values, estimatedDeliveryMinutes: event.target.value })}
                className="ab-input"
                placeholder="Instant"
              />
            </label>
          </div>
        </div>
      </section>

      {error ? (
        <p className="rounded-[var(--r-md)] border border-[var(--red)]/25 bg-[var(--red-soft)] px-4 py-3 text-sm text-[var(--red)]">
          {error}
        </p>
      ) : null}

      <div className="flex items-center justify-end gap-3">
        <button type="submit" disabled={submitting} className="ab-btn-primary">
          {submitting ? 'Saving…' : mode === 'create' ? 'Create Product' : 'Save Changes'}
        </button>
      </div>
    </form>
  );
}
