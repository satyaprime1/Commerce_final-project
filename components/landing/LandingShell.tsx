/**
 * @file components/landing/LandingShell.tsx
 *
 * Lenis landing scroll wrapper. Keeps the native system cursor.
 */

'use client';

import { useEffect, type ReactNode } from 'react';
import { startLandingScroll } from '@/lib/landing-scroll';

type LandingShellProps = {
  readonly children: ReactNode;
};

export function LandingShell({ children }: LandingShellProps): JSX.Element {
  useEffect(() => {
    document.body.classList.add('ab-landing-active');
    const stop = startLandingScroll();
    return () => {
      document.body.classList.remove('ab-landing-active');
      stop();
    };
  }, []);

  return (
    <div className="ab-landing">
      <a className="skip-link" href="#content">
        Skip to content
      </a>
      {children}
    </div>
  );
}
