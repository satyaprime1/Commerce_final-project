'use client';

import { ShieldAlert } from 'lucide-react';
import { ROUTES } from '@/lib/navigation';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { createBrowserSupabaseClient } from '@/lib/supabase/client';

export default function SuspendedPage(): JSX.Element {
  async function signOut(): Promise<void> {
    await fetch('/api/auth/logout', { method: 'POST' });
    const supabase = createBrowserSupabaseClient();
    await supabase.auth.signOut();
    window.location.assign(ROUTES.login);
  }

  return (
    <main className="login-stage">
      <div className="absolute right-6 top-6 z-10">
        <ThemeToggle />
      </div>
      <div className="login-card relative z-10 max-w-md text-center">
        <span className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-[var(--red-soft)] text-[var(--red)]">
          <ShieldAlert size={20} aria-hidden="true" />
        </span>
        <h1 className="text-xl font-semibold text-[var(--text-0)]">Account Suspended</h1>
        <p className="mt-2.5 text-sm leading-6 text-[var(--text-2)]">
          This reseller account is not currently active. Contact the store owner if you believe this is an error.
        </p>
        <button type="button" onClick={() => void signOut()} className="login-google mt-6">
          Sign out
        </button>
      </div>
    </main>
  );
}
