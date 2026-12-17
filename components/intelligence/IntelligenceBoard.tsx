/**
 * @file components/intelligence/IntelligenceBoard.tsx
 *
 * Reseller intelligence center: customer intelligence, Hindsight Memory Inspector,
 * store patterns, commerce recovery, and activity feed.
 */

'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Activity, Brain, Clock, Database, LifeBuoy, Search, Sparkles, Tag, User } from 'lucide-react';
import { CommerceRecoveryPanel } from '@/components/intelligence/CommerceRecoveryPanel';
import { CustomerIntelligencePanel } from '@/components/intelligence/CustomerIntelligencePanel';
import { StoreIntelligencePanel } from '@/components/intelligence/StoreIntelligencePanel';
import type { IntelligenceMemory } from '@/components/intelligence/types';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { PageHeader } from '@/components/ui/page-header';
import { DEMO_CUSTOMER_ID, DEMO_TENANT_ID } from '@/lib/intelligence-demo';
import { API_ROUTES } from '@/lib/navigation';
import { formatRelativeTime } from '@/lib/relative-time';

type Buyer = {
  readonly id: string;
  readonly buyer: string;
  readonly balance?: string;
  readonly spent?: string;
  readonly status?: string;
};

type FeedItem = {
  readonly id: string;
  readonly tone: 'indigo' | 'green' | 'amber';
  readonly text: string;
  readonly time: string;
};

const SEED: ReadonlyArray<FeedItem> = [
  { id: 'a1', tone: 'indigo', text: 'Store memory bank ready for pattern promotion', time: 'session start' },
  { id: 'a2', tone: 'green', text: 'Customer preference recall active before Hexa AI replies', time: 'session start' },
  { id: 'a3', tone: 'amber', text: 'Outcome learning loop listening for conversion signals', time: 'session start' },
];

type IntelligenceBoardProps = {
  readonly tenantId: string;
};

type TabId = 'customer' | 'inspector' | 'recovery' | 'feed';

export function IntelligenceBoard({ tenantId }: IntelligenceBoardProps): JSX.Element {
  const [customers, setCustomers] = useState<readonly Buyer[]>([]);
  const [customerId, setCustomerId] = useState(DEMO_CUSTOMER_ID);
  const [tab, setTab] = useState<TabId>('customer');
  const [feed, setFeed] = useState<readonly FeedItem[]>(SEED);
  const [capturedMemories, setCapturedMemories] = useState<IntelligenceMemory[]>([]);
  const [capturedRec, setCapturedRec] = useState<string | null>(null);
  const [inspectorSearch, setInspectorSearch] = useState('');
  const [inspectorScope, setInspectorScope] = useState<'all' | 'preference' | 'objection' | 'other'>('all');

  useEffect(() => {
    void fetch(API_ROUTES.resellerCustomers)
      .then(async (response) => response.json() as Promise<{ success?: boolean; data?: { rows?: Buyer[] } }>)
      .then((json) => {
        if (json.success && json.data?.rows) {
          setCustomers(json.data.rows);
        }
      })
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    function onActivity(event: Event): void {
      const detail = (event as CustomEvent<{ text?: string; tone?: string }>).detail;
      const text = detail?.text;
      if (!text) return;
      const item: FeedItem = {
        id: `${Date.now()}`,
        tone: detail.tone === 'orange' ? 'amber' : detail.tone === 'blue' ? 'green' : 'indigo',
        text,
        time: 'just now',
      };
      setFeed((current) => [item, ...current].slice(0, 12));
    }
    window.addEventListener('ab:memory-activity', onActivity);
    return () => window.removeEventListener('ab:memory-activity', onActivity);
  }, []);

  const handleMemoriesLoaded = useCallback((memories: IntelligenceMemory[], recommendation: string | null) => {
    setCapturedMemories(memories);
    setCapturedRec(recommendation);
  }, []);

  const selected = customers.find((customer) => customer.id === customerId);
  const storeTenant = customerId === DEMO_CUSTOMER_ID ? DEMO_TENANT_ID : tenantId;

  const filteredInspector = useMemo(() => {
    const needle = inspectorSearch.trim().toLowerCase();
    return capturedMemories.filter((mem) => {
      const isPref = mem.type.includes('preference') || mem.tags.some((t) => t.includes('preference'));
      const isObj = mem.type.includes('objection') || mem.tags.some((t) => t.includes('objection'));
      if (inspectorScope === 'preference' && !isPref) return false;
      if (inspectorScope === 'objection' && !isObj) return false;
      if (inspectorScope === 'other' && (isPref || isObj)) return false;
      if (!needle) return true;
      return `${mem.text} ${mem.context} ${mem.tags.join(' ')}`.toLowerCase().includes(needle);
    });
  }, [capturedMemories, inspectorSearch, inspectorScope]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Customer Intelligence"
        description="Persistent buyer preferences, behavioural patterns, and Hindsight memory grounding"
        actions={
          <Badge variant="accent" size="md" dot>
            Powered by Hindsight
          </Badge>
        }
      />

      <div className="flex flex-col gap-3 rounded-[var(--r-lg)] border border-[var(--border)] bg-[var(--bg-card)] p-4 shadow-[var(--shadow-card)] lg:flex-row lg:items-center lg:justify-between">
        <div className="inline-flex flex-wrap gap-1 rounded-[var(--r-md)] border border-[var(--border)] bg-[var(--bg-raised)] p-0.5" role="tablist" aria-label="Intelligence">
          {(
            [
              ['customer', 'Customer & Store', <Sparkles key="i1" size={13} />],
              ['inspector', 'Memory Inspector', <Database key="i2" size={13} />],
              ['recovery', 'Commerce Recovery', <LifeBuoy key="i3" size={13} />],
              ['feed', 'Activity Feed', <Activity key="i4" size={13} />],
            ] as const
          ).map(([id, label, icon]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={tab === id}
              onClick={() => setTab(id)}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-[6px] px-3 py-1.5 text-xs font-medium transition-all ${
                tab === id
                  ? 'bg-[var(--bg-card)] text-[var(--text-0)] shadow-sm'
                  : 'text-[var(--text-2)] hover:text-[var(--text-0)]'
              }`}
            >
              {icon}
              {label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <label className="flex items-center gap-2 text-xs font-medium text-[var(--text-2)]">
            <User size={13} className="text-[var(--text-3)]" aria-hidden="true" />
            Customer
            <select
              value={customerId}
              onChange={(event) => setCustomerId(event.target.value)}
              className="ab-select h-9 text-xs"
              aria-label="Customer"
            >
              <option value={DEMO_CUSTOMER_ID}>Demo customer</option>
              {customers.map((customer) => (
                <option key={customer.id} value={customer.id}>
                  {customer.buyer}
                </option>
              ))}
            </select>
          </label>
          {selected?.spent ? (
            <Badge variant="neutral">Spent: {selected.spent}</Badge>
          ) : null}
        </div>
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={tab}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.16 }}
        >
          {tab === 'customer' ? (
            <div className="space-y-8">
              <CustomerIntelligencePanel
                customerId={customerId}
                tenantId={storeTenant}
                {...(selected ? { customerName: selected.buyer } : { customerName: 'Demo customer' })}
                onMemoriesLoaded={handleMemoriesLoaded}
              />
              <div className="border-t border-[var(--border)] pt-6">
                <StoreIntelligencePanel tenantId={storeTenant} />
              </div>
            </div>
          ) : null}

          {tab === 'inspector' ? (
            <div className="space-y-5">
              <Card className="border-[var(--accent)]/25 bg-[var(--accent-surface)]/30">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
                      <Brain size={13} aria-hidden="true" /> Active Bank Inspection
                    </p>
                    <p className="mt-1 text-sm font-medium text-[var(--text-0)]">
                      {selected ? selected.buyer : 'Demo customer'} · {capturedMemories.length} stored memory nodes recalled
                    </p>
                  </div>
                  <Badge variant="accent">
                    Bank: {customerId === DEMO_CUSTOMER_ID ? 'demo' : 'tenant-isolated'}
                  </Badge>
                </div>
                {capturedRec ? (
                  <div className="mt-3 rounded-[var(--r-md)] border border-[var(--border)] bg-[var(--bg-card)] p-3 text-xs">
                    <span className="font-semibold text-[var(--text-0)]">Latest Hexa AI Decision: </span>
                    <span className="text-[var(--text-1)]">{capturedRec}</span>
                  </div>
                ) : null}
              </Card>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="inline-flex rounded-[var(--r-md)] border border-[var(--border)] bg-[var(--bg-raised)] p-0.5">
                  {(
                    [
                      ['all', 'All Memories'],
                      ['preference', 'Preferences'],
                      ['objection', 'Objections'],
                      ['other', 'Interactions'],
                    ] as const
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setInspectorScope(id)}
                      className={`cursor-pointer rounded-[6px] px-3 py-1.5 text-xs font-medium ${
                        inspectorScope === id
                          ? 'bg-[var(--bg-card)] text-[var(--text-0)] shadow-sm'
                          : 'text-[var(--text-2)] hover:text-[var(--text-0)]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <div className="relative min-w-[220px]">
                  <Search size={13} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-3)]" aria-hidden="true" />
                  <input
                    value={inspectorSearch}
                    onChange={(event) => setInspectorSearch(event.target.value)}
                    placeholder="Search memory text or tags…"
                    className="ab-input h-9 pl-8 text-xs"
                  />
                </div>
              </div>

              {filteredInspector.length === 0 ? (
                <Card className="py-10 text-center">
                  <p className="text-sm font-medium text-[var(--text-0)]">No stored memories match</p>
                  <p className="mt-1 text-xs text-[var(--text-2)]">
                    Switch customers or load Customer &amp; Store tab first to recall memories from Hindsight.
                  </p>
                </Card>
              ) : (
                <div className="grid gap-3 md:grid-cols-2">
                  {filteredInspector.map((mem) => (
                    <Card key={mem.id} padding="p-4">
                      <p className="text-sm leading-relaxed text-[var(--text-0)]">{mem.text}</p>
                      <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px] text-[var(--text-2)]">
                        <Badge variant="neutral">{mem.type || 'memory'}</Badge>
                        {mem.context ? <span className="truncate">{mem.context}</span> : null}
                        {mem.tags.map((tag) => (
                          <span key={tag} className="inline-flex items-center gap-1 rounded bg-[var(--accent-surface)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--accent)]">
                            <Tag size={9} aria-hidden="true" /> {tag}
                          </span>
                        ))}
                        <span className="ml-auto inline-flex items-center gap-1 font-mono text-[var(--text-3)]">
                          <Clock size={11} aria-hidden="true" /> {formatRelativeTime(mem.occurredAt)}
                        </span>
                      </div>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          ) : null}

          {tab === 'recovery' ? <CommerceRecoveryPanel tenantId={storeTenant} /> : null}

          {tab === 'feed' ? (
            <Card padding="p-0">
              <ul className="divide-y divide-[var(--border)]">
                {feed.map((item) => (
                  <motion.li
                    key={item.id}
                    layout
                    initial={{ opacity: 0, y: -8 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="flex items-start gap-3 px-5 py-3.5"
                  >
                    <span
                      className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                        item.tone === 'amber'
                          ? 'bg-[var(--amber)]'
                          : item.tone === 'green'
                            ? 'bg-[var(--success)]'
                            : 'bg-[var(--accent)]'
                      }`}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm text-[var(--text-0)]">{item.text}</p>
                      <p className="mt-0.5 text-xs text-[var(--text-3)]">{item.time}</p>
                    </div>
                  </motion.li>
                ))}
              </ul>
            </Card>
          ) : null}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
