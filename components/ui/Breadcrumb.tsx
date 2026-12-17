/**
 * @file components/ui/Breadcrumb.tsx
 *
 * Dashboard breadcrumb trail. The last segment is the current page.
 *
 * @module Components
 */

import Link from 'next/link';
import { ChevronRight } from 'lucide-react';

export type BreadcrumbItem = {
  readonly label: string;
  readonly href?: string;
};

export function Breadcrumb({ items }: { readonly items: ReadonlyArray<BreadcrumbItem> }): JSX.Element {
  return (
    <nav aria-label="Breadcrumb" className="text-xs text-[var(--text-2)]">
      <ol className="flex flex-wrap items-center gap-1">
        {items.map((item, index) => {
          const last = index === items.length - 1;
          return (
            <li key={`${item.label}-${index}`} className="flex items-center gap-1">
              {index > 0 ? <ChevronRight size={12} className="text-[var(--text-3)]" aria-hidden="true" /> : null}
              {last || !item.href ? (
                <span className={last ? 'font-medium text-[var(--text-0)]' : undefined}>{item.label}</span>
              ) : (
                <Link href={item.href} className="hover:text-[var(--text-0)]">
                  {item.label}
                </Link>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
