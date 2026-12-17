/**
 * @file app/(dashboard)/reseller/account/page.tsx
 *
 * Reseller personal profile and account security.
 *
 * @module Dashboard
 */

'use client';

import { type FormEvent, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Camera, Check, Copy, KeyRound, ShieldAlert } from 'lucide-react';
import { AccountStudio } from '@/components/account/AccountStudio';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { PageHeader } from '@/components/ui/page-header';
import { copyToClipboard } from '@/lib/clipboard';
import { API_ROUTES } from '@/lib/navigation';

type ProfilePayload = {
  readonly id: string;
  readonly displayName: string;
  readonly email: string;
  readonly role: string;
  readonly status: string;
  readonly avatarUrl: string | null;
  readonly createdAt: string;
};

function initials(name: string): string {
  const parts = name.trim().split(/\s+/);
  return `${parts[0]?.[0] ?? 'R'}${parts.length > 1 ? parts[parts.length - 1]?.[0] ?? '' : ''}`.toUpperCase();
}

function memberSince(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString(undefined, { month: 'short', year: 'numeric' });
}

function joinedLong(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
}

export default function ResellerAccountPage(): JSX.Element {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [profile, setProfile] = useState<ProfilePayload | null>(null);
  const [displayName, setDisplayName] = useState('');
  const [preview, setPreview] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [savingName, setSavingName] = useState(false);
  const [savingPhoto, setSavingPhoto] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);
  const [copied, setCopied] = useState(false);
  const [nameSaved, setNameSaved] = useState(false);
  const [passwordSaved, setPasswordSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void fetch(API_ROUTES.resellerProfile)
      .then(async (response) => {
        const json = (await response.json()) as { success?: boolean; data?: ProfilePayload; error?: { message?: string } };
        if (!json.success || !json.data) {
          setError(json.error?.message ?? 'Unable to load your account');
          return;
        }
        setProfile(json.data);
        setDisplayName(json.data.displayName);
      })
      .catch(() => setError('Unable to load your account'));
  }, []);

  function onPickFile(next: File | null): void {
    if (!next) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(next.type)) {
      toast.error('Use a JPG, PNG, or WebP image');
      return;
    }
    if (next.size > 2 * 1024 * 1024) {
      toast.error('Image must be 2MB or smaller');
      return;
    }
    setFile(next);
    const reader = new FileReader();
    reader.onload = () => setPreview(typeof reader.result === 'string' ? reader.result : null);
    reader.readAsDataURL(next);
  }

  async function saveName(event: FormEvent): Promise<void> {
    event.preventDefault();
    if (displayName.trim().length < 2) {
      toast.error('Enter your name');
      return;
    }
    setSavingName(true);
    try {
      const response = await fetch(API_ROUTES.resellerProfile, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ displayName: displayName.trim() }),
      });
      const json = (await response.json()) as { success?: boolean; error?: { message?: string } };
      if (!response.ok || !json.success) {
        toast.error(json.error?.message ?? 'Unable to save your name');
        return;
      }
      setNameSaved(true);
      toast.success('Name saved');
      router.refresh();
    } catch {
      toast.error('Unable to save your name');
    } finally {
      setSavingName(false);
    }
  }

  async function savePhoto(): Promise<void> {
    if (!file) return;
    setSavingPhoto(true);
    try {
      const body = new FormData();
      body.set('file', file);
      const response = await fetch(API_ROUTES.resellerProfileAvatar, { method: 'POST', body });
      const json = (await response.json()) as { success?: boolean; data?: { avatarUrl?: string | null }; error?: { message?: string } };
      if (!response.ok || !json.success) {
        toast.error(json.error?.message ?? 'Unable to upload photo');
        return;
      }
      setProfile((current) => (current ? { ...current, avatarUrl: json.data?.avatarUrl ?? current.avatarUrl } : current));
      setFile(null);
      setPreview(null);
      toast.success('Photo updated');
      router.refresh();
    } catch {
      toast.error('Unable to upload photo');
    } finally {
      setSavingPhoto(false);
    }
  }

  async function savePassword(event: FormEvent): Promise<void> {
    event.preventDefault();
    if (newPassword !== confirmPassword) {
      toast.error('New passwords do not match');
      return;
    }
    setSavingPassword(true);
    try {
      const response = await fetch(API_ROUTES.resellerProfilePassword, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword, newPassword, confirmPassword }),
      });
      const json = (await response.json()) as { success?: boolean; error?: { message?: string } };
      if (!response.ok || !json.success) {
        toast.error(json.error?.message ?? 'Unable to update password');
        return;
      }
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPasswordSaved(true);
      toast.success('Password updated');
    } catch {
      toast.error('Unable to update password');
    } finally {
      setSavingPassword(false);
    }
  }

  async function copyId(): Promise<void> {
    if (!profile) return;
    const ok = await copyToClipboard(profile.id);
    setCopied(ok);
    if (ok) toast.success('Reseller ID copied');
  }

  const shownAvatar = preview ?? profile?.avatarUrl ?? null;
  const shortId = profile ? `${profile.id.slice(0, 8)}…${profile.id.slice(-4)}` : '';

  return (
    <div className="space-y-6">
      <PageHeader title="Account & Profile" description="Manage your personal profile, avatar, and sign-in security" />
      {error ? (
        <p className="rounded-[var(--r-md)] border border-[var(--red)]/25 bg-[var(--red-soft)] px-4 py-3 text-sm text-[var(--red)]">
          {error}
        </p>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <div className="flex flex-col items-center border-b border-[var(--border)] pb-5 text-center">
            <button
              type="button"
              className="group relative flex h-20 w-20 cursor-pointer items-center justify-center overflow-hidden rounded-full border border-[var(--border)] bg-[var(--accent-surface)] text-xl font-semibold text-[var(--accent)]"
              aria-label="Change photo"
              onClick={() => fileRef.current?.click()}
              onDragOver={(event) => event.preventDefault()}
              onDrop={(event) => {
                event.preventDefault();
                onPickFile(event.dataTransfer.files[0] ?? null);
              }}
            >
              {shownAvatar ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={shownAvatar} alt="" className="h-full w-full object-cover" />
              ) : (
                initials(displayName || 'Reseller')
              )}
              <span className="absolute inset-0 flex items-center justify-center bg-black/40 text-white opacity-0 transition-opacity group-hover:opacity-100">
                <Camera size={16} aria-hidden="true" />
              </span>
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="sr-only"
              onChange={(event) => onPickFile(event.target.files?.[0] ?? null)}
            />
            <button type="button" className="mt-2.5 cursor-pointer text-xs font-medium text-[var(--accent)] hover:underline" onClick={() => fileRef.current?.click()}>
              Upload Avatar (JPG, PNG, WebP)
            </button>
            {file ? (
              <button
                type="button"
                className="ab-btn-primary mt-2 h-8 text-xs"
                disabled={savingPhoto}
                onClick={() => void savePhoto()}
              >
                {savingPhoto ? 'Uploading…' : 'Save Photo'}
              </button>
            ) : null}
          </div>

          <form className="mt-5 space-y-4" onSubmit={(event) => void saveName(event)}>
            <label className="block text-xs font-medium text-[var(--text-2)]" htmlFor="account-name">
              Display Name
              <div className="mt-1.5 flex gap-2">
                <input
                  id="account-name"
                  className="ab-input flex-1"
                  value={displayName}
                  onChange={(event) => setDisplayName(event.target.value)}
                />
                <button
                  type="submit"
                  className="ab-btn-primary shrink-0"
                  disabled={savingName || displayName.trim().length < 2}
                >
                  {savingName ? 'Saving…' : 'Save'}
                </button>
              </div>
            </label>
            {nameSaved ? (
              <p className="inline-flex items-center gap-1 text-xs font-medium text-[var(--green)]">
                <Check size={13} aria-hidden="true" /> Profile name updated
              </p>
            ) : null}
            <dl className="grid gap-2 border-t border-[var(--border)] pt-4 text-xs">
              <div className="flex justify-between">
                <dt className="text-[var(--text-2)]">Email</dt>
                <dd className="font-medium text-[var(--text-0)]">{profile?.email || '—'}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[var(--text-2)]">Member since</dt>
                <dd className="text-[var(--text-0)]">{profile ? memberSince(profile.createdAt) : '—'}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[var(--text-2)]">Role</dt>
                <dd className="font-medium text-[var(--text-0)]">Reseller</dd>
              </div>
            </dl>
          </form>
        </Card>

        <div className="space-y-6">
          <Card>
            <div className="flex items-center gap-2 border-b border-[var(--border)] pb-3">
              <KeyRound size={15} className="text-[var(--accent)]" aria-hidden="true" />
              <h2 className="text-sm font-semibold text-[var(--text-0)]">Password &amp; Security</h2>
            </div>
            <form className="mt-4 space-y-3" onSubmit={(event) => void savePassword(event)}>
              <label className="block text-xs font-medium text-[var(--text-2)]" htmlFor="current-password">
                Current password
                <input
                  id="current-password"
                  type="password"
                  autoComplete="current-password"
                  className="ab-input mt-1.5"
                  value={currentPassword}
                  onChange={(event) => setCurrentPassword(event.target.value)}
                />
              </label>
              <label className="block text-xs font-medium text-[var(--text-2)]" htmlFor="new-password">
                New password
                <input
                  id="new-password"
                  type="password"
                  autoComplete="new-password"
                  className="ab-input mt-1.5"
                  value={newPassword}
                  onChange={(event) => setNewPassword(event.target.value)}
                />
                <span className="mt-2 block h-1 overflow-hidden rounded-full bg-[var(--bg-raised)]">
                  <span
                    className="block h-full bg-[var(--accent)] transition-all"
                    style={{ width: `${Math.min(100, newPassword.length * 12)}%` }}
                  />
                </span>
              </label>
              <label className="block text-xs font-medium text-[var(--text-2)]" htmlFor="confirm-password">
                Confirm new password
                <input
                  id="confirm-password"
                  type="password"
                  autoComplete="new-password"
                  className="ab-input mt-1.5"
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                />
              </label>
              <button
                type="submit"
                className="ab-btn-primary"
                disabled={savingPassword || !currentPassword || newPassword.length < 8 || !confirmPassword}
              >
                {savingPassword ? 'Updating…' : 'Update Password'}
              </button>
              {passwordSaved ? (
                <p className="inline-flex items-center gap-1 text-xs font-medium text-[var(--green)]">
                  <Check size={13} aria-hidden="true" /> Password updated
                </p>
              ) : null}
            </form>
          </Card>

          <Card>
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[var(--text-0)]">Account Status</h2>
              <Badge variant={profile?.status === 'suspended' ? 'danger' : 'success'} dot>
                {profile?.status === 'suspended' ? 'Suspended' : 'Active'}
              </Badge>
            </div>
            <dl className="mt-3 space-y-2 text-xs">
              <div className="flex justify-between">
                <dt className="text-[var(--text-2)]">Joined</dt>
                <dd className="text-[var(--text-0)]">{profile ? joinedLong(profile.createdAt) : '—'}</dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-[var(--text-2)]">Reseller ID</dt>
                <dd className="flex items-center gap-2">
                  <code className="font-mono text-[var(--text-0)]">{shortId}</code>
                  <button
                    type="button"
                    className="inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-[var(--accent)] hover:underline"
                    aria-label="Copy reseller ID"
                    onClick={() => void copyId()}
                  >
                    {copied ? <Check size={12} /> : <Copy size={12} />}
                  </button>
                </dd>
              </div>
            </dl>
          </Card>

          <Card className="border-[var(--red)]/25">
            <div className="flex items-center gap-2 text-[var(--red)]">
              <ShieldAlert size={15} aria-hidden="true" />
              <h2 className="text-sm font-semibold">Request Account Deletion</h2>
            </div>
            <p className="mt-1.5 text-xs text-[var(--text-2)]">
              Submit a deletion request to the platform owner. Your store remains active until reviewed.
            </p>
            <button
              type="button"
              className="mt-3 inline-flex h-8 cursor-pointer items-center rounded-[var(--r-md)] border border-[var(--red)]/25 bg-[var(--red-soft)] px-3 text-xs font-medium text-[var(--red)] hover:bg-[var(--red)]/15"
              onClick={() => {
                const ok = window.confirm('Send a deletion request to the store owner? Your account stays active until they review it.');
                if (!ok) return;
                void fetch(API_ROUTES.resellerProfileDeletion, { method: 'POST' }).then(async (response) => {
                  const json = (await response.json()) as { success?: boolean };
                  if (json.success) {
                    toast.success('Deletion request sent to the owner');
                  } else {
                    toast.error('Unable to send the request');
                  }
                });
              }}
            >
              Request Deletion
            </button>
          </Card>
        </div>
      </div>

      <AccountStudio />
    </div>
  );
}
