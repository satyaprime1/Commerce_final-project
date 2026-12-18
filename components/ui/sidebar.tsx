/**
 * @file components/ui/sidebar.tsx
 *
 * Collapsible Linear/Notion-inspired dashboard sidebar with role-specific navigation.
 *
 * @module Components
 */

'use client';

import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Bot,
  Brain,
  ChevronLeft,
  ChevronRight,
  Code2,
  CreditCard,
  DollarSign,
  Key,
  LayoutDashboard,
  LogOut,
  Package,
  PackageCheck,
  Receipt,
  Rocket,
  Send,
  Settings,
  ShoppingBag,
  Sparkles,
  Store,
  Truck,
  UserCircle,
  Users,
  type LucideIcon,
} from 'lucide-react';
import type { UserRole } from '@/modules/identity/types';
import { API_ROUTES, ROUTES } from '@/lib/navigation';
import { createBrowserSupabaseClient } from '@/lib/supabase/client';
import { useEffect, useState } from 'react';

export type NavItem = {
  readonly href: string;
  readonly label: string;
  readonly icon: LucideIcon;
  readonly badge?: number;
};

type NavGroup = {
  readonly label: string | null;
  readonly items: ReadonlyArray<NavItem>;
};

type SidebarProps = {
  readonly role: UserRole;
  readonly displayName: string;
  readonly avatarUrl?: string | null;
  readonly open: boolean;
  readonly collapsed: boolean;
  readonly onClose: () => void;
  readonly onToggleCollapsed: () => void;
};

const OWNER_GROUPS: ReadonlyArray<NavGroup> = [
  {
    label: 'Workspace',
    items: [
      { href: ROUTES.owner.home, label: 'Overview', icon: LayoutDashboard },
      { href: ROUTES.owner.assistant, label: 'Hexa AI', icon: Sparkles },
      { href: ROUTES.owner.intelligence, label: 'Intelligence', icon: Brain },
    ],
  },
  {
    label: 'Commerce',
    items: [
      { href: ROUTES.owner.orders, label: 'Orders', icon: ShoppingBag },
      { href: ROUTES.owner.products, label: 'Products', icon: Package },
      { href: ROUTES.owner.resellers, label: 'Stores & Resellers', icon: Store },
      { href: ROUTES.owner.wallets, label: 'Wallets', icon: CreditCard },
    ],
  },
  {
    label: 'Operations',
    items: [
      { href: ROUTES.owner.payments, label: 'Payments', icon: DollarSign },
      { href: ROUTES.owner.tokens, label: 'Tokens', icon: Key },
      { href: ROUTES.owner.supplier, label: 'Suppliers', icon: Truck },
      { href: ROUTES.owner.fulfillment, label: 'Fulfillment', icon: PackageCheck },
      { href: ROUTES.owner.bots, label: 'Bots', icon: Bot },
      { href: ROUTES.owner.launch, label: 'Launch Check', icon: Rocket },
    ],
  },
  {
    label: 'System',
    items: [{ href: ROUTES.owner.settings, label: 'Settings', icon: Settings }],
  },
];

const RESELLER_GROUPS: ReadonlyArray<NavGroup> = [
  {
    label: 'Workspace',
    items: [
      { href: ROUTES.reseller.home, label: 'Overview', icon: LayoutDashboard },
      { href: ROUTES.reseller.assistant, label: 'Hexa AI', icon: Sparkles },
      { href: ROUTES.reseller.intelligence, label: 'Intelligence', icon: Brain },
    ],
  },
  {
    label: 'Store',
    items: [
      { href: ROUTES.reseller.orders, label: 'Orders', icon: ShoppingBag },
      { href: ROUTES.reseller.products, label: 'Products', icon: Package },
      { href: ROUTES.reseller.customers, label: 'Customers', icon: Users },
      { href: ROUTES.reseller.deposits, label: 'Wallet & Deposits', icon: CreditCard },
    ],
  },
  {
    label: 'Operations',
    items: [
      { href: ROUTES.reseller.deliveries, label: 'Deliveries', icon: Send },
      { href: ROUTES.reseller.bills, label: 'Billing', icon: Receipt },
      { href: ROUTES.reseller.bot, label: 'Telegram Bot', icon: Bot },
    ],
  },
  {
    label: 'System',
    items: [
      { href: ROUTES.reseller.settings, label: 'Store Settings', icon: Settings },
      { href: ROUTES.reseller.settingsApiKeys, label: 'Developer API', icon: Code2 },
      { href: ROUTES.reseller.account, label: 'Account', icon: UserCircle },
    ],
  },
];

const ROLE_LABEL: Record<UserRole, string> = {
  owner: 'Owner',
  reseller: 'Reseller',
  staff: 'Staff',
};

function isActive(pathname: string, href: string): boolean {
  if (href === ROUTES.owner.home || href === ROUTES.reseller.home) {
    return pathname === href;
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

function initialsFromName(displayName: string): string {
  const parts = displayName.trim().split(/\s+/);
  const first = parts[0]?.[0] ?? 'A';
  const second = parts.length > 1 ? parts[parts.length - 1]?.[0] ?? '' : '';
  return `${first}${second}`.toUpperCase();
}

/**
 * Renders owner or reseller navigation. Slide-over drawer on mobile screens.
 */
export function Sidebar({
  role,
  displayName,
  avatarUrl = null,
  open,
  collapsed,
  onClose,
  onToggleCollapsed,
}: SidebarProps): JSX.Element {
  const pathname = usePathname();
  const [pendingReview, setPendingReview] = useState(0);
  const [pendingResellers, setPendingResellers] = useState(0);
  const [signingOut, setSigningOut] = useState(false);

  const groups = (role === 'owner' ? OWNER_GROUPS : RESELLER_GROUPS).map((group) => ({
    ...group,
    items: group.items.map((item) =>
      item.href === ROUTES.owner.supplier && pendingReview > 0
        ? { ...item, badge: pendingReview }
        : item.href === ROUTES.owner.resellers && pendingResellers > 0
          ? { ...item, badge: pendingResellers }
          : item,
    ),
  }));

  const widthClass = collapsed ? 'w-16' : 'w-[var(--sidebar-w)]';

  useEffect(() => {
    if (role !== 'owner') {
      return;
    }
    void fetch(API_ROUTES.supplierBalance)
      .then(async (response) => {
        const json = (await response.json()) as { success?: boolean; data?: { pendingReviewCount?: number } };
        if (json.success && json.data?.pendingReviewCount) {
          setPendingReview(json.data.pendingReviewCount);
        }
      })
      .catch(() => undefined);
    void fetch(`${API_ROUTES.resellers}?limit=100`)
      .then(async (response) => {
        const json = (await response.json()) as {
          success?: boolean;
          data?: Array<{ status?: string }> | { rows?: Array<{ status?: string }> };
        };
        const list = Array.isArray(json.data) ? json.data : json.data?.rows ?? [];
        if (json.success) {
          setPendingResellers(list.filter((row) => row.status === 'pending').length);
        }
      })
      .catch(() => undefined);
  }, [role]);

  async function handleSignOut(): Promise<void> {
    setSigningOut(true);
    try {
      await fetch(API_ROUTES.authLogout, { method: 'POST' });
    } catch {
      // Continue client sign-out even if the API call fails.
    }
    try {
      const supabase = createBrowserSupabaseClient();
      await supabase.auth.signOut();
    } catch {
      // Session cookies may already be cleared by the API route.
    }
    window.location.assign(ROUTES.login);
  }

  return (
    <>
      <button
        type="button"
        aria-label="Close navigation"
        className={`fixed inset-0 z-40 bg-black/30 backdrop-blur-[1px] md:hidden ${open ? 'block' : 'hidden'}`}
        onClick={onClose}
      />
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex h-screen ${widthClass} flex-col border-r border-[var(--border)] bg-[var(--sidebar-bg)] transition-[width,transform] duration-200 ${
          open ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        }`}
      >
        <div className="flex h-14 shrink-0 items-center justify-between border-b border-[var(--border)] px-3.5">
          <Link
            href={role === 'owner' ? ROUTES.owner.home : ROUTES.reseller.home}
            onClick={onClose}
            className="flex min-w-0 items-center gap-2.5"
          >
            <Image
              src="/logo.png"
              alt="Hexo Elite Commerce"
              width={28}
              height={28}
              className="h-7 w-7 shrink-0 rounded-[var(--r-md)] object-cover shadow-sm"
            />
            {collapsed ? null : (
              <span className="truncate text-sm font-semibold tracking-tight text-[var(--text-0)]">
                Hexo Elite Commerce
              </span>
            )}
          </Link>
          <button
            type="button"
            onClick={onToggleCollapsed}
            className="hidden h-7 w-7 cursor-pointer items-center justify-center rounded-[var(--r-sm)] text-[var(--text-3)] hover:bg-[var(--bg-raised)] hover:text-[var(--text-0)] md:flex"
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <ChevronRight size={15} aria-hidden="true" /> : <ChevronLeft size={15} aria-hidden="true" />}
          </button>
        </div>

        <nav className="flex flex-1 flex-col gap-4 overflow-y-auto px-2.5 py-3.5" aria-label="Primary navigation">
          {groups.map((group, groupIndex) => (
            <div key={group.label ?? `group-${groupIndex}`}>
              {group.label && !collapsed ? (
                <p className="mb-1.5 px-2.5 text-[11px] font-medium uppercase tracking-wider text-[var(--text-3)]">
                  {group.label}
                </p>
              ) : null}
              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const active = isActive(pathname, item.href);
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={onClose}
                      title={item.label}
                      aria-current={active ? 'page' : undefined}
                      className={`group flex h-9 cursor-pointer items-center gap-2.5 rounded-[var(--r-md)] px-2.5 text-[13px] transition-colors duration-100 ${
                        collapsed ? 'justify-center px-0' : ''
                      } ${
                        active
                          ? 'bg-[var(--accent-surface)] font-medium text-[var(--accent)]'
                          : 'font-normal text-[var(--text-2)] hover:bg-[var(--bg-raised)] hover:text-[var(--text-0)]'
                      }`}
                    >
                      <Icon
                        size={16}
                        aria-hidden="true"
                        className={`shrink-0 ${active ? 'text-[var(--accent)]' : 'text-[var(--text-3)] group-hover:text-[var(--text-1)]'}`}
                      />
                      {collapsed ? null : <span className="truncate">{item.label}</span>}
                      {!collapsed && item.badge ? (
                        <span
                          className="ml-auto flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--amber-soft)] px-1.5 text-[10px] font-semibold text-[var(--amber)]"
                          aria-label={`${item.badge} pending`}
                        >
                          {item.badge}
                        </span>
                      ) : null}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="shrink-0 border-t border-[var(--border)] p-3">
          <div className={`flex items-center gap-2.5 ${collapsed ? 'justify-center' : ''}`}>
            <Link
              href={role === 'reseller' ? ROUTES.reseller.account : ROUTES.owner.settings}
              onClick={onClose}
              className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[var(--border)] bg-[var(--accent-surface)] text-xs font-semibold text-[var(--accent)]"
              aria-label="Open account"
              title={displayName}
            >
              {avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={avatarUrl} alt="" className="h-full w-full object-cover" />
              ) : (
                initialsFromName(displayName)
              )}
            </Link>
            {collapsed ? null : (
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-medium text-[var(--text-0)]">{displayName}</p>
                <span className={role === 'owner' ? 'role-pill is-owner' : 'role-pill is-reseller'}>
                  {ROLE_LABEL[role]}
                </span>
              </div>
            )}
            {collapsed ? null : (
              <button
                type="button"
                onClick={() => void handleSignOut()}
                disabled={signingOut}
                aria-label="Sign out"
                title="Sign out"
                className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-[var(--r-md)] text-[var(--text-3)] hover:bg-[var(--red-soft)] hover:text-[var(--red)] disabled:opacity-50"
              >
                <LogOut size={15} aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </aside>
    </>
  );
}

export default Sidebar;
