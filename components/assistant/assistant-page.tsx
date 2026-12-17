/**
 * @file components/assistant/assistant-page.tsx
 *
 * Full-page Hexa AI Commerce Workspace with conversation history,
 * active Hindsight memory recall indicators, and live Customer Context panel.
 *
 * @module Components
 */

'use client';

import { useState, useCallback, useEffect, useMemo } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  Brain,
  Database,
  History,
  MessageSquarePlus,
  PanelRight,
  Search,
  Sparkles,
  Trash2,
  User,
  X,
} from 'lucide-react';
import { AIOrb } from '@/components/ai/AIOrb';
import { AssistantChat, type ChatMessage } from '@/components/assistant/assistant-chat';
import { useDashboardIdentity } from '@/components/dashboard-identity';
import { Badge } from '@/components/ui/Badge';
import { hasMemoryKind, type IntelligenceMemory } from '@/components/intelligence/types';
import { DEMO_CUSTOMER_ID } from '@/lib/intelligence-demo';
import { API_ROUTES, ROUTES } from '@/lib/navigation';
import { formatRelativeTime } from '@/lib/relative-time';

type ChatSession = {
  readonly id: string;
  readonly messages: ChatMessage[];
  readonly startedAt: string;
};

type BuyerOption = {
  readonly id: string;
  readonly buyer: string;
  readonly balance?: string;
  readonly spent?: string;
};

type CustomerContextState = {
  readonly loading: boolean;
  readonly memories: IntelligenceMemory[];
  readonly recommendation: string | null;
  readonly degraded: boolean;
};

const STORAGE_KEY = 'hexo-elite-chat-sessions';
const MAX_SESSIONS = 10;

function loadSessions(): ChatSession[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as ChatSession[];
  } catch {
    return [];
  }
}

function saveSessions(sessions: ChatSession[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(sessions.slice(-MAX_SESSIONS)));
  } catch {
    // Ignore storage quota issues.
  }
}

function sessionTitle(session: ChatSession): string {
  const first = session.messages.find((m) => m.role === 'user');
  if (!first) return 'New conversation';
  return first.content.length > 38 ? `${first.content.slice(0, 38)}…` : first.content;
}

export function AssistantPage(): JSX.Element {
  const { displayName, role } = useDashboardIdentity();
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [activeId, setActiveId] = useState<string>('');
  const [historyQuery, setHistoryQuery] = useState('');
  const [navOpen, setNavOpen] = useState(false);
  const [contextOpen, setContextOpen] = useState(false);
  const [prefill, setPrefill] = useState<string | null>(null);

  // Customer Context Panel state (for resellers, or platform context for owner)
  const [customers, setCustomers] = useState<BuyerOption[]>([]);
  const [customerId, setCustomerId] = useState<string>(DEMO_CUSTOMER_ID);
  const [ctx, setCtx] = useState<CustomerContextState>({
    loading: false,
    memories: [],
    recommendation: null,
    degraded: false,
  });

  const home = role === 'owner' ? ROUTES.owner.home : ROUTES.reseller.home;
  const intelRoute = role === 'owner' ? ROUTES.owner.intelligence : ROUTES.reseller.intelligence;

  useEffect(() => {
    const saved = loadSessions();
    const newId = crypto.randomUUID();
    setSessions(saved);
    setActiveId(newId);
  }, []);

  useEffect(() => {
    if (role !== 'reseller') return;
    void fetch(API_ROUTES.resellerCustomers)
      .then(async (res) => (await res.json()) as { success?: boolean; data?: { rows?: BuyerOption[] } })
      .then((json) => {
        if (json.success && json.data?.rows) {
          setCustomers(json.data.rows);
        }
      })
      .catch(() => undefined);
  }, [role]);

  useEffect(() => {
    let cancelled = false;
    async function loadContext(): Promise<void> {
      setCtx((current) => ({ ...current, loading: true }));
      try {
        if (role === 'owner') {
          const res = await fetch(API_ROUTES.intelligencePlatform, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ query: 'Top operational and conversion patterns across stores' }),
          });
          const json = (await res.json()) as {
            platformIntelligence?: string | null;
            evidence?: IntelligenceMemory[];
            degraded?: boolean;
          };
          if (cancelled) return;
          setCtx({
            loading: false,
            memories: Array.isArray(json.evidence) ? json.evidence : [],
            recommendation: typeof json.platformIntelligence === 'string' ? json.platformIntelligence : null,
            degraded: json.degraded === true,
          });
          return;
        }

        const headers: Record<string, string> = { 'Content-Type': 'application/json' };
        if (customerId === DEMO_CUSTOMER_ID) {
          headers['x-ab-memory-demo'] = '1';
        }
        const res = await fetch(`${API_ROUTES.intelligenceCustomer}?customerId=${encodeURIComponent(customerId)}`, {
          method: 'POST',
          headers,
          body: JSON.stringify({ query: 'preferences objections purchase history' }),
        });
        const json = (await res.json()) as {
          memories?: IntelligenceMemory[];
          recommendation?: string | null;
          degraded?: boolean;
        };
        if (cancelled) return;
        setCtx({
          loading: false,
          memories: Array.isArray(json.memories) ? json.memories : [],
          recommendation: typeof json.recommendation === 'string' ? json.recommendation : null,
          degraded: json.degraded === true,
        });
      } catch {
        if (!cancelled) {
          setCtx({ loading: false, memories: [], recommendation: null, degraded: true });
        }
      }
    }
    void loadContext();
    return () => {
      cancelled = true;
    };
  }, [role, customerId]);

  const activeSession = sessions.find((s) => s.id === activeId);
  const messages = useMemo(() => activeSession?.messages ?? [], [activeSession]);

  const threadMemories = useMemo(() => {
    const items: string[] = [];
    for (const msg of messages) {
      if (msg.role === 'assistant' && msg.memories) {
        for (const mem of msg.memories) {
          if (!items.includes(mem.text)) items.push(mem.text);
        }
      }
    }
    return items;
  }, [messages]);

  const handleMessages = useCallback(
    (next: ChatMessage[]) => {
      setSessions((prev) => {
        const existing = prev.find((s) => s.id === activeId);
        const updated = existing
          ? prev.map((s) => (s.id === activeId ? { ...s, messages: next } : s))
          : [...prev, { id: activeId, messages: next, startedAt: new Date().toISOString() }];
        saveSessions(updated);
        return updated;
      });
    },
    [activeId],
  );

  function newChat(): void {
    setActiveId(crypto.randomUUID());
    setNavOpen(false);
  }

  function switchSession(id: string): void {
    setActiveId(id);
    setNavOpen(false);
  }

  function deleteSession(id: string): void {
    setSessions((prev) => {
      const updated = prev.filter((s) => s.id !== id);
      saveSessions(updated);
      return updated;
    });
    if (id === activeId) {
      setActiveId(crypto.randomUUID());
    }
  }

  const savedSessions = useMemo(() => {
    const needle = historyQuery.trim().toLowerCase();
    return sessions
      .filter((s) => s.messages.length > 0)
      .filter((s) => (needle ? sessionTitle(s).toLowerCase().includes(needle) : true))
      .slice()
      .reverse();
  }, [sessions, historyQuery]);

  const preferences = ctx.memories.filter((m) => hasMemoryKind(m, 'customer_preference'));
  const objections = ctx.memories.filter((m) => hasMemoryKind(m, 'objection'));
  const selectedBuyer = customers.find((c) => c.id === customerId);

  return (
    <div className="relative flex h-[calc(100vh-3.5rem)] w-full overflow-hidden bg-[var(--bg-page)]">
      {/* Left Rail: Conversation History */}
      <aside
        className={`${
          navOpen ? 'fixed inset-y-14 left-0 z-40 flex' : 'hidden lg:flex'
        } w-64 shrink-0 flex-col border-r border-[var(--border)] bg-[var(--bg-card)]`}
      >
        <div className="flex items-center justify-between border-b border-[var(--border)] px-3.5 py-3">
          <div className="flex items-center gap-2">
            <AIOrb size={26} />
            <span className="text-sm font-semibold text-[var(--text-0)]">Hexa AI</span>
          </div>
          <button
            type="button"
            onClick={newChat}
            className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-[var(--r-sm)] border border-[var(--border)] bg-[var(--bg-page)] px-2 text-xs font-medium text-[var(--text-0)] hover:bg-[var(--bg-raised)]"
          >
            <MessageSquarePlus size={13} aria-hidden="true" /> New
          </button>
        </div>

        <div className="p-2.5">
          <div className="relative">
            <Search size={13} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--text-3)]" aria-hidden="true" />
            <input
              value={historyQuery}
              onChange={(event) => setHistoryQuery(event.target.value)}
              placeholder="Search chats…"
              className="ab-input h-8 pl-7 text-xs"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-2.5 pb-3">
          <p className="mb-1.5 px-2 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-3)]">
            History
          </p>
          {savedSessions.length === 0 ? (
            <p className="px-2 py-4 text-xs text-[var(--text-3)]">No saved conversations yet.</p>
          ) : (
            <ul className="space-y-1">
              {savedSessions.map((session) => {
                const isActive = session.id === activeId;
                return (
                  <li key={session.id} className="group relative flex items-center">
                    <button
                      type="button"
                      onClick={() => switchSession(session.id)}
                      className={`w-full cursor-pointer rounded-[var(--r-md)] px-2.5 py-2 pr-7 text-left transition-colors ${
                        isActive
                          ? 'bg-[var(--accent-surface)] text-[var(--accent)]'
                          : 'text-[var(--text-1)] hover:bg-[var(--bg-raised)]'
                      }`}
                    >
                      <p className="truncate text-xs font-medium">{sessionTitle(session)}</p>
                      <p className="mt-0.5 text-[10px] text-[var(--text-3)]">
                        {session.messages.length} msgs · {formatRelativeTime(session.startedAt)}
                      </p>
                    </button>
                    <button
                      type="button"
                      aria-label="Delete conversation"
                      onClick={() => deleteSession(session.id)}
                      className="absolute right-1.5 hidden h-6 w-6 cursor-pointer items-center justify-center rounded text-[var(--text-3)] hover:bg-[var(--red-soft)] hover:text-[var(--red)] group-hover:flex"
                    >
                      <Trash2 size={12} />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="border-t border-[var(--border)] p-3 text-xs">
          <Link href={home} className="text-[var(--text-2)] hover:text-[var(--text-0)]">
            ← Back to Overview
          </Link>
        </div>
      </aside>

      {/* Center Stage: Conversational Workspace */}
      <section className="flex min-w-0 flex-1 flex-col">
        <div className="flex h-12 shrink-0 items-center justify-between gap-3 border-b border-[var(--border)] bg-[var(--bg-card)] px-4">
          <div className="flex min-w-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setNavOpen((c) => !c)}
              className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-[var(--r-md)] border border-[var(--border)] px-2.5 text-xs font-medium text-[var(--text-1)] lg:hidden"
            >
              <History size={13} aria-hidden="true" /> Chats
            </button>
            <p className="truncate text-xs font-semibold text-[var(--text-0)]">
              {activeSession && activeSession.messages.length > 0 ? sessionTitle(activeSession) : 'New Hexa AI Session'}
            </p>
            <Badge variant={ctx.degraded ? 'warning' : 'accent'} dot>
              {ctx.degraded ? 'Memory Standby' : 'Hindsight Memory Active'}
            </Badge>
          </div>
          <button
            type="button"
            onClick={() => setContextOpen((c) => !c)}
            className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-[var(--r-md)] border border-[var(--border)] px-2.5 text-xs font-medium text-[var(--text-1)] xl:hidden"
          >
            <PanelRight size={13} aria-hidden="true" /> Context
          </button>
        </div>

        <AssistantChat
          key={activeId}
          messages={messages}
          onMessages={handleMessages}
          displayName={displayName}
          prefillDraft={prefill}
          onPrefillConsumed={() => setPrefill(null)}
        />
      </section>

      {/* Right Rail: Customer & Hindsight Memory Context Panel */}
      <aside
        className={`${
          contextOpen ? 'fixed inset-y-14 right-0 z-40 flex' : 'hidden xl:flex'
        } w-80 shrink-0 flex-col border-l border-[var(--border)] bg-[var(--bg-card)]`}
      >
        <div className="flex items-center justify-between border-b border-[var(--border)] px-4 py-3">
          <div className="flex items-center gap-2">
            <Brain size={15} className="text-[var(--accent)]" aria-hidden="true" />
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-0)]">
              Memory Context
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <Link href={intelRoute} className="text-[11px] font-medium text-[var(--accent)] hover:underline">
              Inspector
            </Link>
            <button
              type="button"
              onClick={() => setContextOpen(false)}
              className="flex h-6 w-6 items-center justify-center rounded text-[var(--text-3)] hover:text-[var(--text-0)] xl:hidden"
              aria-label="Close context panel"
            >
              <X size={14} />
            </button>
          </div>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-4">
          {role === 'reseller' ? (
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-[var(--text-3)]">
                Customer Profile
              </label>
              <select
                value={customerId}
                onChange={(event) => setCustomerId(event.target.value)}
                className="ab-select mt-1.5 h-9 w-full text-xs"
                aria-label="Select customer context"
              >
                <option value={DEMO_CUSTOMER_ID}>Demo customer</option>
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.buyer}
                  </option>
                ))}
              </select>
              {selectedBuyer ? (
                <div className="mt-2 flex items-center justify-between rounded-[var(--r-md)] border border-[var(--border)] bg-[var(--bg-raised)]/60 px-3 py-2 text-xs">
                  <span className="flex items-center gap-1.5 font-medium text-[var(--text-0)]">
                    <User size={12} className="text-[var(--text-3)]" /> {selectedBuyer.buyer}
                  </span>
                  {selectedBuyer.spent ? (
                    <span className="font-mono text-[11px] text-[var(--text-2)]">{selectedBuyer.spent}</span>
                  ) : null}
                </div>
              ) : null}
            </div>
          ) : (
            <div className="rounded-[var(--r-md)] border border-[var(--border)] bg-[var(--bg-raised)]/60 p-3">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-0)]">
                <Database size={13} className="text-[var(--accent)]" aria-hidden="true" />
                Platform Memory Bank
              </p>
              <p className="mt-1 text-[11px] text-[var(--text-2)]">
                Aggregate cross-store intelligence. Individual buyer banks remain isolated per store.
              </p>
            </div>
          )}

          {ctx.degraded ? (
            <div className="rounded-[var(--r-md)] border border-[var(--amber)]/25 bg-[var(--amber-soft)] p-3 text-xs text-[var(--amber)]">
              <p className="flex items-center gap-1.5 font-medium">
                <AlertTriangle size={13} aria-hidden="true" /> Memory service standby
              </p>
              <p className="mt-1 text-[11px]">
                Hindsight recall is offline. Hexa AI still answers platform questions without historical recall.
              </p>
            </div>
          ) : null}

          <div>
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-3)]">
              AI Recommendation
            </p>
            <div className="rounded-[var(--r-md)] border border-[var(--accent)]/20 bg-[var(--accent-surface)]/50 p-3">
              {ctx.loading ? (
                <div className="space-y-1.5">
                  <div className="skeleton h-3 w-full rounded" />
                  <div className="skeleton h-3 w-3/4 rounded" />
                </div>
              ) : (
                <p className="text-xs leading-relaxed text-[var(--text-0)]">
                  {ctx.recommendation ?? 'No active recommendation returned for this context yet.'}
                </p>
              )}
              {ctx.recommendation ? (
                <button
                  type="button"
                  onClick={() =>
                    setPrefill(
                      role === 'reseller'
                        ? `Draft a personalized follow-up for ${selectedBuyer?.buyer ?? 'this customer'} based on this recommendation: "${ctx.recommendation}"`
                        : `Explain how to act on this platform pattern: "${ctx.recommendation}"`,
                    )
                  }
                  className="mt-2.5 inline-flex cursor-pointer items-center gap-1 text-[11px] font-semibold text-[var(--accent)] hover:underline"
                >
                  <Sparkles size={11} aria-hidden="true" /> Use in chat →
                </button>
              ) : null}
            </div>
          </div>

          {role === 'reseller' ? (
            <>
              <div>
                <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-3)]">
                  Recalled Preferences ({preferences.length})
                </p>
                {preferences.length === 0 ? (
                  <p className="text-xs text-[var(--text-3)]">No recorded preferences yet.</p>
                ) : (
                  <ul className="space-y-1.5">
                    {preferences.slice(0, 4).map((m) => (
                      <li
                        key={m.id}
                        className="rounded-[var(--r-md)] border border-[var(--border)] bg-[var(--bg-page)] p-2.5 text-xs text-[var(--text-1)]"
                      >
                        {m.text}
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div>
                <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-3)]">
                  Known Objections ({objections.length})
                </p>
                {objections.length === 0 ? (
                  <p className="text-xs text-[var(--text-3)]">No recorded objections yet.</p>
                ) : (
                  <ul className="space-y-1.5">
                    {objections.slice(0, 3).map((m) => (
                      <li
                        key={m.id}
                        className="rounded-[var(--r-md)] border border-[var(--amber)]/25 bg-[var(--amber-soft)] p-2.5 text-xs text-[var(--amber)]"
                      >
                        {m.text}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </>
          ) : null}

          {threadMemories.length > 0 ? (
            <div>
              <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-3)]">
                Used in This Thread ({threadMemories.length})
              </p>
              <ul className="space-y-1.5">
                {threadMemories.map((text, idx) => (
                  <li
                    key={`${idx}-${text.slice(0, 16)}`}
                    className="rounded-[var(--r-md)] border border-[var(--border)] bg-[var(--bg-page)] p-2.5 text-xs text-[var(--text-1)]"
                  >
                    {text}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      </aside>
    </div>
  );
}
