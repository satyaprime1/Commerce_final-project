/**
 * @file components/ai/AIOrb.tsx
 *
 * Minimal flat 2D circular outline emblem for Hexa AI.
 *
 * @module Components
 */

import { Bot } from 'lucide-react';

type AIOrbProps = {
  readonly size?: number;
  readonly thinking?: boolean;
};

export function AIOrb({ size = 32, thinking = false }: AIOrbProps): JSX.Element {
  const iconSize = Math.max(14, Math.round(size * 0.5));
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-full border bg-[var(--accent-surface)] text-[var(--accent)] ${
        thinking ? 'border-[var(--accent)]/45' : 'border-[var(--border)]'
      }`}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <Bot size={iconSize} strokeWidth={1.75} />
    </span>
  );
}
