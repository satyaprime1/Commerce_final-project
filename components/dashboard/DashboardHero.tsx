'use client';

import type { ReactNode } from 'react';
import { useEffect, useState } from 'react';
import { useDashboardIdentity } from '@/components/dashboard-identity';

type DashboardHeroProps = {
  readonly subtitle: string;
  readonly actions?: ReactNode;
  readonly badge?: ReactNode;
};

/**
 * Clean executive dashboard header with time-aware greeting and optional actions.
 */
export function DashboardHero({ subtitle, actions, badge }: DashboardHeroProps): JSX.Element {
  const { displayName } = useDashboardIdentity();
  const [greeting, setGreeting] = useState('Welcome back');
  const name = displayName.trim().length > 0 ? displayName.split(' ')[0] : 'there';

  useEffect(() => {
    const hour = new Date().getHours();
    setGreeting(hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening');
  }, []);

  return (
    <div className="flex flex-col gap-4 border-b border-[var(--border)] pb-5 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="text-xl font-semibold tracking-tight text-[var(--text-0)] sm:text-2xl">
            {greeting}, {name}
          </h1>
          {badge}
        </div>
        <p className="mt-1 text-sm text-[var(--text-2)]">{subtitle}</p>
      </div>
      {actions ? <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}
