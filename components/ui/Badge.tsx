/**
 * @file components/ui/Badge.tsx
 *
 * Refined status pill for status and category labels.
 *
 * @module Components
 */

import type { ReactNode } from 'react';

export type BadgeVariant = 'success' | 'warning' | 'danger' | 'neutral' | 'accent';
export type BadgeSize = 'sm' | 'md';

type BadgeProps = {
  readonly children: ReactNode;
  readonly variant?: BadgeVariant;
  readonly size?: BadgeSize;
  readonly dot?: boolean;
  readonly className?: string;
};

const VARIANT_CLASS: Record<BadgeVariant, string> = {
  success: 'bg-[var(--green-soft)] text-[var(--green)] border-[var(--green)]/15',
  warning: 'bg-[var(--amber-soft)] text-[var(--amber)] border-[var(--amber)]/20',
  danger: 'bg-[var(--red-soft)] text-[var(--red)] border-[var(--red)]/15',
  accent: 'bg-[var(--accent-surface)] text-[var(--accent)] border-[var(--accent)]/15',
  neutral: 'bg-[var(--bg-raised)] text-[var(--text-2)] border-[var(--border)]',
};

const DOT_CLASS: Record<BadgeVariant, string> = {
  success: 'bg-[var(--success)]',
  warning: 'bg-[var(--amber)]',
  danger: 'bg-[var(--red)]',
  accent: 'bg-[var(--accent)]',
  neutral: 'bg-[var(--text-3)]',
};

/**
 * Renders a compact status badge.
 */
export function Badge({
  children,
  variant = 'neutral',
  size = 'sm',
  dot = false,
  className = '',
}: BadgeProps): JSX.Element {
  const sizeClass = size === 'md' ? 'px-2.5 py-1 text-xs' : 'px-2 py-0.5 text-[11px]';
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border font-medium capitalize leading-tight ${VARIANT_CLASS[variant]} ${sizeClass} ${className}`}
    >
      {dot ? <span className={`h-1.5 w-1.5 rounded-full ${DOT_CLASS[variant]}`} aria-hidden="true" /> : null}
      {children}
    </span>
  );
}

export default Badge;
