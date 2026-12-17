/**
 * @file components/ui/page-header.tsx
 *
 * Page title with optional description, breadcrumbs, and action slot.
 *
 * @module Components
 */

import type { ReactNode } from 'react';

type PageHeaderProps = {
  readonly title: string;
  readonly description?: string;
  readonly actions?: ReactNode;
};

/**
 * Renders a crisp Linear/Stripe-inspired page heading row.
 */
export function PageHeader({ title, description, actions }: PageHeaderProps): JSX.Element {
  return (
    <div className="mb-6 flex flex-col gap-3 border-b border-[var(--border)] pb-5 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <h1 className="text-xl font-semibold tracking-tight text-[var(--text-0)] sm:text-2xl">{title}</h1>
        {description ? <p className="mt-1 text-sm text-[var(--text-2)]">{description}</p> : null}
      </div>
      {actions ? <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}

export default PageHeader;
