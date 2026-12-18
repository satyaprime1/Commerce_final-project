/**
 * @file components/ui/top-bar.tsx
 *
 * Clean dashboard top bar with breadcrumbs, command search, theme toggle, and notifications.
 *
 * @module Components
 */

'use client';

import { Menu, Search } from 'lucide-react';
import { usePathname } from 'next/navigation';
import { NotificationBell } from '@/components/notifications/notification-bell';
import { Breadcrumb, type BreadcrumbItem } from '@/components/ui/Breadcrumb';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import type { UserRole } from '@/modules/identity/types';
import { ROUTES } from '@/lib/navigation';

type TopBarProps = {
  readonly displayName: string;
  readonly role: UserRole;
  readonly avatarUrl?: string | null;
  readonly onMenuClick: () => void;
};

type TitleMeta = {
  readonly title: string;
  readonly section: string;
  readonly sectionHref?: string;
};

function metaForPath(pathname: string, role: UserRole): TitleMeta {
  const home = role === 'owner' ? ROUTES.owner.home : ROUTES.reseller.home;
  const map: ReadonlyArray<readonly [string, TitleMeta]> = [
    [ROUTES.owner.resellersInvite, { title: 'Invite Reseller', section: 'Stores & Resellers', sectionHref: ROUTES.owner.resellers }],
    [ROUTES.owner.resellers, { title: 'Stores & Resellers', section: 'Commerce' }],
    [ROUTES.owner.productNew, { title: 'New Product', section: 'Products', sectionHref: ROUTES.owner.products }],
    [ROUTES.owner.products, { title: 'Products', section: 'Commerce' }],
    [ROUTES.owner.orders, { title: 'Orders', section: 'Commerce' }],
    [ROUTES.owner.fulfillment, { title: 'Fulfillment', section: 'Operations' }],
    [ROUTES.owner.supplierConnect, { title: 'Connect Supplier', section: 'Suppliers', sectionHref: ROUTES.owner.supplier }],
    [ROUTES.owner.supplierOrders, { title: 'Fulfillment Queue', section: 'Suppliers', sectionHref: ROUTES.owner.supplier }],
    [ROUTES.owner.supplier, { title: 'Suppliers', section: 'Operations' }],
    [ROUTES.owner.payments, { title: 'Payments', section: 'Operations' }],
    [ROUTES.owner.tokens, { title: 'Tokens', section: 'Operations' }],
    [ROUTES.owner.wallets, { title: 'Wallets', section: 'Commerce' }],
    [ROUTES.owner.bots, { title: 'Bots', section: 'Operations' }],
    [ROUTES.owner.launch, { title: 'Launch Readiness', section: 'Operations' }],
    [ROUTES.owner.intelligence, { title: 'Intelligence Control Tower', section: 'Workspace' }],
    [ROUTES.owner.assistant, { title: 'Hexa AI', section: 'Workspace' }],
    [ROUTES.owner.settings, { title: 'Settings', section: 'System' }],
    [ROUTES.reseller.settingsApiKeys, { title: 'Developer API', section: 'Settings', sectionHref: ROUTES.reseller.settings }],
    [ROUTES.reseller.settingsWebhooks, { title: 'Webhooks', section: 'Settings', sectionHref: ROUTES.reseller.settings }],
    [ROUTES.reseller.assistant, { title: 'Hexa AI', section: 'Workspace' }],
    [ROUTES.reseller.intelligence, { title: 'Customer Intelligence', section: 'Workspace' }],
    [ROUTES.reseller.account, { title: 'Account', section: 'System' }],
    [ROUTES.reseller.settings, { title: 'Store Settings', section: 'System' }],
    [ROUTES.reseller.orders, { title: 'Orders', section: 'Store' }],
    [ROUTES.reseller.deliveries, { title: 'Deliveries', section: 'Operations' }],
    [ROUTES.reseller.walletHistory, { title: 'Ledger History', section: 'Wallet & Deposits', sectionHref: ROUTES.reseller.deposits }],
    [ROUTES.reseller.deposits, { title: 'Wallet & Deposits', section: 'Store' }],
    [ROUTES.reseller.customers, { title: 'Customers', section: 'Store' }],
    [ROUTES.reseller.products, { title: 'Products & Pricing', section: 'Store' }],
    [ROUTES.reseller.bills, { title: 'Billing', section: 'Operations' }],
    [ROUTES.reseller.bot, { title: 'Telegram Bot', section: 'Operations' }],
    [home, { title: 'Overview', section: 'Workspace' }],
  ];
  const match = map.find(([href]) => pathname === href || pathname.startsWith(`${href}/`));
  return match?.[1] ?? { title: 'Overview', section: 'Workspace' };
}

function initialsFromName(displayName: string): string {
  const parts = displayName.trim().split(/\s+/);
  const first = parts[0]?.[0] ?? 'A';
  const second = parts.length > 1 ? parts[parts.length - 1]?.[0] ?? '' : '';
  return `${first}${second}`.toUpperCase();
}

export function TopBar({ displayName, role, avatarUrl = null, onMenuClick }: TopBarProps): JSX.Element {
  const pathname = usePathname();
  const meta = metaForPath(pathname, role);
  const home = role === 'owner' ? ROUTES.owner.home : ROUTES.reseller.home;

  const crumbs: BreadcrumbItem[] = [
    { label: 'Hexo Elite Commerce', href: home },
    meta.sectionHref ? { label: meta.section, href: meta.sectionHref } : { label: meta.section },
    { label: meta.title },
  ];

  return (
    <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between gap-4 border-b border-[var(--border)] bg-[var(--bg-card)]/95 px-4 backdrop-blur-sm sm:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onMenuClick}
          className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-[var(--r-md)] border border-[var(--border)] bg-[var(--bg-card)] text-[var(--text-1)] hover:bg-[var(--bg-raised)] md:hidden"
          aria-label="Open navigation"
        >
          <Menu size={16} aria-hidden="true" />
        </button>
        <div className="min-w-0">
          <div className="hidden sm:block">
            <Breadcrumb items={crumbs} />
          </div>
          <p className="truncate text-sm font-semibold text-[var(--text-0)] sm:hidden">{meta.title}</p>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          className="hidden h-9 w-56 cursor-pointer items-center gap-2 rounded-[var(--r-md)] border border-[var(--border)] bg-[var(--bg-page)] px-3 text-left text-xs text-[var(--text-2)] hover:border-[var(--border-soft)] hover:text-[var(--text-0)] md:flex lg:w-64"
          onClick={() => window.dispatchEvent(new Event('ab:command'))}
        >
          <Search size={14} className="shrink-0 text-[var(--text-3)]" aria-hidden="true" />
          <span className="truncate">Search pages &amp; actions…</span>
          <kbd className="ml-auto rounded border border-[var(--border)] bg-[var(--bg-card)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-3)]">
            ⌘K
          </kbd>
        </button>
        <ThemeToggle />
        <NotificationBell role={role} />
        <span
          className="hidden h-9 w-9 items-center justify-center overflow-hidden rounded-full border border-[var(--border)] bg-[var(--accent-surface)] text-xs font-semibold text-[var(--accent)] sm:flex"
          title={displayName}
        >
          {avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={avatarUrl} alt="" className="h-full w-full object-cover" />
          ) : (
            initialsFromName(displayName)
          )}
        </span>
      </div>
    </header>
  );
}

export default TopBar;
