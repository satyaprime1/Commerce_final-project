/**
 * @file components/ai/FloatingAIButton.tsx
 *
 * Minimal flat 2D bottom-right launcher button for Hexa AI.
 *
 * @module Components
 */

import { Bot } from 'lucide-react';

type FloatingAIButtonProps = {
  readonly open: boolean;
  readonly unread: number;
  readonly entered: boolean;
  readonly onClick: () => void;
};

export function FloatingAIButton({ open, unread, onClick }: FloatingAIButtonProps): JSX.Element {
  return (
    <div className="ai-launcher">
      <button
        type="button"
        data-assistant-launcher
        aria-expanded={open}
        aria-label={unread > 0 ? 'Ask Hexa AI' : 'Open Hexa AI'}
        onClick={onClick}
        className="flex h-10 cursor-pointer items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--bg-card)] px-3.5 text-xs font-medium text-[var(--text-0)] transition-colors hover:border-[var(--accent)]/40 hover:bg-[var(--bg-raised)]"
      >
        <span className="flex h-6 w-6 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--accent-surface)] text-[var(--accent)]">
          <Bot size={14} strokeWidth={1.75} aria-hidden="true" />
        </span>
        <span>Ask Hexa AI</span>
        {unread > 0 && !open ? (
          <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]" aria-hidden="true" />
        ) : null}
      </button>
    </div>
  );
}
