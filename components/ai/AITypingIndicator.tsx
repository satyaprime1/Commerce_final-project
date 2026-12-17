/**
 * @file components/ai/AITypingIndicator.tsx
 *
 * Clean flat typing and memory recall indicator for Hexa AI.
 *
 * @module Components
 */

import { AIOrb } from '@/components/ai/AIOrb';

export function AITypingIndicator(): JSX.Element {
  return (
    <div className="flex items-start gap-2.5 self-start" aria-label="Hexa AI is typing">
      <AIOrb size={28} thinking />
      <div className="flex items-center gap-2 rounded-[var(--r-lg)] border border-[var(--border)] bg-[var(--bg-card)] px-3.5 py-2.5">
        <span className="flex items-center gap-1" aria-hidden="true">
          <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]/60" />
          <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]/40" />
          <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]/25" />
        </span>
        <span className="text-xs text-[var(--text-2)]">Recalling context &amp; composing…</span>
      </div>
    </div>
  );
}
