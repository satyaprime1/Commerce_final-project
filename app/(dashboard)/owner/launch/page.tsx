/**
 * @file app/(dashboard)/owner/launch/page.tsx
 *
 * Owner launch-readiness checklist with live system checks.
 *
 * @module Dashboard
 */

'use client';

import { useCallback, useEffect, useState } from 'react';
import { Check, RefreshCw, X } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { ErrorState, TableSkeleton } from '@/components/ui/fetch-states';
import { PageHeader } from '@/components/ui/page-header';
import { API_ROUTES } from '@/lib/navigation';
import type { LaunchCheck } from '@/modules/launch';

const GROUPS: ReadonlyArray<LaunchCheck['group']> = ['environment', 'payment', 'bot', 'product', 'reseller'];

export default function OwnerLaunchPage(): JSX.Element {
  const [items, setItems] = useState<LaunchCheck[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(API_ROUTES.ownerLaunch);
      const json = (await response.json()) as {
        success: boolean;
        data?: { items: LaunchCheck[] };
        error?: { message: string };
      };
      if (!json.success || !json.data) {
        setError(json.error?.message ?? 'Unable to load checklist');
        return;
      }
      setItems(json.data.items);
    } catch {
      setError('Unable to load checklist');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const passingCount = items.filter((item) => item.passing).length;
  const isReady = items.length > 0 && passingCount === items.length;
  const percent = items.length === 0 ? 0 : Math.round((passingCount / items.length) * 100);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Launch Readiness"
        description="Live verification across environment, payments, bots, products, and reseller stores"
        actions={
          <div className="flex items-center gap-3">
            {items.length > 0 ? (
              <Badge variant={isReady ? 'success' : 'warning'} size="md" dot>
                {isReady ? 'Production Ready' : 'Action Required'}
              </Badge>
            ) : null}
            <button type="button" onClick={() => void load()} className="ab-btn-primary h-9 text-xs">
              <RefreshCw size={13} aria-hidden="true" /> Re-check
            </button>
          </div>
        }
      />

      {items.length > 0 ? (
        <Card>
          <div className="mb-2 flex items-center justify-between text-xs font-medium text-[var(--text-1)]">
            <span>System Readiness Score</span>
            <span className="font-mono">
              {passingCount}/{items.length} checks passing ({percent}%)
            </span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-[var(--bg-raised)]">
            <div
              className={`h-full rounded-full transition-all duration-300 ${isReady ? 'bg-[var(--success)]' : 'bg-[var(--accent)]'}`}
              style={{ width: `${percent}%` }}
            />
          </div>
        </Card>
      ) : null}

      {error ? <ErrorState message={error} onRetry={() => void load()} /> : null}
      {loading ? (
        <TableSkeleton rows={8} />
      ) : (
        <div className="space-y-4">
          {GROUPS.map((group) => {
            const groupItems = items.filter((item) => item.group === group);
            if (groupItems.length === 0) return null;
            return (
              <Card key={group} padding="p-0">
                <h2 className="border-b border-[var(--border)] bg-[var(--bg-raised)]/50 px-5 py-3 text-xs font-semibold uppercase tracking-wider text-[var(--text-2)]">
                  {group}
                </h2>
                <ul className="divide-y divide-[var(--border)]">
                  {groupItems.map((item) => (
                    <li key={item.id} className="flex items-start justify-between gap-4 px-5 py-3.5">
                      <div className="flex items-start gap-3">
                        <span
                          className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                            item.passing ? 'bg-[var(--success)]' : 'bg-[var(--red)]'
                          }`}
                        />
                        <div>
                          <p className="text-sm font-medium text-[var(--text-0)]">{item.label}</p>
                          <p className="mt-0.5 text-xs text-[var(--text-2)]">{item.detail}</p>
                        </div>
                      </div>
                      <span
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${
                          item.passing ? 'bg-[var(--green-soft)] text-[var(--green)]' : 'bg-[var(--red-soft)] text-[var(--red)]'
                        }`}
                      >
                        {item.passing ? <Check size={13} aria-hidden="true" /> : <X size={13} aria-hidden="true" />}
                      </span>
                    </li>
                  ))}
                </ul>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
