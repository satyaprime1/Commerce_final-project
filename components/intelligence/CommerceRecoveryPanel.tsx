/**
 * @file components/intelligence/CommerceRecoveryPanel.tsx
 *
 * Looks up how a similar incident was resolved before using Hindsight memory.
 *
 * @module Components
 */

'use client';

import { useState } from 'react';
import { AlertTriangle, LifeBuoy, Search, Sparkles } from 'lucide-react';
import type { IntelligenceMemory } from '@/components/intelligence/types';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { DEMO_TENANT_ID } from '@/lib/intelligence-demo';
import { API_ROUTES } from '@/lib/navigation';
import { formatRelativeTime } from '@/lib/relative-time';

type CommerceRecoveryPanelProps = {
  readonly tenantId: string;
};

const INCIDENTS = ['Supplier Outage', 'Payment Failure', 'Delivery Failure', 'Other'] as const;

type RecoveryPayload = {
  readonly pastIncidents: IntelligenceMemory[];
  readonly suggestedRecovery: string | null;
  readonly evidence: IntelligenceMemory[];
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

export function CommerceRecoveryPanel({ tenantId }: CommerceRecoveryPanelProps): JSX.Element {
  const [description, setDescription] = useState('');
  const [incidentType, setIncidentType] = useState<(typeof INCIDENTS)[number]>('Supplier Outage');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<RecoveryPayload | null>(null);

  async function findRecovery(): Promise<void> {
    const text = description.trim();
    if (!text || loading) return;
    setLoading(true);
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (tenantId === DEMO_TENANT_ID) {
        headers['x-ab-memory-demo'] = '1';
      }
      const response = await fetch(API_ROUTES.intelligenceRecovery, {
        method: 'POST',
        headers,
        body: JSON.stringify({ incidentType, description: text }),
      });
      const json = (await response.json()) as {
        pastIncidents?: unknown;
        suggestedRecovery?: string | null;
        evidence?: unknown;
        degraded?: boolean;
      };
      setResult({
        pastIncidents: asMemories(json.pastIncidents),
        suggestedRecovery: typeof json.suggestedRecovery === 'string' ? json.suggestedRecovery : null,
        evidence: asMemories(json.evidence),
        degraded: json.degraded === true,
      });
      window.dispatchEvent(
        new CustomEvent('ab:memory-activity', {
          detail: { text: `Recovery searched for ${incidentType.toLowerCase()}`, tone: 'orange' },
        }),
      );
    } catch {
      setResult({ pastIncidents: [], suggestedRecovery: null, evidence: [], degraded: true });
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="space-y-5">
      <Card>
        <div className="flex items-center gap-2">
          <LifeBuoy size={16} className="text-[var(--accent)]" aria-hidden="true" />
          <h2 className="text-sm font-semibold text-[var(--text-0)]">Commerce Incident Recovery</h2>
        </div>
        <p className="mt-1 text-xs text-[var(--text-2)]">
          Query Hindsight store memory for how similar outages, payment claims, or delivery failures were resolved.
        </p>
        <label className="mt-4 block text-xs font-medium text-[var(--text-2)]" htmlFor="incident-description">
          Describe the current incident
        </label>
        <textarea
          id="incident-description"
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          className="ab-input mt-1.5 min-h-24"
          placeholder="e.g. Supplier API returned timeout during checkout for digital codes"
        />
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <select
            id="incident-type"
            value={incidentType}
            onChange={(event) => setIncidentType(event.target.value as (typeof INCIDENTS)[number])}
            className="ab-select h-9 text-xs"
            aria-label="Incident type"
          >
            {INCIDENTS.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
          <button
            type="button"
            className="ab-btn-primary h-9 text-xs"
            disabled={loading || description.trim().length === 0}
            onClick={() => void findRecovery()}
          >
            <Search size={13} aria-hidden="true" />
            {loading ? 'Searching Memory…' : 'Find Recovery Playbook'}
          </button>
        </div>
      </Card>

      {result?.degraded ? (
        <div className="flex items-center gap-2 rounded-[var(--r-md)] border border-[var(--amber)]/25 bg-[var(--amber-soft)] px-4 py-2.5 text-xs font-medium text-[var(--amber)]">
          <AlertTriangle size={14} aria-hidden="true" />
          Memory service offline — showing live data only.
        </div>
      ) : null}

      {result ? (
        <div className="grid gap-4 lg:grid-cols-2">
          <Card className="border-[var(--accent)]/25 bg-[var(--accent-surface)]/30 lg:col-span-2">
            <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
              <Sparkles size={13} aria-hidden="true" /> Suggested Recovery Playbook
            </p>
            <p className="mt-2.5 whitespace-pre-wrap text-sm leading-relaxed text-[var(--text-0)]">
              {result.suggestedRecovery ?? 'No prior recovery playbook was found for this incident.'}
            </p>
          </Card>

          <Card>
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[var(--text-0)]">Past Similar Incidents</h3>
              <Badge variant="warning">{result.pastIncidents.length}</Badge>
            </div>
            {result.pastIncidents.length === 0 ? (
              <p className="text-xs text-[var(--text-2)]">No similar incidents found in memory.</p>
            ) : (
              <ul className="space-y-2.5">
                {result.pastIncidents.map((item) => (
                  <li key={item.id} className="rounded-[var(--r-md)] border border-[var(--border)] bg-[var(--bg-page)] p-3 text-xs">
                    <p className="text-[var(--text-0)]">{item.text}</p>
                    <p className="mt-1 font-mono text-[10px] text-[var(--text-3)]">{formatRelativeTime(item.occurredAt)}</p>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card>
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[var(--text-0)]">Supporting Evidence</h3>
              <Badge variant="neutral">{result.evidence.length}</Badge>
            </div>
            {result.evidence.length === 0 ? (
              <p className="text-xs text-[var(--text-2)]">No evidence records returned.</p>
            ) : (
              <ul className="divide-y divide-[var(--border)]">
                {result.evidence.map((item) => (
                  <li key={item.id} className="py-2.5 text-xs">
                    <p className="text-[var(--text-0)]">{item.text}</p>
                    <p className="mt-1 font-mono text-[10px] text-[var(--text-3)]">
                      {item.type || 'memory'}
                      {item.context ? ` · ${item.context}` : ''} · {formatRelativeTime(item.occurredAt)}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      ) : null}
    </section>
  );
}
