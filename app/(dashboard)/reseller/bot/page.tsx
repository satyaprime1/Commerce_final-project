/**
 * @file app/(dashboard)/reseller/bot/page.tsx
 *
 * Reseller Telegram bot connection management.
 *
 * @module Dashboard
 */

'use client';

import { type FormEvent, useCallback, useEffect, useState } from 'react';
import { AlertTriangle, Bot, Check, Copy, Lock, Unplug } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { PageHeader } from '@/components/ui/page-header';
import { SkeletonCard } from '@/components/ui/Skeleton';
import { API_ROUTES } from '@/lib/navigation';

type BotStatus = {
  readonly connected: boolean;
  readonly pending?: boolean;
  readonly username?: string;
  readonly telegramBotId?: string;
  readonly status?: 'connected' | 'disconnected' | 'error';
  readonly lastHealthAt?: string | null;
  readonly webhookUrl?: string;
  readonly customerCount?: number;
  readonly connectedAt?: string;
};

type PageError = {
  readonly code: string;
  readonly message: string;
};

type ApiErrorBody = {
  readonly success: boolean;
  readonly data?: BotStatus;
  readonly error?: { code?: string; message: string };
};

function toPageError(payload: ApiErrorBody['error'], fallbackCode: string, fallbackMessage: string): PageError {
  return {
    code: payload?.code ?? fallbackCode,
    message: payload?.message ?? fallbackMessage,
  };
}

function WebhookUrlNotPublicWarning(): JSX.Element {
  return (
    <div className="rounded-[var(--r-lg)] border border-[var(--amber)]/30 bg-[var(--amber-soft)] p-4">
      <div className="flex items-start gap-3">
        <AlertTriangle size={18} className="mt-0.5 shrink-0 text-[var(--amber)]" aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-[var(--amber)]">Public HTTPS URL required</p>
          <p className="mt-1 text-xs text-[var(--text-1)]">
            Telegram requires a public HTTPS webhook endpoint. Start a tunnel for local development:
          </p>
          <div className="mt-3 rounded-[var(--r-md)] border border-[var(--border)] bg-[var(--bg-card)] p-3 font-mono text-xs text-[var(--text-0)]">
            <p className="text-[var(--text-3)]"># In a new terminal:</p>
            <p>npm run tunnel</p>
            <p className="mt-2 text-[var(--text-3)]"># Then restart:</p>
            <p>npm run dev</p>
          </div>
        </div>
      </div>
    </div>
  );
}

function BotConnectInstructions(): JSX.Element {
  return (
    <div className="rounded-[var(--r-md)] border border-[var(--border)] bg-[var(--bg-raised)] p-4">
      <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-2)]">Setup Steps</h3>
      <ol className="mt-3 space-y-2 text-xs text-[var(--text-1)]">
        <li className="flex gap-2">
          <span className="font-mono font-semibold text-[var(--accent)]">1.</span>
          Open Telegram and message <code className="font-mono font-semibold">@BotFather</code>
        </li>
        <li className="flex gap-2">
          <span className="font-mono font-semibold text-[var(--accent)]">2.</span>
          Send <code className="font-mono font-semibold">/newbot</code> and follow the prompts
        </li>
        <li className="flex gap-2">
          <span className="font-mono font-semibold text-[var(--accent)]">3.</span>
          Copy the HTTP API token (looks like <code className="font-mono">123456:ABC…</code>)
        </li>
        <li className="flex gap-2">
          <span className="font-mono font-semibold text-[var(--accent)]">4.</span>
          For local testing, run <code className="font-mono">npm run tunnel</code> first
        </li>
        <li className="flex gap-2">
          <span className="font-mono font-semibold text-[var(--accent)]">5.</span>
          Paste the token below and click Connect Bot
        </li>
      </ol>
    </div>
  );
}

export default function ResellerBotPage(): JSX.Element {
  const [status, setStatus] = useState<BotStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<PageError | null>(null);
  const [token, setToken] = useState('');
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);

  const load = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(API_ROUTES.botsStatus);
      const json = (await response.json()) as ApiErrorBody;
      if (!json.success || !json.data) {
        setError(toPageError(json.error, 'BOT_STATUS_FAILED', 'Unable to load bot status'));
        setStatus(null);
        return;
      }
      setStatus(json.data);
    } catch {
      setError({ code: 'BOT_STATUS_FAILED', message: 'Unable to load bot status' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function connect(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const response = await fetch(API_ROUTES.botsConnect, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ botToken: token }),
      });
      const json = (await response.json()) as ApiErrorBody;
      setToken('');
      if (!json.success) {
        setError(toPageError(json.error, 'BOT_CONNECT_FAILED', 'Unable to connect bot'));
        return;
      }
      await load();
    } catch {
      setError({ code: 'BOT_CONNECT_FAILED', message: 'Unable to connect bot' });
    } finally {
      setSaving(false);
    }
  }

  async function disconnect(): Promise<void> {
    if (!window.confirm("This will stop your bot from working. Customers won't be able to place orders.")) {
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const response = await fetch(API_ROUTES.botsDisconnect, { method: 'POST' });
      const json = (await response.json()) as ApiErrorBody;
      if (!json.success) {
        setError(toPageError(json.error, 'BOT_DISCONNECT_FAILED', 'Unable to disconnect bot'));
        return;
      }
      await load();
    } catch {
      setError({ code: 'BOT_DISCONNECT_FAILED', message: 'Unable to disconnect bot' });
    } finally {
      setSaving(false);
    }
  }

  async function copyWebhook(): Promise<void> {
    if (!status?.webhookUrl) return;
    await navigator.clipboard.writeText(status.webhookUrl);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  }

  const connected = status?.connected === true && status.pending !== true;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Telegram Bot"
        description="Connect your Telegram bot so buyers can browse products and purchase with Hexa AI memory"
      />

      {error?.code === 'WEBHOOK_URL_NOT_PUBLIC' ? (
        <WebhookUrlNotPublicWarning />
      ) : error ? (
        <p className="rounded-[var(--r-md)] border border-[var(--red)]/25 bg-[var(--red-soft)] px-4 py-3 text-sm text-[var(--red)]">
          {error.message}
        </p>
      ) : null}

      {loading || status === null ? (
        <SkeletonCard className="h-64" />
      ) : status.pending ? (
        <Card className="border-[var(--amber)]/30 bg-[var(--amber-soft)]">
          <h2 className="text-base font-semibold text-[var(--amber)]">Account Pending Activation</h2>
          <p className="mt-1 text-sm text-[var(--text-1)]">
            Your reseller store must be activated by the platform owner before connecting a Telegram bot.
          </p>
        </Card>
      ) : connected ? (
        <Card className="max-w-2xl space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-4">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-[var(--r-md)] bg-[var(--green-soft)] text-[var(--green)]">
                <Bot size={20} aria-hidden="true" />
              </span>
              <div>
                <p className="font-mono text-base font-semibold text-[var(--text-0)]">@{status.username}</p>
                <p className="font-mono text-xs text-[var(--text-2)]">Bot ID {status.telegramBotId}</p>
              </div>
            </div>
            <Badge
              variant={status.status === 'error' ? 'danger' : 'success'}
              dot
            >
              {status.status ?? 'connected'}
            </Badge>
          </div>

          <dl className="grid gap-4 sm:grid-cols-2">
            <div>
              <dt className="text-xs font-medium text-[var(--text-3)]">Last Health Check</dt>
              <dd className="mt-1 text-sm text-[var(--text-0)]">
                {status.lastHealthAt ? new Date(status.lastHealthAt).toLocaleString() : 'Not checked yet'}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-[var(--text-3)]">Registered Customers</dt>
              <dd className="mt-1 font-mono text-sm font-semibold text-[var(--text-0)]">{status.customerCount ?? 0}</dd>
            </div>
          </dl>

          <label className="flex flex-col gap-1.5 text-xs font-medium text-[var(--text-2)]">
            Webhook URL
            <div className="flex gap-2">
              <input readOnly value={status.webhookUrl ?? ''} className="ab-input flex-1 bg-[var(--bg-raised)] font-mono text-xs" />
              <button type="button" onClick={() => void copyWebhook()} className="ab-btn-secondary h-9 text-xs">
                {copied ? <><Check size={13} className="text-[var(--green)]" /> Copied</> : <><Copy size={13} /> Copy</>}
              </button>
            </div>
          </label>

          <div className="border-t border-[var(--border)] pt-4">
            <button
              type="button"
              disabled={saving}
              onClick={() => void disconnect()}
              className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-[var(--r-md)] border border-[var(--red)]/25 bg-[var(--red-soft)] px-4 text-xs font-medium text-[var(--red)] hover:bg-[var(--red)]/15 disabled:opacity-50"
            >
              <Unplug size={14} aria-hidden="true" />
              Disconnect Bot
            </button>
          </div>
        </Card>
      ) : (
        <Card className="max-w-2xl space-y-5">
          <div>
            <h2 className="text-base font-semibold text-[var(--text-0)]">Connect your Telegram bot</h2>
            <p className="mt-1 text-xs text-[var(--text-2)]">Link a BotFather token to launch your storefront.</p>
          </div>
          <BotConnectInstructions />
          <form onSubmit={(event) => void connect(event)} className="space-y-4">
            <label className="flex flex-col gap-1.5 text-xs font-medium text-[var(--text-2)]">
              BotFather Token
              <input
                required
                type="password"
                autoComplete="off"
                value={token}
                onChange={(event) => setToken(event.target.value)}
                placeholder="123456789:AAF…"
                className="ab-input font-mono"
              />
            </label>
            <p className="flex items-center gap-1.5 text-xs text-[var(--text-2)]">
              <Lock size={12} className="text-[var(--accent)]" aria-hidden="true" />
              Tokens are encrypted with AES-256-GCM at rest and never exposed in the browser.
            </p>
            <button type="submit" disabled={saving || token.length === 0} className="ab-btn-primary">
              <Bot size={15} aria-hidden="true" />
              {saving ? 'Connecting…' : 'Connect Bot'}
            </button>
          </form>
        </Card>
      )}
    </div>
  );
}
