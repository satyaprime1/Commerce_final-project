/**
 * @file components/assistant/assistant-chat.tsx
 *
 * Shared conversational surface for the floating panel and full Hexa AI workspace.
 *
 * @module Components
 */

'use client';

import { type FormEvent, useEffect, useRef, useState } from 'react';
import { ArrowUp, Loader2, RotateCcw } from 'lucide-react';
import { AIChatMessage } from '@/components/ai/AIChatMessage';
import { AITypingIndicator } from '@/components/ai/AITypingIndicator';
import { AIWelcomeScreen } from '@/components/ai/AIWelcomeScreen';

export type ChatMessage = {
  readonly id: string;
  readonly role: 'user' | 'assistant';
  readonly content: string;
  readonly at: string;
  readonly memoryPowered?: boolean;
  readonly memories?: ReadonlyArray<{ readonly text: string }>;
};

type AssistantChatProps = {
  readonly messages: ChatMessage[];
  readonly onMessages: (next: ChatMessage[]) => void;
  readonly compact?: boolean;
  readonly displayName?: string;
  readonly onLoadingChange?: (loading: boolean) => void;
  readonly prefillDraft?: string | null;
  readonly onPrefillConsumed?: () => void;
};

async function readAssistantStream(
  response: Response,
  onDelta: (text: string) => void,
  onMemory?: (hint: { memoryPowered: boolean; memories: ReadonlyArray<{ text: string }> }) => void,
): Promise<void> {
  const reader = response.body?.getReader();
  if (!reader) return;
  const decoder = new TextDecoder();
  let buffer = '';
  for (;;) {
    const chunk = await reader.read();
    if (chunk.done) break;
    buffer += decoder.decode(chunk.value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop() ?? '';
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed.startsWith('data:')) continue;
      const payload = trimmed.slice(5).trim();
      if (!payload || payload === '[DONE]') continue;
      try {
        const event = JSON.parse(payload) as {
          type?: string;
          memoryPowered?: boolean;
          memories?: Array<{ text?: string }>;
          delta?: { type?: string; text?: string };
        };
        if (event.type === 'memory_context') {
          onMemory?.({
            memoryPowered: event.memoryPowered === true,
            memories: (event.memories ?? []).flatMap((item) =>
              typeof item.text === 'string' ? [{ text: item.text }] : [],
            ),
          });
          continue;
        }
        if (event.type === 'content_block_delta' && event.delta?.text) {
          onDelta(event.delta.text);
        }
      } catch {
        // Ignore keep-alive lines.
      }
    }
  }
}

const QUICK = [
  'What does my top customer prefer?',
  'Which products convert best?',
  'Show recovery patterns from store memory',
];

export function AssistantChat({
  messages,
  onMessages,
  compact = false,
  displayName,
  onLoadingChange,
  prefillDraft,
  onPrefillConsumed,
}: AssistantChatProps): JSX.Element {
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scroller = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (prefillDraft) {
      setDraft(prefillDraft);
      onPrefillConsumed?.();
    }
  }, [prefillDraft, onPrefillConsumed]);

  useEffect(() => {
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: 'smooth' });
  }, [messages, loading]);

  async function send(text: string): Promise<void> {
    const content = text.trim();
    if (!content || loading) return;

    const now = new Date().toISOString();
    const next: ChatMessage[] = [...messages, { id: crypto.randomUUID(), role: 'user', content, at: now }];
    onMessages(next);
    setDraft('');
    setLoading(true);
    onLoadingChange?.(true);
    setError(null);
    const assistantId = crypto.randomUUID();
    try {
      const response = await fetch('/api/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: next.map((message) => ({ role: message.role, content: message.content })),
        }),
      });
      if (!response.ok || !response.body) {
        const json = (await response.json().catch(() => null)) as { error?: { message?: string } } | null;
        setError(json?.error?.message ?? 'Hexa AI is unavailable right now.');
        setLoading(false);
        onLoadingChange?.(false);
        return;
      }
      let assembled = '';
      let memoryPowered = false;
      let memories: ReadonlyArray<{ text: string }> = [];
      const publish = (): void => {
        onMessages([
          ...next,
          {
            id: assistantId,
            role: 'assistant',
            content: assembled,
            at: new Date().toISOString(),
            memoryPowered,
            memories,
          },
        ]);
      };
      publish();
      await readAssistantStream(
        response,
        (delta) => {
          assembled += delta;
          publish();
        },
        (hint) => {
          memoryPowered = hint.memoryPowered;
          memories = hint.memories;
          publish();
        },
      );
    } catch {
      setError('Hexa AI is unavailable right now.');
    } finally {
      setLoading(false);
      onLoadingChange?.(false);
    }
  }

  function onSubmit(event: FormEvent): void {
    event.preventDefault();
    void send(draft);
  }

  function resize(field: HTMLTextAreaElement): void {
    field.style.height = 'auto';
    field.style.height = `${Math.min(field.scrollHeight, compact ? 110 : 150)}px`;
  }

  const ready = draft.trim().length > 0;
  const inputId = compact ? 'assistant-input' : 'assistant-page-input';

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div
        ref={scroller}
        className={`flex flex-1 flex-col gap-4 overflow-y-auto ${compact ? 'p-4' : 'mx-auto w-full max-w-3xl px-4 py-6 sm:px-6'}`}
        aria-live="polite"
      >
        {messages.length === 0 ? (
          <AIWelcomeScreen
            variant={compact ? 'panel' : 'page'}
            {...(displayName ? { displayName } : {})}
            onPick={(promptText) => void send(promptText)}
          />
        ) : null}
        {messages.map((message, index) => {
          const previous = messages[index - 1];
          const next = messages[index + 1];
          const edge = previous?.role !== message.role || next?.role !== message.role;
          return (
            <AIChatMessage
              key={message.id}
              message={message}
              showTime={edge}
              showOrb={message.role === 'assistant' && previous?.role !== 'assistant'}
            />
          );
        })}
        {loading && messages[messages.length - 1]?.role === 'user' ? <AITypingIndicator /> : null}
        {error ? (
          <div
            className="rounded-[var(--r-md)] border border-[var(--red)]/25 bg-[var(--red-soft)] px-3.5 py-2.5 text-xs font-medium text-[var(--red)]"
            role="alert"
          >
            {error}
          </div>
        ) : null}
      </div>

      <form
        onSubmit={onSubmit}
        className={`shrink-0 border-t border-[var(--border)] bg-[var(--bg-card)] ${compact ? 'p-3' : 'px-4 py-3.5 sm:px-6'}`}
      >
        <div className={compact ? '' : 'mx-auto max-w-3xl'}>
          {!compact && messages.length === 0 ? (
            <div className="mb-2.5 flex flex-wrap justify-center gap-1.5">
              {QUICK.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setDraft(item)}
                  className="cursor-pointer rounded-full border border-[var(--border)] bg-[var(--bg-page)] px-3 py-1 text-xs text-[var(--text-2)] hover:border-[var(--accent)]/40 hover:text-[var(--text-0)]"
                >
                  {item}
                </button>
              ))}
            </div>
          ) : null}
          <div className="flex items-end gap-2 rounded-[var(--r-lg)] border border-[var(--border-soft)] bg-[var(--bg-page)] px-3 py-2 focus-within:border-[var(--accent)] focus-within:ring-2 focus-within:ring-[var(--accent-glow)]">
            <label className="sr-only" htmlFor={inputId}>
              Ask Hexa AI
            </label>
            <textarea
              id={inputId}
              rows={compact ? 1 : 2}
              value={draft}
              maxLength={4000}
              placeholder="Ask Hexa AI about customers, orders, products, or store memory…"
              className="max-h-36 min-h-[24px] flex-1 resize-none bg-transparent py-1 text-sm text-[var(--text-0)] placeholder:text-[var(--text-3)] outline-none"
              onChange={(event) => {
                setDraft(event.target.value);
                resize(event.target);
              }}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && !event.shiftKey) {
                  event.preventDefault();
                  void send(draft);
                }
              }}
            />
            {messages.length > 0 ? (
              <button
                type="button"
                className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-[var(--r-md)] text-[var(--text-3)] hover:bg-[var(--bg-raised)] hover:text-[var(--text-0)]"
                aria-label="Clear conversation"
                title="Clear conversation"
                onClick={() => onMessages([])}
              >
                <RotateCcw size={14} aria-hidden="true" />
              </button>
            ) : null}
            <button
              type="submit"
              disabled={loading || !ready}
              aria-label="Send message"
              className={`flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-[var(--r-md)] transition-colors ${
                ready && !loading
                  ? 'bg-[var(--accent)] text-white hover:bg-[var(--accent-hover)]'
                  : 'bg-[var(--bg-raised)] text-[var(--text-3)] disabled:cursor-not-allowed'
              }`}
            >
              {loading ? <Loader2 size={14} className="animate-spin" /> : <ArrowUp size={15} aria-hidden="true" />}
            </button>
          </div>
          <p className="mt-2 text-center text-[11px] text-[var(--text-3)]">
            Hexa AI · Grounded by Hindsight Buyer Memory
          </p>
        </div>
      </form>
    </div>
  );
}
