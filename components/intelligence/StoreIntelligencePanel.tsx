/**
 * @file components/intelligence/StoreIntelligencePanel.tsx
 *
 * Store-level intelligence, active seller instructions, and memory evidence.
 *
 * @module Components
 */

'use client';

import { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, Brain, FileText, RefreshCw } from 'lucide-react';
import type { IntelligenceMemory } from '@/components/intelligence/types';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { SkeletonCard } from '@/components/ui/Skeleton';
import { DEMO_TENANT_ID } from '@/lib/intelligence-demo';
import { API_ROUTES } from '@/lib/navigation';
import { formatRelativeTime } from '@/lib/relative-time';

type StoreIntelligencePanelProps = {
  readonly tenantId: string;
};

type StorePayload = {
  readonly intelligence: string | null;
  readonly evidence: IntelligenceMemory[];
  readonly sellerInstructions: IntelligenceMemory[];
  readonly degraded: boolean;
};

function asMemories(value: unknown): IntelligenceMemory[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    if (item === null || typeof item !== 'object') return [];
    const record = item as Record<string, unknown>;
    if (typeof record.id !== 'string' || typeof record.text !== 'string') return [];
    const tags = Array.isArray(record.tags)
      ? record.tags.filter((tag): tag is string => typeof tag === 'string')
      : [];
    return [
      {
        id: record.id,
        text: record.text,
        type: typeof record.type === 'string' ? record.type : '',
        context: typeof record.context === 'string' ? record.context : '',
        occurredAt: typeof record.occurredAt === 'string' ? record.occurredAt : null,
        tags,
      },
    ];
  });
}

export function StoreIntelligencePanel({ tenantId }: StoreIntelligencePanelProps): JSX.Element {
  const [loading, setLoading] = useState(true);
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);
  const [data, setData] = useState<StorePayload>({
    intelligence: null,
    evidence: [],
    sellerInstructions: [],
    degraded: false,
  });

  const load = useCallback(async (): Promise<void> => {
    setLoading(true);
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (tenantId === DEMO_TENANT_ID) {
        headers['x-ab-memory-demo'] = '1';
      }
      const response = await fetch(API_ROUTES.intelligenceStore, {
        method: 'POST',
        headers,
        body: JSON.stringify({}),
      });
      const json = (await response.json()) as {
        intelligence?: string | null;
        evidence?: unknown;
        sellerInstructions?: unknown;
        degraded?: boolean;
      };
      setData({
        intelligence: typeof json.intelligence === 'string' ? json.intelligence : null,
        evidence: asMemories(json.evidence),
        sellerInstructions: asMemories(json.sellerInstructions),
        degraded: json.degraded === true,
      });
      setUpdatedAt(new Date().toISOString());
    } catch {
      setData({ intelligence: null, evidence: [], sellerInstructions: [], degraded: true });
    } finally {
      setLoading(false);
    }
  }, [tenantId]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-[var(--text-0)]">Store-Level Intelligence</h2>
          <p className="text-xs text-[var(--text-2)]">
            Promoted store patterns &amp; active instructions · Updated {updatedAt ? formatRelativeTime(updatedAt) : 'just now'}
          </p>
        </div>
        <button type="button" onClick={() => void load()} className="ab-btn-secondary h-8 px-3 text-xs">
          <RefreshCw size={13} aria-hidden="true" /> Refresh
        </button>
      </div>

      {data.degraded ? (
        <div className="flex items-center gap-2 rounded-[var(--r-md)] border border-[var(--amber)]/25 bg-[var(--amber-soft)] px-4 py-2.5 text-xs font-medium text-[var(--amber)]">
          <AlertTriangle size={14} aria-hidden="true" />
          Memory service offline — showing live data only.
        </div>
      ) : null}

      {loading ? (
        <SkeletonCard className="h-40" />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <div className="mb-3 flex items-center gap-2">
              <Brain size={15} className="text-[var(--accent)]" aria-hidden="true" />
              <h3 className="text-sm font-semibold text-[var(--text-0)]">What Your Store Has Learned</h3>
            </div>
            <p className="whitespace-pre-wrap text-sm leading-relaxed text-[var(--text-1)]">
              {data.intelligence ?? 'No store-level memory accumulated yet.'}
            </p>
          </Card>

          <Card>
            <div className="mb-3 flex items-center justify-between">
              <h3 className="flex items-center gap-2 text-sm font-semibold text-[var(--text-0)]">
                <FileText size={15} className="text-[var(--accent)]" aria-hidden="true" /> Active Seller Instructions
              </h3>
              <Badge variant="neutral">{data.sellerInstructions.length}</Badge>
            </div>
            {data.sellerInstructions.length === 0 ? (
              <p className="text-xs text-[var(--text-2)]">No active seller instructions recorded.</p>
            ) : (
              <ul className="space-y-2">
                {data.sellerInstructions.map((item) => (
                  <li key={item.id} className="rounded-[var(--r-md)] border border-[var(--border)] bg-[var(--bg-page)] p-3 text-xs">
                    <p className="text-[var(--text-0)]">{item.text}</p>
                    <p className="mt-1 font-mono text-[10px] text-[var(--text-3)]">{formatRelativeTime(item.occurredAt)}</p>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card className="lg:col-span-2">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[var(--text-0)]">Store Memory Evidence</h3>
              <Badge variant="accent">{data.evidence.length} records</Badge>
            </div>
            {data.evidence.length === 0 ? (
              <p className="text-xs text-[var(--text-2)]">No evidence records returned yet.</p>
            ) : (
              <ul className="divide-y divide-[var(--border)]">
                {data.evidence.map((item) => (
                  <li key={item.id} className="py-3 text-xs">
                    <p className="text-sm text-[var(--text-0)]">{item.text}</p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px] text-[var(--text-2)]">
                      <Badge variant="neutral">{item.type || 'memory'}</Badge>
                      {item.context ? <span>{item.context}</span> : null}
                      <span className="ml-auto font-mono text-[var(--text-3)]">{formatRelativeTime(item.occurredAt)}</span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      )}
    </section>
  );
}
