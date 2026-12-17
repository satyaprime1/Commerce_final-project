/**
 * @file components/ui/CommandPalette.tsx
 *
 * Cmd/Ctrl+K command palette for fast workspace navigation.
 *
 * @module Components
 */

'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight, Search } from 'lucide-react';
import { ROUTES } from '@/lib/navigation';
import type { UserRole } from '@/modules/identity/types';

type Command = {
  readonly label: string;
  readonly group: string;
  readonly href: string;
};

const OWNER_COMMANDS: ReadonlyArray<Command> = [
  { label: 'Overview', group: 'Workspace', href: ROUTES.owner.home },
  { label: 'Hexa AI Assistant', group: 'Workspace', href: ROUTES.owner.assistant },
  { label: 'Intelligence Control Tower', group: 'Workspace', href: ROUTES.owner.intelligence },
  { label: 'Orders', group: 'Commerce', href: ROUTES.owner.orders },
  { label: 'Products', group: 'Commerce', href: ROUTES.owner.products },
  { label: 'New Product', group: 'Commerce', href: ROUTES.owner.productNew },
  { label: 'Stores & Resellers', group: 'Commerce', href: ROUTES.owner.resellers },
  { label: 'Invite Reseller', group: 'Commerce', href: ROUTES.owner.resellersInvite },
  { label: 'Wallets', group: 'Commerce', href: ROUTES.owner.wallets },
  { label: 'Payments Monitor', group: 'Operations', href: ROUTES.owner.payments },
  { label: 'Deposit Tokens', group: 'Operations', href: ROUTES.owner.tokens },
  { label: 'Suppliers', group: 'Operations', href: ROUTES.owner.supplier },
  { label: 'Fulfillment Queue', group: 'Operations', href: ROUTES.owner.fulfillment },
  { label: 'Bots', group: 'Operations', href: ROUTES.owner.bots },
  { label: 'Launch Readiness', group: 'Operations', href: ROUTES.owner.launch },
  { label: 'Settings', group: 'System', href: ROUTES.owner.settings },
];

const RESELLER_COMMANDS: ReadonlyArray<Command> = [
  { label: 'Overview', group: 'Workspace', href: ROUTES.reseller.home },
  { label: 'Hexa AI Assistant', group: 'Workspace', href: ROUTES.reseller.assistant },
  { label: 'Customer Intelligence', group: 'Workspace', href: ROUTES.reseller.intelligence },
  { label: 'Orders', group: 'Store', href: ROUTES.reseller.orders },
  { label: 'Products & Pricing', group: 'Store', href: ROUTES.reseller.products },
  { label: 'Customers & Wallets', group: 'Store', href: ROUTES.reseller.customers },
  { label: 'Wallet & Deposits', group: 'Store', href: ROUTES.reseller.deposits },
  { label: 'Deliveries', group: 'Operations', href: ROUTES.reseller.deliveries },
  { label: 'Billing', group: 'Operations', href: ROUTES.reseller.bills },
  { label: 'Telegram Bot', group: 'Operations', href: ROUTES.reseller.bot },
  { label: 'Store Settings', group: 'System', href: ROUTES.reseller.settings },
  { label: 'Developer API', group: 'System', href: ROUTES.reseller.settingsApiKeys },
  { label: 'Account', group: 'System', href: ROUTES.reseller.account },
];

export function CommandPalette({ role }: { readonly role: UserRole }): JSX.Element | null {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const commands = role === 'owner' ? OWNER_COMMANDS : RESELLER_COMMANDS;

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) {
      return commands;
    }
    return commands.filter(
      (item) => item.label.toLowerCase().includes(needle) || item.group.toLowerCase().includes(needle),
    );
  }, [commands, query]);

  useEffect(() => {
    function onKey(event: KeyboardEvent): void {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setOpen((current) => !current);
        setQuery('');
        setActive(0);
      }
      if (event.key === 'Escape') {
        setOpen(false);
      }
    }
    function onOpen(): void {
      setOpen(true);
      setQuery('');
      setActive(0);
    }
    window.addEventListener('keydown', onKey);
    window.addEventListener('ab:command', onOpen);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('ab:command', onOpen);
    };
  }, []);

  if (!open) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-[80] flex items-start justify-center bg-black/35 p-4 pt-[14vh] backdrop-blur-[2px]"
      onClick={() => setOpen(false)}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Command palette"
        className="w-full max-w-lg overflow-hidden rounded-[var(--r-xl)] border border-[var(--border)] bg-[var(--bg-card)] shadow-[var(--shadow-lg)]"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-center gap-2.5 border-b border-[var(--border)] px-4">
          <Search size={16} className="shrink-0 text-[var(--text-3)]" aria-hidden="true" />
          <input
            autoFocus
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setActive(0);
            }}
            onKeyDown={(event) => {
              if (event.key === 'ArrowDown') {
                event.preventDefault();
                setActive((current) => Math.min(filtered.length - 1, current + 1));
              }
              if (event.key === 'ArrowUp') {
                event.preventDefault();
                setActive((current) => Math.max(0, current - 1));
              }
              if (event.key === 'Enter') {
                const item = filtered[active];
                if (item) {
                  setOpen(false);
                  router.push(item.href);
                }
              }
            }}
            placeholder="Jump to a page or tool…"
            className="h-12 w-full bg-transparent text-sm text-[var(--text-0)] placeholder:text-[var(--text-3)] outline-none"
            aria-label="Command search"
          />
          <kbd className="rounded border border-[var(--border)] bg-[var(--bg-raised)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-3)]">
            ESC
          </kbd>
        </div>
        <ul className="max-h-72 overflow-y-auto p-1.5">
          {filtered.length === 0 ? (
            <li className="px-3 py-8 text-center text-sm text-[var(--text-3)]">No matching pages found</li>
          ) : (
            filtered.map((item, index) => (
              <li key={item.href}>
                <button
                  type="button"
                  className={`flex w-full cursor-pointer items-center justify-between rounded-[var(--r-md)] px-3 py-2 text-left text-sm ${
                    index === active
                      ? 'bg-[var(--accent-surface)] font-medium text-[var(--accent)]'
                      : 'text-[var(--text-1)] hover:bg-[var(--bg-raised)]'
                  }`}
                  onMouseEnter={() => setActive(index)}
                  onClick={() => {
                    setOpen(false);
                    router.push(item.href);
                  }}
                >
                  <span>{item.label}</span>
                  <span className="flex items-center gap-2 text-xs text-[var(--text-3)]">
                    {item.group}
                    {index === active ? <ArrowRight size={13} aria-hidden="true" /> : null}
                  </span>
                </button>
              </li>
            ))
          )}
        </ul>
      </div>
    </div>
  );
}
