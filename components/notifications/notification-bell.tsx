/**
 * @file components/notifications/notification-bell.tsx
 *
 * Header bell with an unread count and filterable dropdown.
 *
 * @module Components
 */

'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { Bell, Inbox } from 'lucide-react';
import { SCALE_IN } from '@/lib/animations';
import type { NotificationItem } from '@/modules/notifications';
import type { UserRole } from '@/modules/identity/types';

type NotificationBellProps = {
  readonly role: UserRole;
};

const TABS = ['all', 'unread', 'orders', 'wallet', 'system'] as const;

function destinationFor(item: NotificationItem, role: UserRole): string {
  if (item.type.startsWith('order_') && typeof item.metadata.orderId === 'string') {
    return role === 'owner' ? `/owner/orders/${item.metadata.orderId}` : `/reseller/orders/${item.metadata.orderId}`;
  }
  if (item.type.startsWith('wallet_') || item.type === 'balance_low') {
    return role === 'owner' ? '/owner/wallets' : '/reseller/wallet';
  }
  if (item.type === 'product_added') {
    return role === 'owner' ? '/owner/products' : '/reseller/products';
  }
  return role === 'owner' ? '/owner' : '/reseller';
}

function relative(iso: string): string {
  const delta = Date.now() - new Date(iso).getTime();
  const minutes = Math.max(1, Math.round(delta / 60000));
  if (minutes < 60) {
    return `${minutes}m ago`;
  }
  const hours = Math.round(minutes / 60);
  if (hours < 24) {
    return `${hours}h ago`;
  }
  return `${Math.round(hours / 24)}d ago`;
}

/**
 * Polls unread notifications every 30 seconds.
 */
export function NotificationBell({ role }: NotificationBellProps): JSX.Element {
  const router = useRouter();
  const rootRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<(typeof TABS)[number]>('all');
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [unread, setUnread] = useState(0);

  const load = useCallback(async (): Promise<void> => {
    try {
      const response = await fetch(`/api/notifications?filter=${tab}`);
      const json = (await response.json()) as { success?: boolean; data?: { items?: NotificationItem[]; unread?: number } };
      if (json.success && json.data) {
        setItems(json.data.items ?? []);
        setUnread(json.data.unread ?? 0);
      }
    } catch {
      // Ignore background polling errors.
    }
  }, [tab]);

  useEffect(() => {
    void load();
    const timer = window.setInterval(() => void load(), 30_000);
    return () => window.clearInterval(timer);
  }, [load]);

  useEffect(() => {
    function onDoc(event: MouseEvent): void {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, []);

  async function markAll(): Promise<void> {
    await fetch('/api/notifications/read-all', { method: 'PATCH' });
    await load();
  }

  async function openItem(item: NotificationItem): Promise<void> {
    await fetch(`/api/notifications/${item.id}/read`, { method: 'PATCH' });
    setOpen(false);
    router.push(destinationFor(item, role));
  }

  const badge = unread > 99 ? '99+' : String(unread);
  const inbox = role === 'owner' ? '/owner/notifications' : '/reseller/notifications';

  return (
    <div className="relative" ref={rootRef}>
      <button
        type="button"
        aria-label={unread > 0 ? `Notifications, ${badge} unread` : 'Notifications'}
        aria-expanded={open}
        className="relative flex h-9 w-9 cursor-pointer items-center justify-center rounded-[var(--r-md)] border border-[var(--border)] bg-[var(--bg-card)] text-[var(--text-2)] hover:bg-[var(--bg-raised)] hover:text-[var(--text-0)]"
        onClick={() => setOpen((current) => !current)}
      >
        <Bell size={16} aria-hidden="true" />
        {unread > 0 ? (
          <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--red)] px-1 text-[10px] font-semibold text-white">
            {badge}
          </span>
        ) : null}
      </button>
      <AnimatePresence>
        {open ? (
          <motion.div
            className="notification-panel"
            role="dialog"
            aria-label="Notifications"
            initial={SCALE_IN.initial}
            animate={SCALE_IN.animate}
            exit={SCALE_IN.exit}
            transition={SCALE_IN.transition}
          >
            <div className="flex items-center justify-between border-b border-[var(--border)] px-4 py-3">
              <p className="text-sm font-semibold text-[var(--text-0)]">Notifications</p>
              <button
                type="button"
                className="cursor-pointer text-xs font-medium text-[var(--accent)] hover:underline"
                onClick={() => void markAll()}
              >
                Mark all read
              </button>
            </div>
            <div className="flex gap-1 overflow-x-auto border-b border-[var(--border)] px-3 py-2" role="tablist">
              {TABS.map((item) => (
                <button
                  key={item}
                  type="button"
                  role="tab"
                  aria-selected={tab === item}
                  className={`cursor-pointer rounded-[var(--r-sm)] px-2.5 py-1 text-xs font-medium capitalize ${
                    tab === item
                      ? 'bg-[var(--accent-surface)] text-[var(--accent)]'
                      : 'text-[var(--text-2)] hover:bg-[var(--bg-raised)]'
                  }`}
                  onClick={() => setTab(item)}
                >
                  {item === 'unread' ? `Unread (${unread})` : item}
                </button>
              ))}
            </div>
            <ul className="max-h-80 divide-y divide-[var(--border)] overflow-y-auto">
              {items.length === 0 ? (
                <li className="px-4 py-10 text-center">
                  <span className="mx-auto mb-2.5 flex h-10 w-10 items-center justify-center rounded-[var(--r-md)] border border-[var(--border)] bg-[var(--bg-raised)] text-[var(--text-3)]">
                    <Inbox size={18} aria-hidden="true" />
                  </span>
                  <p className="text-sm font-medium text-[var(--text-0)]">No notifications</p>
                  <p className="mt-0.5 text-xs text-[var(--text-2)]">Order updates and wallet alerts appear here.</p>
                </li>
              ) : (
                items.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      className={`flex w-full cursor-pointer flex-col px-4 py-3 text-left transition-colors hover:bg-[var(--bg-raised)] ${
                        item.isRead ? '' : 'bg-[var(--accent-glow)]'
                      }`}
                      onClick={() => void openItem(item)}
                    >
                      <span className="flex items-center justify-between gap-2 text-xs font-medium text-[var(--text-0)]">
                        <span className="flex items-center gap-1.5">
                          {!item.isRead ? <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]" /> : null}
                          {item.title}
                        </span>
                        <span className="shrink-0 font-normal text-[var(--text-3)]">{relative(item.createdAt)}</span>
                      </span>
                      <span className="mt-1 text-xs text-[var(--text-2)]">{item.body}</span>
                    </button>
                  </li>
                ))
              )}
            </ul>
            <a
              className="block border-t border-[var(--border)] bg-[var(--bg-raised)]/50 px-4 py-2.5 text-center text-xs font-medium text-[var(--accent)] hover:bg-[var(--bg-raised)]"
              href={inbox}
            >
              View all notifications
            </a>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
