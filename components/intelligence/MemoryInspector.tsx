/**
 * @file components/intelligence/MemoryInspector.tsx
 *
 * Visually distinctive Hindsight Memory Inspector modal showing stored memories,
 * bank scope, tags, timestamps, and how memory grounds a recommendation.
 *
 * @module Components
 */

'use client';

import { useEffect, useMemo, useState } from 'react';
import { Brain, Clock, Database, Search, Sparkles, Tag, X } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { formatRelativeTime } from '@/lib/relative-time';
import type { IntelligenceMemory } from '@/components/intelligence/types';

type MemoryInspectorProps = {
  readonly evidence: readonly IntelligenceMemory[];
  readonly recommendation: string;
  readonly bankScope?: string;
  readonly onClose: () => void;
};

export function MemoryInspector({
  evidence,
  recommendation,
  bankScope = 'Customer & Store Memory Bank',
  onClose,
}: MemoryInspectorProps): JSX.Element {
  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');

  useEffect(() => {
    function onKey(event: KeyboardEvent): void {
      if (event.key === 'Escape') {
        onClose();
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const types = useMemo(() => {
    const set = new Set<string>();
    for (const item of evidence) {
      if (item.type) set.add(item.type);
    }
    return [...set];
  }, [evidence]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return evidence.filter((item) => {
      if (typeFilter !== 'all' && item.type !== typeFilter) return false;
      if (!needle) return true;
      return `${item.text} ${item.context} ${item.tags.join(' ')}`.toLowerCase().includes(needle);
    });
  }, [evidence, query, typeFilter]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="memory-inspector-title"
        className="flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-[var(--r-xl)] border border-[var(--border)] bg-[var(--bg-card)] shadow-[var(--shadow-lg)]"
        onClick={(event) => event.stopPropagation()}
      >
        <header className="flex items-start justify-between gap-4 border-b border-[var(--border)] px-6 py-4">
          <div className="flex items-start gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--r-md)] bg-[var(--accent-surface)] text-[var(--accent)]">
              <Brain size={18} aria-hidden="true" />
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 id="memory-inspector-title" className="text-base font-semibold text-[var(--text-0)]">
                  Hindsight Memory Inspector
                </h2>
                <Badge variant="accent">
                  <Database size={10} aria-hidden="true" /> {bankScope}
                </Badge>
              </div>
              <p className="mt-0.5 text-xs text-[var(--text-2)]">
                Exact memory records retrieved to ground Hexa AI&apos;s recommendation
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close memory inspector"
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-[var(--r-md)] border border-[var(--border)] text-[var(--text-2)] hover:bg-[var(--bg-raised)] hover:text-[var(--text-0)]"
          >
            <X size={15} />
          </button>
        </header>

        <div className="flex-1 space-y-5 overflow-y-auto p-6">
          <div className="rounded-[var(--r-lg)] border border-[var(--accent)]/20 bg-[var(--accent-surface)]/45 p-4">
            <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--accent)]">
              <Sparkles size={12} aria-hidden="true" />
              Synthesized Recommendation
            </p>
            <p className="mt-2 whitespace-pre-wrap text-sm font-medium leading-relaxed text-[var(--text-0)]">
              {recommendation}
            </p>
          </div>

          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-2)]">
                Retrieved Memory Evidence ({filtered.length})
              </h3>
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search size={13} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--text-3)]" aria-hidden="true" />
                  <input
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Filter evidence…"
                    className="ab-input h-8 w-44 pl-7 text-xs"
                  />
                </div>
                {types.length > 0 ? (
                  <select
                    value={typeFilter}
                    onChange={(event) => setTypeFilter(event.target.value)}
                    className="ab-select h-8 text-xs"
                    aria-label="Filter memory type"
                  >
                    <option value="all">All types</option>
                    {types.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                ) : null}
              </div>
            </div>

            {filtered.length === 0 ? (
              <div className="rounded-[var(--r-md)] border border-dashed border-[var(--border)] bg-[var(--bg-raised)]/40 px-4 py-8 text-center text-xs text-[var(--text-2)]">
                No memory evidence records matched this query.
              </div>
            ) : (
              <ul className="space-y-2.5">
                {filtered.map((item) => (
                  <li
                    key={item.id}
                    className="rounded-[var(--r-md)] border border-[var(--border)] bg-[var(--bg-page)] p-3.5"
                  >
                    <p className="text-sm leading-relaxed text-[var(--text-0)]">{item.text}</p>
                    <div className="mt-2.5 flex flex-wrap items-center gap-2 text-[11px] text-[var(--text-2)]">
                      <Badge variant="neutral">{item.type || 'memory'}</Badge>
                      {item.context ? (
                        <span className="rounded bg-[var(--bg-card)] px-2 py-0.5 text-[11px] text-[var(--text-2)] border border-[var(--border)]">
                          {item.context}
                        </span>
                      ) : null}
                      {item.tags.map((tag) => (
                        <span key={tag} className="inline-flex items-center gap-1 rounded bg-[var(--accent-surface)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--accent)]">
                          <Tag size={9} aria-hidden="true" /> {tag}
                        </span>
                      ))}
                      <span className="ml-auto inline-flex items-center gap-1 font-mono text-[11px] text-[var(--text-3)]">
                        <Clock size={11} aria-hidden="true" /> {formatRelativeTime(item.occurredAt)}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <footer className="flex items-center justify-between border-t border-[var(--border)] bg-[var(--bg-raised)]/50 px-6 py-3">
          <p className="font-mono text-[11px] text-[var(--text-3)]">Powered by Hindsight by Vectorize</p>
          <button type="button" className="ab-btn-secondary h-8 text-xs" onClick={onClose}>
            Close
          </button>
        </footer>
      </div>
    </div>
  );
}
