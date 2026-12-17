/**
 * @file components/ui/Card.tsx
 *
 * Clean elevated surface used for dashboard panels and form groups.
 *
 * @module Components
 */

import type { ReactNode } from 'react';

type CardProps = {
  readonly children: ReactNode;
  readonly className?: string;
  readonly padding?: string;
  readonly hover?: boolean;
};

/**
 * Renders a crisp bordered card surface.
 */
export function Card({
  children,
  className = '',
  padding = 'p-5',
  hover = false,
}: CardProps): JSX.Element {
  const hoverClass = hover
    ? 'transition-all duration-150 hover:border-[var(--border-soft)] hover:shadow-[var(--shadow-md)]'
    : '';
  return (
    <div
      className={`rounded-[var(--r-lg)] border border-[var(--border)] bg-[var(--bg-card)] shadow-[var(--shadow-card)] ${padding} ${hoverClass} ${className}`}
    >
      {children}
    </div>
  );
}

export default Card;
