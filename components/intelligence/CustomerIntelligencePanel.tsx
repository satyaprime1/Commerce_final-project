/**
 * @file components/intelligence/CustomerIntelligencePanel.tsx
 *
 * Customer preferences, behavioural objections, memory-backed AI recommendation,
 * and learning-loop outcome tracking.
 *
 * @module Components
 */

'use client';

import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { AlertTriangle, Brain, Check, Eye, Sparkles, ThumbsDown, ThumbsUp, User } from 'lucide-react';
import { MemoryInspector } from '@/components/intelligence/MemoryInspector';
import { hasMemoryKind, type IntelligenceMemory } from '@/components/intelligence/types';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { SkeletonCard } from '@/components/ui/Skeleton';
import { DEMO_CUSTOMER_ID } from '@/lib/intelligence-demo';
import { API_ROUTES } from '@/lib/navigation';
import { formatRelativeTime } from '@/lib/relative-time';

type CustomerIntelligencePanelProps = {
  readonly customerId: string;
  readonly tenantId: string;
  readonly customerName?: string;
  readonly onMemoriesLoaded?: (memories: IntelligenceMemory[], recommendation: string | null) => void;
};

type CustomerPayload = {
  readonly memories: IntelligenceMemory[];
  readonly recommendation: string | null;
  readonly evidence: IntelligenceMemory[];
  readonly degraded: boolean;
};

const EMPTY: CustomerPayload = {
  memories: [],
  recommendation: null,
  evidence: [],
  degraded: false,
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

function MemoryCard({
  memory,
  warning = false,
}: {
  readonly memory: IntelligenceMemory;
  readonly warning?: boolean;
}): JSX.Element {
  return (
    <div
      className={`rounded-[var(--r-md)] border p-3.5 ${
        warning
          ? 'border-[var(--amber)]/30 bg-[var(--amber-soft)]'
          : 'border-[var(--border)] bg-[var(--bg-page)]'
      }`}
    >
      <p className="text-sm leading-relaxed text-[var(--text-0)]">{memory.text}</p>
      <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px]">
        {warning ? (
          <Badge variant="warning">Objection</Badge>
        ) : (
          <Badge variant="accent">Preference</Badge>
        )}
        <span className="font-mono text-[var(--text-3)]">{formatRelativeTime(memory.occurredAt)}</span>
      </div>
    </div>
  );
}

export function CustomerIntelligencePanel({
  customerId,
  tenantId,
  customerName,
  onMemoriesLoaded,
}: CustomerIntelligencePanelProps): JSX.Element {
  const [withMemory, setWithMemory] = useState(true);
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<CustomerPayload>(EMPTY);
  const [inspectorOpen, setInspectorOpen] = useState(false);
  const [outcomeNote, setOutcomeNote] = useState<string | null>(null);

  const load = useCallback(async (): Promise<void> => {
    setLoading(true);
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (customerId === DEMO_CUSTOMER_ID) {
        headers['x-ab-memory-demo'] = '1';
      }
      const response = await fetch(
        `${API_ROUTES.intelligenceCustomer}?customerId=${encodeURIComponent(customerId)}`,
        {
          method: 'POST',
          headers,
          body: JSON.stringify({ query: 'preferences objections purchase history' }),
        },
      );
      const json = (await response.json()) as Partial<CustomerPayload>;
      const memories = asMemories(json.memories);
      const recommendation = typeof json.recommendation === 'string' ? json.recommendation : null;
      setData({
        memories,
        recommendation,
        evidence: asMemories(json.evidence),
        degraded: json.degraded === true,
      });
      onMemoriesLoaded?.(memories, recommendation);
    } catch {
      setData({ ...EMPTY, degraded: true });
      onMemoriesLoaded?.([], null);
    } finally {
      setLoading(false);
    }
  }, [customerId, onMemoriesLoaded]);

  useEffect(() => {
    void load();
  }, [load]);

  async function recordOutcome(outcome: 'converted' | 'rejected'): Promise<void> {
    setOutcomeNote(null);
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (customerId === DEMO_CUSTOMER_ID) {
      headers['x-ab-memory-demo'] = '1';
    }
    const response = await fetch(API_ROUTES.intelligenceOutcome, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        customerId,
        outcome,
        context: data.recommendation ?? 'customer intelligence recommendation',
      }),
    });
    if (response.ok) {
      setOutcomeNote(outcome === 'converted' ? 'Marked converted' : 'Marked rejected');
      toast.success('Hindsight learning loop updated');
    }
  }

  const preferences = data.memories.filter((memory) => hasMemoryKind(memory, 'customer_preference'));
  const objections = data.memories.filter((memory) => hasMemoryKind(memory, 'objection'));
  const otherMemories = data.memories.filter(
    (memory) => !hasMemoryKind(memory, 'customer_preference') && !hasMemoryKind(memory, 'objection'),
  );
  const title = customerName ? `${customerName}` : 'Customer Profile';

  return (
    <section className="space-y-4" data-tenant={tenantId}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--accent-surface)] text-[var(--accent)]">
            <User size={15} aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-base font-semibold text-[var(--text-0)]">{title}</h2>
            <p className="text-xs text-[var(--text-2)]">
              {data.memories.length} recalled memories · {preferences.length} preferences · {objections.length} objections
            </p>
          </div>
        </div>

        <div className="inline-flex rounded-[var(--r-md)] border border-[var(--border)] bg-[var(--bg-raised)] p-0.5" role="group" aria-label="Memory comparison">
          <button
            type="button"
            onClick={() => setWithMemory(false)}
            className={`cursor-pointer rounded-[6px] px-3 py-1.5 text-xs font-medium transition-all ${
              !withMemory
                ? 'bg-[var(--bg-card)] text-[var(--text-0)] shadow-sm'
                : 'text-[var(--text-2)] hover:text-[var(--text-0)]'
            }`}
          >
            Without Memory
          </button>
          <button
            type="button"
            onClick={() => setWithMemory(true)}
            className={`cursor-pointer rounded-[6px] px-3 py-1.5 text-xs font-medium transition-all ${
              withMemory
                ? 'bg-[var(--accent)] text-white shadow-sm'
                : 'text-[var(--text-2)] hover:text-[var(--text-0)]'
            }`}
          >
            With Hindsight Memory
          </button>
        </div>
      </div>

      {withMemory && data.degraded ? (
        <div className="flex items-center gap-2 rounded-[var(--r-md)] border border-[var(--amber)]/25 bg-[var(--amber-soft)] px-4 py-2.5 text-xs font-medium text-[var(--amber)]">
          <AlertTriangle size={14} aria-hidden="true" />
          Memory service offline — showing live data only.
        </div>
      ) : null}

      {!withMemory ? (
        <Card>
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-3)]">Generic Reply (No Memory)</p>
          <p className="mt-2 text-sm text-[var(--text-1)]">&ldquo;Hello! How can I help you today?&rdquo;</p>
          <p className="mt-3 text-xs text-[var(--text-2)]">
            Without Hindsight memory, Hexa AI has no visibility into past purchases, payment preferences, or prior objections.
          </p>
        </Card>
      ) : loading ? (
        <div className="grid gap-4 lg:grid-cols-2">
          <SkeletonCard className="h-40" />
          <SkeletonCard className="h-40" />
        </div>
      ) : (
        <div className="space-y-4">
          <Card className="border-[var(--accent)]/25 bg-[var(--accent-surface)]/30">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
                <Sparkles size={13} aria-hidden="true" /> AI Recommendation
              </p>
              <span className="font-mono text-[10px] text-[var(--text-3)]">Hindsight Learning Loop</span>
            </div>
            <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-[var(--text-0)]">
              {data.recommendation ?? 'No recommendation generated yet for this customer.'}
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-2.5 border-t border-[var(--border)] pt-3.5">
              <button
                type="button"
                className="ab-btn-secondary h-8 px-3 text-xs"
                onClick={() => setInspectorOpen(true)}
              >
                <Eye size={13} aria-hidden="true" /> Inspect Evidence ({data.evidence.length})
              </button>
              <button
                type="button"
                className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-[var(--r-md)] border border-[var(--green)]/25 bg-[var(--green-soft)] px-3 text-xs font-medium text-[var(--green)] hover:opacity-90"
                onClick={() => void recordOutcome('converted')}
              >
                <ThumbsUp size={12} aria-hidden="true" /> Converted
              </button>
              <button
                type="button"
                className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-[var(--r-md)] border border-[var(--red)]/25 bg-[var(--red-soft)] px-3 text-xs font-medium text-[var(--red)] hover:opacity-90"
                onClick={() => void recordOutcome('rejected')}
              >
                <ThumbsDown size={12} aria-hidden="true" /> Rejected
              </button>
              {outcomeNote ? (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-[var(--green)]">
                  <Check size={12} aria-hidden="true" /> {outcomeNote}
                </span>
              ) : null}
            </div>
          </Card>

          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-sm font-semibold text-[var(--text-0)]">Customer Preferences</h3>
                <Badge variant="accent">{preferences.length}</Badge>
              </div>
              {preferences.length === 0 ? (
                <p className="text-xs text-[var(--text-2)]">No preferences recorded yet.</p>
              ) : (
                <div className="space-y-2.5">
                  {preferences.map((memory) => (
                    <MemoryCard key={memory.id} memory={memory} />
                  ))}
                </div>
              )}
            </Card>

            <Card>
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-sm font-semibold text-[var(--text-0)]">Known Objections</h3>
                <Badge variant={objections.length > 0 ? 'warning' : 'neutral'}>{objections.length}</Badge>
              </div>
              {objections.length === 0 ? (
                <p className="text-xs text-[var(--text-2)]">No objections recorded yet.</p>
              ) : (
                <div className="space-y-2.5">
                  {objections.map((memory) => (
                    <MemoryCard key={memory.id} memory={memory} warning />
                  ))}
                </div>
              )}
            </Card>
          </div>

          {otherMemories.length > 0 ? (
            <Card>
              <div className="mb-3 flex items-center justify-between">
                <h3 className="flex items-center gap-1.5 text-sm font-semibold text-[var(--text-0)]">
                  <Brain size={14} className="text-[var(--accent)]" aria-hidden="true" /> Behavioural &amp; Purchase Context
                </h3>
                <Badge variant="neutral">{otherMemories.length}</Badge>
              </div>
              <ul className="divide-y divide-[var(--border)]">
                {otherMemories.map((memory) => (
                  <li key={memory.id} className="py-2.5 text-xs">
                    <p className="text-[var(--text-0)]">{memory.text}</p>
                    <p className="mt-1 font-mono text-[11px] text-[var(--text-3)]">
                      {memory.type || 'experience'} · {formatRelativeTime(memory.occurredAt)}
                    </p>
                  </li>
                ))}
              </ul>
            </Card>
          ) : null}
        </div>
      )}

      {inspectorOpen ? (
        <MemoryInspector
          evidence={data.evidence}
          recommendation={data.recommendation ?? 'No recommendation yet.'}
          bankScope={`Customer Bank · ${title}`}
          onClose={() => setInspectorOpen(false)}
        />
      ) : null}
    </section>
  );
}
