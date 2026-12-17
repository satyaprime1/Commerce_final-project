/**
 * @file components/ai/SuggestionChip.tsx
 *
 * Interactive suggested prompt card for Hexa AI.
 *
 * @module Components
 */

'use client';

import type { ReactNode } from 'react';
import { ArrowUpRight } from 'lucide-react';

type SuggestionChipProps = {
  readonly mark: string;
  readonly icon?: ReactNode;
  readonly label: string;
  readonly hint?: string;
  readonly large?: boolean;
  readonly delay?: number;
  readonly onPick: (text: string) => void;
};

export function SuggestionChip({
  icon,
  label,
  hint,
  large = false,
  onPick,
}: SuggestionChipProps): JSX.Element {
  return (
    <button
      type="button"
      onClick={() => onPick(label)}
      className={`group flex cursor-pointer flex-col justify-between rounded-[var(--r-lg)] border border-[var(--border)] bg-[var(--bg-card)] text-left transition-colors duration-150 hover:border-[var(--accent)]/40 hover:bg-[var(--bg-raised)] ${
        large ? 'p-3.5' : 'p-2.5'
      }`}
    >
      <div className="flex w-full items-center justify-between gap-2">
        {icon ? (
          <span className="flex h-6 w-6 items-center justify-center rounded-[var(--r-sm)] bg-[var(--accent-surface)] text-[var(--accent)]">
            {icon}
          </span>
        ) : null}
        <ArrowUpRight
          size={13}
          className="ml-auto text-[var(--text-3)] opacity-0 transition-opacity group-hover:opacity-100"
          aria-hidden="true"
        />
      </div>
      <div className={icon ? 'mt-2' : ''}>
        <p className="text-xs font-semibold text-[var(--text-0)]">{label}</p>
        {hint ? <p className="mt-0.5 text-[11px] text-[var(--text-2)]">{hint}</p> : null}
      </div>
    </button>
  );
}
