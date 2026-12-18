/**
 * @file components/auth/auth-chrome.tsx
 *
 * Shared visual shell for login and onboarding. Light-first SaaS styling.
 *
 * @module Components
 */

import type { ReactNode } from 'react';
import { AnimatedCrown } from '@/components/ui/animated-crown';
import { ThemeToggle } from '@/components/ui/ThemeToggle';

export const glassCardClass =
  'auth-glass relative z-10 w-full max-w-[420px] rounded-[var(--r-xl)] border p-8';

export const fieldClass =
  'ab-input h-10';

export const submitClass =
  'ab-btn-primary h-10 w-full';

export const googleClass =
  'auth-google-btn inline-flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-[var(--r-md)] border text-sm font-medium text-foreground transition-colors disabled:cursor-not-allowed disabled:opacity-60';

export const quoteClass = 'text-3xl font-semibold tracking-tight leading-tight text-foreground sm:text-4xl';

export const headingClass = 'auth-heading text-xl font-semibold tracking-tight';

type AuthLeftPanelProps = {
  readonly children: ReactNode;
};

/**
 * Brand showcase panel for authentication and onboarding.
 */
export function AuthLeftPanel({ children }: AuthLeftPanelProps): JSX.Element {
  return (
    <aside className="relative hidden w-full shrink-0 flex-col items-center justify-center overflow-hidden border-r border-[var(--border)] bg-gradient-to-br from-[var(--auth-panel-from)] via-[var(--auth-panel-via)] to-[var(--auth-panel-to)] px-14 py-12 lg:flex lg:h-full lg:w-[52%] lg:basis-[52%]">
      <div className="relative z-10 flex w-full max-w-lg flex-col items-center text-center">
        <AnimatedCrown size={76} float={false} />
        <p className="auth-wordmark mt-3 text-xs font-semibold uppercase tracking-[0.26em]">
          HEXO ELITE COMMERCE
        </p>
        {children}
      </div>
    </aside>
  );
}

type AuthRightPanelProps = {
  readonly children: ReactNode;
};

/**
 * Form column for authentication and onboarding.
 */
export function AuthRightPanel({ children }: AuthRightPanelProps): JSX.Element {
  return (
    <section className="relative flex w-full min-w-0 flex-1 overflow-y-auto bg-[var(--bg-page)] lg:h-full lg:w-[48%] lg:flex-none lg:basis-[48%]">
      <div className="absolute right-6 top-6 z-20">
        <ThemeToggle />
      </div>
      <div className="flex min-h-full w-full flex-col items-center justify-center px-6 py-16 sm:px-8">
        {children}
      </div>
    </section>
  );
}
