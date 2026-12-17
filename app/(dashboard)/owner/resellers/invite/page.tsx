/**
 * @file app/(dashboard)/owner/resellers/invite/page.tsx
 *
 * Owner form to create a reseller store invite link.
 *
 * @module Dashboard
 */

'use client';

import Link from 'next/link';
import { type FormEvent, useState } from 'react';
import { ArrowLeft, Check, Copy, Mail, Send } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { PageHeader } from '@/components/ui/page-header';
import { API_ROUTES, ROUTES } from '@/lib/navigation';

export default function InviteResellerPage(): JSX.Element {
  const [email, setEmail] = useState('');
  const [inviteUrl, setInviteUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setError(null);
    setInviteUrl(null);
    setCopied(false);
    setLoading(true);
    try {
      const response = await fetch(API_ROUTES.invitationsCreate, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const json = (await response.json()) as {
        success: boolean;
        data?: { inviteUrl: string };
        error?: { message: string };
      };
      if (!json.success || !json.data) {
        setError(json.error?.message ?? 'Unable to create invite');
        return;
      }
      setInviteUrl(json.data.inviteUrl);
    } catch {
      setError('Unable to create invite');
    } finally {
      setLoading(false);
    }
  }

  async function copyLink(): Promise<void> {
    if (!inviteUrl) return;
    await navigator.clipboard.writeText(inviteUrl);
    setCopied(true);
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Invite Reseller Store"
        description="Generate a 7-day onboarding link to provision a new isolated reseller storefront"
        actions={
          <Link href={ROUTES.owner.resellers} className="ab-btn-secondary">
            <ArrowLeft size={14} aria-hidden="true" /> Back to Stores
          </Link>
        }
      />

      <Card className="max-w-xl">
        <form onSubmit={(event) => void onSubmit(event)} className="space-y-4">
          <label className="flex flex-col gap-1.5 text-xs font-medium text-[var(--text-2)]">
            Reseller email address
            <div className="relative">
              <Mail size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-3)]" aria-hidden="true" />
              <input
                type="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="partner@store.com"
                className="ab-input pl-9"
              />
            </div>
          </label>
          {error ? (
            <p className="rounded-[var(--r-md)] border border-[var(--red)]/25 bg-[var(--red-soft)] px-3 py-2 text-xs text-[var(--red)]">
              {error}
            </p>
          ) : null}
          <button type="submit" disabled={loading} className="ab-btn-primary">
            <Send size={14} aria-hidden="true" />
            {loading ? 'Generating…' : 'Generate Invite Link'}
          </button>
        </form>

        {inviteUrl ? (
          <div className="mt-6 rounded-[var(--r-md)] border border-[var(--border)] bg-[var(--bg-raised)] p-4">
            <p className="text-xs font-medium text-[var(--text-0)]">
              Invite link ready — share directly with the reseller
            </p>
            <p className="mt-2 break-all rounded-[var(--r-sm)] border border-[var(--border)] bg-[var(--bg-card)] px-3 py-2 font-mono text-xs text-[var(--text-0)]">
              {inviteUrl}
            </p>
            <div className="mt-3 flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[var(--amber)]">Expires in 7 days</span>
              <button type="button" onClick={() => void copyLink()} className="ab-btn-secondary h-8 text-xs">
                {copied ? <><Check size={13} className="text-[var(--green)]" /> Copied</> : <><Copy size={13} /> Copy Link</>}
              </button>
            </div>
          </div>
        ) : null}
      </Card>
    </div>
  );
}
