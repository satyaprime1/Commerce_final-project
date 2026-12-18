'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Clock } from 'lucide-react';
import { ROUTES } from '@/lib/navigation';
import { createBrowserSupabaseClient } from '@/lib/supabase/client';

type PendingWaitProps = {
  readonly supportContact: string | null;
};

export function PendingWait({ supportContact }: PendingWaitProps): JSX.Element {
  const router = useRouter();
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function check(): Promise<void> {
      setChecking(true);
      try {
        const supabase = createBrowserSupabaseClient();
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (user === null) {
          router.replace(ROUTES.login);
          return;
        }
        const { data } = await supabase.from('profiles').select('status, onboarding_completed').eq('id', user.id).maybeSingle();
        const row = data as { status?: string; onboarding_completed?: boolean } | null;
        if (cancelled || row === null) return;
        if (row.status === 'active') {
          router.replace(row.onboarding_completed === true ? ROUTES.reseller.home : ROUTES.onboarding);
        }
        if (row.status === 'suspended') {
          router.replace(ROUTES.suspended);
        }
      } finally {
        if (!cancelled) setChecking(false);
      }
    }

    void check();
    const timer = window.setInterval(() => void check(), 30_000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [router]);

  async function signOut(): Promise<void> {
    await fetch('/api/auth/logout', { method: 'POST' });
    const supabase = createBrowserSupabaseClient();
    await supabase.auth.signOut();
    window.location.assign(ROUTES.login);
  }

  const contact = supportContact?.trim() ?? '';

  return (
    <div className="login-card relative z-10 max-w-md text-center">
      <span className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-[var(--amber-soft)] text-[var(--amber)]">
        <Clock size={20} aria-hidden="true" />
      </span>
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--accent)]">Hexo Elite Commerce</p>
      <h1 className="mt-2 text-xl font-semibold text-[var(--text-0)]">Account Pending Approval</h1>
      <p className="mt-2.5 text-sm leading-6 text-[var(--text-2)]">
        The store owner will review and activate your account. You will receive access automatically once approved.
      </p>
      <p className="mt-4 text-xs text-[var(--text-3)]" aria-live="polite">
        {checking ? 'Checking status…' : 'Status refreshes automatically every 30 seconds.'}
      </p>
      {contact.length > 0 ? (
        <a
          href={
            contact.startsWith('http') || contact.includes('@')
              ? contact.includes('@') && !contact.startsWith('mailto:')
                ? `mailto:${contact}`
                : contact
              : contact
          }
          className="mt-3 inline-flex items-center text-xs font-medium text-[var(--accent)] hover:underline"
        >
          Contact support
        </a>
      ) : null}
      <button type="button" onClick={() => void signOut()} className="login-google mt-6">
        Sign out
      </button>
    </div>
  );
}
