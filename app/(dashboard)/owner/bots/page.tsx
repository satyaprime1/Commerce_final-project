/**
 * @file app/(dashboard)/owner/bots/page.tsx
 *
 * Owner overview of the store bot and all connected reseller bots.
 *
 * @module Dashboard
 */

'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { Bot, RefreshCw, Settings } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { DataTable, type DataTableColumn } from '@/components/ui/data-table';
import { PageHeader } from '@/components/ui/page-header';
import { SkeletonTable } from '@/components/ui/Skeleton';
import { API_ROUTES, ROUTES } from '@/lib/navigation';

type BotRow = {
  readonly id: string;
  readonly reseller: string;
  readonly tenantName: string;
  readonly username: string;
  readonly status: 'connected' | 'disconnected' | 'error';
  readonly lastHealthAt: string | null;
  readonly customerCount: number;
  readonly connectedSince: string;
};

export default function OwnerBotsPage(): JSX.Element {
  const [rows, setRows] = useState<BotRow[]>([]);
  const [ownerConfigured, setOwnerConfigured] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(API_ROUTES.adminBots);
      const json = (await response.json()) as {
        success: boolean;
        data?: { ownerBotConfigured: boolean; bots: BotRow[] };
        error?: { message: string };
      };
      if (!json.success || !json.data) {
        setError(json.error?.message ?? 'Unable to load bots');
        setRows([]);
        return;
      }
      setOwnerConfigured(json.data.ownerBotConfigured);
      setRows(json.data.bots);
    } catch {
      setError('Unable to load bots');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const columns: ReadonlyArray<DataTableColumn<BotRow>> = [
    { key: 'reseller', header: 'Reseller', render: (row) => <span className="font-medium">{row.reseller}</span> },
    { key: 'tenant', header: 'Store', render: (row) => <span className="text-[var(--text-2)]">{row.tenantName}</span> },
    { key: 'username', header: 'Bot Username', render: (row) => <span className="font-mono text-xs">@{row.username}</span> },
    {
      key: 'status',
      header: 'Status',
      render: (row) => (
        <Badge variant={row.status === 'connected' ? 'success' : row.status === 'error' ? 'danger' : 'neutral'} dot>
          {row.status}
        </Badge>
      ),
    },
    {
      key: 'health',
      header: 'Last Health Check',
      render: (row) => (
        <span className="text-xs text-[var(--text-2)]">
          {row.lastHealthAt ? new Date(row.lastHealthAt).toLocaleString() : '—'}
        </span>
      ),
    },
    {
      key: 'customers',
      header: 'Customers',
      render: (row) => <span className="font-mono text-xs">{row.customerCount}</span>,
    },
    {
      key: 'since',
      header: 'Connected',
      render: (row) => <span className="text-xs text-[var(--text-2)]">{new Date(row.connectedSince).toLocaleDateString()}</span>,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Telegram Bots"
        description="Monitor the owner store bot and connected reseller store bots"
        actions={
          <button type="button" onClick={() => void load()} className="ab-btn-secondary">
            <RefreshCw size={14} aria-hidden="true" /> Refresh
          </button>
        }
      />

      <Card>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-[var(--r-md)] bg-[var(--accent-surface)] text-[var(--accent)]">
              <Bot size={18} aria-hidden="true" />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-semibold text-[var(--text-0)]">Owner Store Bot</h2>
                {!loading ? (
                  <Badge variant={ownerConfigured ? 'success' : 'neutral'} dot>
                    {ownerConfigured ? 'Connected' : 'Not connected'}
                  </Badge>
                ) : null}
              </div>
              <p className="mt-1 text-xs text-[var(--text-2)]">
                {ownerConfigured
                  ? 'Active using the encrypted token stored in platform settings.'
                  : 'Connect your owner store bot from Settings to accept direct Telegram orders.'}
              </p>
            </div>
          </div>
          <Link href={ROUTES.owner.settings} className="ab-btn-secondary h-9 text-xs">
            <Settings size={13} aria-hidden="true" /> Configure in Settings
          </Link>
        </div>
      </Card>

      {error ? (
        <p className="rounded-[var(--r-md)] border border-[var(--red)]/25 bg-[var(--red-soft)] px-4 py-3 text-sm text-[var(--red)]">
          {error}
        </p>
      ) : null}

      {loading ? (
        <SkeletonTable rows={5} />
      ) : (
        <DataTable columns={columns} rows={rows} rowKey={(row) => row.id} emptyMessage="No reseller bots connected yet." />
      )}
    </div>
  );
}
