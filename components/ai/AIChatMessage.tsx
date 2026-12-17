/**
 * @file components/ai/AIChatMessage.tsx
 *
 * Distinct user & Hexa AI message bubbles with expandable Hindsight memory recall indicators.
 *
 * @module Components
 */

'use client';

import { useState, type ReactNode } from 'react';
import { Brain, ChevronDown, ChevronUp } from 'lucide-react';
import { AIOrb } from '@/components/ai/AIOrb';
import type { ChatMessage } from '@/components/assistant/assistant-chat';

type AIChatMessageProps = {
  readonly message: ChatMessage;
  readonly showTime?: boolean;
  readonly showOrb?: boolean;
};

function renderInline(text: string): ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, index) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={index} className="font-semibold text-[var(--text-0)]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <code
          key={index}
          className="rounded border border-[var(--border)] bg-[var(--bg-raised)] px-1 py-0.5 font-mono text-[12px]"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return part;
  });
}

function renderBody(content: string): ReactNode {
  const lines = content.split('\n');
  return lines.map((line, index) => {
    const item = /^[-*]\s+(.+)/.exec(line);
    if (item?.[1]) {
      return (
        <span key={index} className="block pl-3 before:mr-1.5 before:text-[var(--accent)] before:content-['•']">
          {renderInline(item[1])}
        </span>
      );
    }
    return (
      <span key={index}>
        {renderInline(line)}
        {index < lines.length - 1 ? <br /> : null}
      </span>
    );
  });
}

export function AIChatMessage({ message, showTime = true, showOrb = true }: AIChatMessageProps): JSX.Element {
  const [memoryOpen, setMemoryOpen] = useState(false);
  const time = new Date(message.at).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
  const mine = message.role === 'user';
  const memoryCount = message.memories?.length ?? 0;

  if (mine) {
    return (
      <div className="flex max-w-[82%] flex-col items-end self-end">
        <div className="rounded-[12px] rounded-br-[4px] bg-[var(--accent)] px-3.5 py-2.5 text-sm leading-relaxed text-white">
          {message.content}
        </div>
        {showTime ? <p className="mt-1 text-[11px] text-[var(--text-3)]">{time}</p> : null}
      </div>
    );
  }

  return (
    <div className="flex max-w-[88%] items-start gap-2.5 self-start">
      {showOrb ? <AIOrb size={28} /> : <span className="w-7 shrink-0" aria-hidden="true" />}
      <div className="min-w-0 flex-1">
        {message.memoryPowered ? (
          <div className="mb-1.5 inline-flex items-center gap-1.5 rounded-full border border-[var(--accent)]/20 bg-[var(--accent-surface)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--accent)]">
            <Brain size={11} aria-hidden="true" />
            <span>
              Recalled {memoryCount > 0 ? `${memoryCount} ${memoryCount === 1 ? 'memory' : 'memories'}` : 'customer context'} from Hindsight
            </span>
          </div>
        ) : null}

        <div className="rounded-[12px] rounded-tl-[4px] border border-[var(--border)] bg-[var(--bg-card)] px-4 py-3 text-sm leading-relaxed text-[var(--text-0)]">
          {message.content ? renderBody(message.content) : '…'}
        </div>

        {(showTime || (message.memoryPowered && memoryCount > 0)) ? (
          <div className="mt-1.5 flex flex-wrap items-center gap-3 text-[11px] text-[var(--text-3)]">
            {showTime ? <span>Hexa AI · {time}</span> : null}
            {message.memoryPowered && memoryCount > 0 ? (
              <button
                type="button"
                className="inline-flex cursor-pointer items-center gap-1 font-medium text-[var(--accent)] hover:underline"
                onClick={() => setMemoryOpen((open) => !open)}
              >
                <Brain size={11} strokeWidth={1.75} aria-hidden="true" />
                {memoryOpen ? 'Hide recalled memories' : 'Inspect recalled memories'}
                {memoryOpen ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
              </button>
            ) : null}
          </div>
        ) : null}

        {memoryOpen && message.memories && message.memories.length > 0 ? (
          <div className="mt-2 rounded-[var(--r-md)] border border-[var(--border)] bg-[var(--bg-raised)] p-3">
            <p className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-2)]">
              Hindsight Memory Grounding
            </p>
            <ul className="space-y-1.5">
              {message.memories.map((item, idx) => (
                <li
                  key={`${idx}-${item.text.slice(0, 24)}`}
                  className="rounded-[var(--r-sm)] border border-[var(--border)] bg-[var(--bg-card)] px-2.5 py-2 text-xs text-[var(--text-1)]"
                >
                  {item.text}
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </div>
    </div>
  );
}
