'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Check } from 'lucide-react';
import { AnimatedCounter } from '@/components/motion/AnimatedCounter';
import { Toggle } from '@/components/settings/Toggle';
import { Badge } from '@/components/ui/Badge';
import { API_ROUTES } from '@/lib/navigation';

type SettingsShape = {
  readonly storeName?: string | null;
  readonly supportContact?: string | null;
  readonly supportPhone?: string | null;
  readonly supportMessage?: string | null;
  readonly supportChatUrl?: string | null;
  readonly notifyOrderPlaced?: boolean;
  readonly notifyOrderDelivered?: boolean;
  readonly notifyBalanceLow?: boolean;
  readonly notifyProductAdded?: boolean;
};

/**
 * Store identity, live stats, and notification preferences for the reseller account.
 */
export function AccountStudio(): JSX.Element {
  const [settings, setSettings] = useState<SettingsShape>({});
  const [stats, setStats] = useState({ revenue: 0, orders: 0, products: 0, customers: 0, bot: 'Not connected' });
  const [saved, setSaved] = useState<string | null>(null);
  const [phone, setPhone] = useState('');

  useEffect(() => {
    void fetch(API_ROUTES.resellerSettings)
      .then(async (response) => {
        const json = (await response.json()) as { success?: boolean; data?: { settings?: SettingsShape } };
        if (json.success && json.data?.settings) {
          setSettings(json.data.settings);
          setPhone(json.data.settings.supportPhone ?? '');
        }
      })
      .catch(() => undefined);
    void Promise.all([
      fetch(`${API_ROUTES.resellerOverview}?period=lifetime`),
      fetch(API_ROUTES.botsStatus),
    ]).then(async ([overviewResponse, botResponse]) => {
      const overview = (await overviewResponse.json()) as {
        success?: boolean;
        data?: { stats?: { revenueMinor?: string; paidOrders?: number; productsListed?: number } };
      };
      const bot = (await botResponse.json()) as { success?: boolean; data?: { connected?: boolean; customerCount?: number } };
      setStats({
        revenue: Number(overview.data?.stats?.revenueMinor ?? 0) / 1_000_000,
        orders: overview.data?.stats?.paidOrders ?? 0,
        products: overview.data?.stats?.productsListed ?? 0,
        customers: bot.data?.customerCount ?? 0,
        bot: bot.data?.connected ? 'Connected' : 'Not connected',
      });
    });
  }, []);

  async function save(patch: SettingsShape, key: string): Promise<void> {
    const response = await fetch(API_ROUTES.resellerSettings, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch),
    });
    const json = (await response.json()) as { success?: boolean; error?: { message?: string } };
    if (!json.success) {
      toast.error(json.error?.message ?? 'Unable to save');
      return;
    }
    setSettings((current) => ({ ...current, ...patch }));
    setSaved(key);
    toast.success('Saved');
  }

  return (
    <div className="mt-6 grid gap-6 lg:grid-cols-2">
      <section className="rounded-[var(--r-lg)] border border-[var(--border)] bg-[var(--bg-card)] p-5 shadow-[var(--shadow-card)]">
        <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
          <h2 className="text-sm font-semibold text-[var(--text-0)]">Store Snapshot</h2>
          <Badge variant={stats.bot === 'Connected' ? 'success' : 'neutral'} dot>
            Bot: {stats.bot}
          </Badge>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3">
          <Stat label="Lifetime Revenue" value={<AnimatedCounter value={stats.revenue} decimals={2} suffix=" USDT" />} />
          <Stat label="Paid Orders" value={<AnimatedCounter value={stats.orders} />} />
          <Stat label="Products Listed" value={<AnimatedCounter value={stats.products} />} />
          <Stat label="Customers" value={<AnimatedCounter value={stats.customers} />} />
        </div>
      </section>

      <section className="rounded-[var(--r-lg)] border border-[var(--border)] bg-[var(--bg-card)] p-5 shadow-[var(--shadow-card)]">
        <h2 className="border-b border-[var(--border)] pb-3 text-sm font-semibold text-[var(--text-0)]">Store Identity</h2>
        <Field
          label="Store name"
          value={settings.storeName ?? ''}
          onSave={(value) => void save({ storeName: value }, 'store')}
        />
        <Field
          label="Support contact"
          value={settings.supportContact ?? ''}
          onSave={(value) => void save({ supportContact: value }, 'support')}
        />
        <label className="mt-3.5 block text-xs font-medium text-[var(--text-2)]">
          Support phone
          <span className="mt-1.5 flex gap-2">
            <input className="ab-input" value={phone} onChange={(event) => setPhone(event.target.value)} />
            <button type="button" className="ab-btn-secondary h-9 shrink-0 text-xs" onClick={() => void save({ supportPhone: phone }, 'phone')}>
              Save
            </button>
          </span>
        </label>
        {saved ? (
          <p className="mt-2.5 inline-flex items-center gap-1 text-xs font-medium text-[var(--green)]">
            <Check size={13} aria-hidden="true" /> Changes saved
          </p>
        ) : null}
      </section>

      <section className="rounded-[var(--r-lg)] border border-[var(--border)] bg-[var(--bg-card)] p-5 shadow-[var(--shadow-card)] lg:col-span-2">
        <h2 className="mb-3 border-b border-[var(--border)] pb-3 text-sm font-semibold text-[var(--text-0)]">Notification Preferences</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <Toggle label="Order placed" checked={settings.notifyOrderPlaced !== false} onChange={(checked) => void save({ notifyOrderPlaced: checked }, 'n1')} />
          <Toggle label="Order delivered" checked={settings.notifyOrderDelivered !== false} onChange={(checked) => void save({ notifyOrderDelivered: checked }, 'n2')} />
          <Toggle label="Low balance" checked={settings.notifyBalanceLow !== false} onChange={(checked) => void save({ notifyBalanceLow: checked }, 'n3')} />
          <Toggle label="New products" checked={settings.notifyProductAdded !== false} onChange={(checked) => void save({ notifyProductAdded: checked }, 'n4')} />
        </div>
      </section>
    </div>
  );
}

function Stat({ label, value }: { readonly label: string; readonly value: JSX.Element }): JSX.Element {
  return (
    <div className="rounded-[var(--r-md)] border border-[var(--border)] bg-[var(--bg-raised)]/50 p-3">
      <p className="text-xs text-[var(--text-2)]">{label}</p>
      <p className="mt-1 font-mono text-base font-semibold text-[var(--text-0)]">{value}</p>
    </div>
  );
}

function Field({
  label,
  value,
  onSave,
}: {
  readonly label: string;
  readonly value: string;
  readonly onSave: (value: string) => void;
}): JSX.Element {
  const [draft, setDraft] = useState(value);
  useEffect(() => setDraft(value), [value]);
  return (
    <label className="mt-3.5 block text-xs font-medium text-[var(--text-2)]">
      {label}
      <span className="mt-1.5 flex gap-2">
        <input className="ab-input" value={draft} onChange={(event) => setDraft(event.target.value)} />
        <button type="button" className="ab-btn-secondary h-9 shrink-0 text-xs" onClick={() => onSave(draft)}>
          Save
        </button>
      </span>
    </label>
  );
}
