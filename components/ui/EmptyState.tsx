'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import { Inbox } from 'lucide-react';

type EmptyStateProps = {
  readonly icon?: string;
  readonly iconNode?: ReactNode;
  readonly title: string;
  readonly description: string;
  readonly action?: { readonly label: string; readonly href?: string; readonly onClick?: () => void };
};

export function EmptyState({ iconNode, title, description, action }: EmptyStateProps): JSX.Element {
  return (
    <div className="flex flex-col items-center justify-center rounded-[var(--r-lg)] border border-[var(--border)] bg-[var(--bg-card)] px-6 py-14 text-center shadow-[var(--shadow-card)]">
      <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-[var(--r-lg)] border border-[var(--border)] bg-[var(--bg-raised)] text-[var(--text-2)]">
        {iconNode ?? <Inbox size={20} aria-hidden="true" />}
      </div>
      <h3 className="text-sm font-semibold text-[var(--text-0)]">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm text-[var(--text-2)]">{description}</p>
      {action?.href ? (
        <Link href={action.href} className="ab-btn-primary mt-5">
          {action.label}
        </Link>
      ) : null}
      {action?.onClick ? (
        <button type="button" onClick={action.onClick} className="ab-btn-primary mt-5">
          {action.label}
        </button>
      ) : null}
    </div>
  );
}

export default EmptyState;
