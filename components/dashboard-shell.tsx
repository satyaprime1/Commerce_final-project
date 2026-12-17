/**
 * @file components/dashboard-shell.tsx
 *
 * Client shell that composes sidebar, top bar, and main content.
 *
 * @module Components
 */

'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { AssistantWidget } from '@/components/assistant/assistant-widget';
import { DashboardIdentityProvider } from '@/components/dashboard-identity';
import { PageTransition } from '@/components/motion/PageTransition';
import { CommandPalette } from '@/components/ui/CommandPalette';
import { Sidebar } from '@/components/ui/sidebar';
import { TopBar } from '@/components/ui/top-bar';
import type { UserRole } from '@/modules/identity/types';

type DashboardShellProps = {
  readonly displayName: string;
  readonly role: UserRole;
  readonly avatarUrl?: string | null;
  readonly demoMode?: boolean;
  readonly children: ReactNode;
};

/**
 * Wraps dashboard pages with clean Linear/Stripe-inspired navigation chrome.
 */
export function DashboardShell({
  displayName,
  role,
  avatarUrl = null,
  children,
}: DashboardShellProps): JSX.Element {
  const [open, setOpen] = useState(false);
  const [uiDemo, setUiDemo] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const pathname = usePathname();
  const isAssistantRoute = pathname.endsWith('/assistant');

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setUiDemo(params.get('demo') === '1');
  }, [pathname]);

  return (
    <DashboardIdentityProvider displayName={displayName} role={role}>
      <div className="relative flex h-screen overflow-hidden bg-[var(--bg-page)] text-[var(--text-1)]">
        <Sidebar
          role={role}
          displayName={displayName}
          avatarUrl={avatarUrl}
          open={open}
          collapsed={collapsed}
          onClose={() => setOpen(false)}
          onToggleCollapsed={() => setCollapsed((current) => !current)}
        />
        <div
          data-scroll-root
          className={`relative z-10 flex h-screen min-w-0 flex-1 flex-col overflow-x-hidden overflow-y-auto transition-[margin-left] duration-200 ${
            collapsed ? 'md:ml-16' : 'md:ml-[var(--sidebar-w)]'
          }`}
        >
          {uiDemo ? (
            <div className="flex items-center justify-center gap-3 border-b border-[var(--amber)]/20 bg-[var(--amber-soft)] px-4 py-2 text-center text-xs font-medium text-[var(--amber)]">
              Demo Mode — sample memory is active for this session.
              <button type="button" className="underline" onClick={() => setUiDemo(false)}>
                Dismiss
              </button>
            </div>
          ) : null}
          <TopBar
            displayName={displayName}
            role={role}
            avatarUrl={avatarUrl}
            onMenuClick={() => setOpen(true)}
          />
          <main className={isAssistantRoute ? 'flex-1 overflow-hidden' : 'flex-1 px-4 py-6 sm:px-6 lg:px-8'}>
            <div className={isAssistantRoute ? 'h-full' : 'mx-auto max-w-[1360px]'}>
              <PageTransition routeKey={pathname}>{children}</PageTransition>
            </div>
          </main>
          <CommandPalette role={role} />
          {!isAssistantRoute ? <AssistantWidget role={role} displayName={displayName} /> : null}
        </div>
      </div>
    </DashboardIdentityProvider>
  );
}

export default DashboardShell;
