/**
 * @file app/(dashboard)/owner/fulfillment/page.tsx
 *
 * Owner fulfillment overview with manual pending queue.
 *
 * @module Dashboard
 */

import Link from 'next/link';
import { AlertCircle, CheckCircle2, Clock, Layers, Loader2 } from 'lucide-react';
import { MarkFulfilledButton } from '@/components/orders/mark-fulfilled-button';
import { TrackBadge } from '@/components/orders/track-badge';
import { DataTable, type DataTableColumn } from '@/components/ui/data-table';
import { PageHeader } from '@/components/ui/page-header';
import { StatCard } from '@/components/ui/stat-card';
import { asDbClient } from '@/lib/auth/session';
import { formatUsdt } from '@/lib/money';
import { ROUTES } from '@/lib/navigation';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { getProduct } from '@/modules/catalog';
import { isManualFulfillmentOverdue } from '@/modules/fulfillment';
import { listOrders, type Order } from '@/modules/orders';

type ManualRow = {
  readonly order: Order;
  readonly productTitle: string;
};

function startOfToday(): Date {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

export default async function OwnerFulfillmentPage(): Promise<JSX.Element> {
  const db = asDbClient(createAdminSupabaseClient());
  const orders = await listOrders(db, { limit: 200 });
  const today = startOfToday();
  const queued = orders.filter((order) => order.fulfillmentStatus === 'queued').length;
  const manualPending = orders.filter((order) => order.fulfillmentStatus === 'manual_pending');
  const inProgress = orders.filter((order) => order.fulfillmentStatus === 'supplier_pending').length;
  const completedToday = orders.filter(
    (order) => order.fulfillmentStatus === 'ready' && order.updatedAt >= today,
  ).length;
  const failedToday = orders.filter(
    (order) => order.fulfillmentStatus === 'failed' && order.updatedAt >= today,
  ).length;

  const sortedManual = [...manualPending].sort((left, right) => left.createdAt.getTime() - right.createdAt.getTime());
  const rows: ManualRow[] = await Promise.all(
    sortedManual.map(async (order) => ({
      order,
      productTitle: (await getProduct(db, order.productId)).title,
    })),
  );

  const columns: ReadonlyArray<DataTableColumn<ManualRow>> = [
    {
      key: 'ref',
      header: 'Order',
      render: (row) => (
        <Link href={ROUTES.owner.orderDetail(row.order.id)} className="font-mono text-xs font-medium text-[var(--accent)] hover:underline">
          {row.order.id.slice(0, 8).toUpperCase()}
        </Link>
      ),
    },
    { key: 'product', header: 'Product', render: (row) => <span className="font-medium">{row.productTitle}</span> },
    { key: 'amount', header: 'Amount', render: (row) => <span className="font-mono text-xs">{formatUsdt(row.order.quotedRetailPriceMinor)}</span> },
    {
      key: 'status',
      header: 'Status',
      render: (row) => <TrackBadge status={row.order.fulfillmentStatus} />,
    },
    {
      key: 'age',
      header: 'Placed',
      render: (row) => (
        <span className="text-xs text-[var(--text-2)]">
          {row.order.createdAt.toLocaleString()}
          {isManualFulfillmentOverdue(row.order.createdAt) ? (
            <span className="ml-2 rounded bg-[var(--amber-soft)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--amber)]">
              Reminder due
            </span>
          ) : null}
        </span>
      ),
    },
    {
      key: 'action',
      header: 'Action',
      align: 'right',
      render: (row) => <MarkFulfilledButton orderId={row.order.id} />,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader title="Fulfillment" description="Monitor automated queues and process manual deliveries" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard label="Queued" value={String(queued)} icon={<Layers size={16} />} />
        <StatCard label="Manual Pending" value={String(manualPending.length)} icon={<Clock size={16} />} />
        <StatCard label="Supplier In Progress" value={String(inProgress)} icon={<Loader2 size={16} />} />
        <StatCard label="Completed Today" value={String(completedToday)} icon={<CheckCircle2 size={16} />} />
        <StatCard label="Failed Today" value={String(failedToday)} icon={<AlertCircle size={16} />} />
      </div>
      <div>
        <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-[var(--text-2)]">
          Manual Pending Queue (Oldest First)
        </h2>
        <DataTable columns={columns} rows={rows} emptyMessage="No manual orders waiting for fulfillment." rowKey={(row) => row.order.id} />
      </div>
    </div>
  );
}
