/**
 * @file components/intelligence/ControlTowerPanel.tsx
 *
 * Owner mission-control view of the platform memory bank.
 * Aggregate patterns only. Customer banks are not requested.
 *
 * @module Components
 */

'use client';

import { useCallback, useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Activity, AlertTriangle, Brain, Radio, RefreshCw } from 'lucide-react';
import type { IntelligenceMemory } from '@/components/intelligence/types';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { API_ROUTES } from '@/lib/navigation';
import { formatRelativeTime } from '@/lib/relative-time';

type PlatformPayload = {
  readonly platformIntelligence: string | null;
  readonly recentEvents: IntelligenceMemory[];
  readonly evidence: IntelligenceMemory[];
  readonly degraded: boolean;
};

type ActivityPayload = {
  readonly memoryCount: number;
  readonly status: string;
  readonly degraded: boolean;
};

const EMPTY_PLATFORM: PlatformPayload = {
  platformIntelligence: null,
  recentEvents: [],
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

function eventLabel(memory: IntelligenceMemory): string {
  const tagged = memory.tags.find((tag) => tag.startsWith('event:') || tag.startsWith('kind:'));
  if (tagged) return tagged.split(':').slice(1).join(':') || tagged;
  if (memory.type.trim().length > 0) return memory.type.replace(/^kind:/, '');
  return 'event';
}

function useCountUp(target: number, active: boolean): number {
  const reduced = useReducedMotion();
  const [value, setValue] = useState(0);

  useEffect(() => {
    if (!active) return;
    if (reduced) {
      setValue(target);
      return;
    }
    let frame = 0;
    const start = performance.now();
    const duration = 640;
    const tick = (now: number): void => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - (1 - progress) ** 3;
      setValue(Math.round(target * eased));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [active, reduced, target]);

  return value;
}

function TowerSkeleton(): JSX.Element {
  return (
    <div className="space-y-4" aria-hidden="true">
      <div className="skeleton shimmer h-14 rounded-[var(--r-lg)]" />
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="skeleton shimmer h-48 rounded-[var(--r-lg)] lg:col-span-2" />
        <div className="skeleton shimmer h-48 rounded-[var(--r-lg)]" />
      </div>
      <div className="skeleton shimmer h-40 rounded-[var(--r-lg)]" />
    </div>
  );
}

export function ControlTowerPanel(): JSX.Element {
  const reduced = useReducedMotion();
  const [loading, setLoading] = useState(true);
  const [platform, setPlatform] = useState<PlatformPayload>(EMPTY_PLATFORM);
  const [activity, setActivity] = useState<ActivityPayload>({
    memoryCount: 0,
    status: 'operational',
    degraded: false,
  });
  const degraded = platform.degraded || activity.degraded;
  const shownCount = useCountUp(activity.memoryCount, !loading);

  const load = useCallback(async (): Promise<void> => {
    setLoading(true);
    try {
      const [postResponse, getResponse] = await Promise.all([
        fetch(API_ROUTES.intelligencePlatform, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            query: 'What operational patterns should the platform watch across stores?',
          }),
        }),
        fetch(API_ROUTES.intelligencePlatform),
      ]);
      const postJson = (await postResponse.json()) as Partial<PlatformPayload>;
      const getJson = (await getResponse.json()) as Partial<ActivityPayload>;
      setPlatform({
        platformIntelligence:
          typeof postJson.platformIntelligence === 'string' ? postJson.platformIntelligence : null,
        recentEvents: asMemories(postJson.recentEvents),
        evidence: asMemories(postJson.evidence),
        degraded: !postResponse.ok || postJson.degraded === true,
      });
      setActivity({
        memoryCount: typeof getJson.memoryCount === 'number' ? getJson.memoryCount : 0,
        status: getJson.degraded === true ? 'degraded' : 'operational',
        degraded: !getResponse.ok || getJson.degraded === true,
      });
    } catch {
      setPlatform({ ...EMPTY_PLATFORM, degraded: true });
      setActivity({ memoryCount: 0, status: 'degraded', degraded: true });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <section className="space-y-4" aria-busy={loading}>
      <p className="sr-only" role="status" aria-atomic="true">
        {loading
          ? 'Loading platform intelligence'
          : degraded
            ? 'Memory layer degraded'
            : `Memory layer operational, ${activity.memoryCount} platform memories`}
      </p>

      {loading ? (
        <TowerSkeleton />
      ) : (
        <motion.div
          className="space-y-4"
          initial={reduced ? false : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
        >
          {degraded ? (
            <div
              role="status"
              className="flex items-center gap-2 rounded-[var(--r-md)] border border-[var(--amber)]/25 bg-[var(--amber-soft)] px-4 py-3 text-xs font-medium text-[var(--amber)]"
            >
              <AlertTriangle size={15} aria-hidden="true" />
              Memory layer degraded. Platform intelligence is unavailable until Hindsight responds.
            </div>
          ) : null}

          <Card className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between" padding="px-5 py-3.5">
            <div className="flex items-center gap-3">
              <span
                className={`h-2.5 w-2.5 rounded-full ${degraded ? 'bg-[var(--amber)]' : 'bg-[var(--success)]'}`}
                aria-hidden="true"
              />
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-0)]">
                Hindsight Memory Layer: {degraded ? 'DEGRADED' : 'OPERATIONAL'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => void load()}
              disabled={loading}
              className="ab-btn-secondary h-8 px-3 text-xs"
            >
              <RefreshCw size={13} aria-hidden="true" />
              Refresh
            </button>
          </Card>

          <div className="grid gap-4 lg:grid-cols-3">
            <Card className="border-[var(--accent)]/20 bg-[var(--accent-surface)]/25 lg:col-span-2">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
                <Brain className="h-4 w-4" aria-hidden="true" />
                Platform Intelligence Synthesis
              </div>
              <p className="mt-3 max-w-3xl whitespace-pre-wrap text-sm leading-relaxed text-[var(--text-0)] sm:text-base">
                {platform.platformIntelligence ?? 'No platform insight yet. Refresh after the platform bank records activity.'}
              </p>
              {platform.evidence.length > 0 ? (
                <p className="mt-4 text-xs text-[var(--text-2)]">
                  Grounded in {platform.evidence.length} platform {platform.evidence.length === 1 ? 'memory' : 'memories'}
                </p>
              ) : null}
            </Card>

            <Card className="flex flex-col justify-between">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--text-2)]">
                <Activity className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
                Memory Bank Activity
              </div>
              <p className="my-4 font-mono text-4xl font-semibold tabular-nums tracking-tight text-[var(--text-0)]">
                {shownCount}
              </p>
              <p className="text-xs text-[var(--text-2)]">Aggregate memories indexed in platform bank</p>
            </Card>
          </div>

          <Card padding="p-0">
            <div className="flex items-center gap-2 border-b border-[var(--border)] px-5 py-3.5 text-xs font-semibold uppercase tracking-wider text-[var(--text-2)]">
              <Radio className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
              Recent Platform Memory Events
            </div>
            {platform.recentEvents.length === 0 ? (
              <p className="px-5 py-8 text-center text-xs text-[var(--text-2)]">No platform events recalled yet.</p>
            ) : (
              <ul className="divide-y divide-[var(--border)]">
                {platform.recentEvents.map((memory) => (
                  <li key={memory.id} className="flex flex-col gap-2 px-5 py-3.5 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0">
                      <Badge variant="accent">{eventLabel(memory)}</Badge>
                      <p className="mt-1.5 text-sm leading-relaxed text-[var(--text-0)]">{memory.text}</p>
                    </div>
                    <time
                      className="shrink-0 font-mono text-xs text-[var(--text-3)]"
                      dateTime={memory.occurredAt ?? undefined}
                    >
                      {formatRelativeTime(memory.occurredAt)}
                    </time>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </motion.div>
      )}
    </section>
  );
}
