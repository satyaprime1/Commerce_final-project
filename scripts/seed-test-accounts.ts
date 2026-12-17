/**
 * @file scripts/seed-test-accounts.ts
 *
 * Creates or resets active Owner and Reseller test accounts in Supabase Auth
 * and seeds matching profiles, tenant, and wallet rows for local testing.
 *
 * Usage:
 *   npm run seed:test
 *   npm run seed:test -- --allow-prod
 *
 * @module Scripts
 */

import { asDbClient } from '@/lib/auth/session';
import { NotFoundError } from '@/lib/errors';
import { usdtToMinor } from '@/lib/money';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { createProduct, updateProductStatus, type DeliveryType } from '@/modules/catalog';
import { getOrCreateProfile, updateProfile, type UserRole } from '@/modules/identity';
import { createListing } from '@/modules/pricing';
import { createTenant, getTenantByUserId, updateTenantStatus } from '@/modules/tenants';
import { getOrCreateWallet } from '@/modules/wallet';
import { loadEnvLocal } from './load-env';

loadEnvLocal();

type TestAccountSpec = {
  readonly email: string;
  readonly password: string;
  readonly displayName: string;
  readonly role: Extract<UserRole, 'owner' | 'reseller'>;
};

const OWNER_ACCOUNT: TestAccountSpec = {
  email: (process.env.TEST_OWNER_EMAIL ?? 'owner@hexoelite.test').trim().toLowerCase(),
  password: process.env.TEST_OWNER_PASSWORD ?? 'HexoOwner#2026',
  displayName: 'Hexo Elite Owner',
  role: 'owner',
};

const RESELLER_ACCOUNT: TestAccountSpec = {
  email: (process.env.TEST_RESELLER_EMAIL ?? 'reseller@hexoelite.test').trim().toLowerCase(),
  password: process.env.TEST_RESELLER_PASSWORD ?? 'HexoReseller#2026',
  displayName: 'Hexo Demo Store',
  role: 'reseller',
};

async function findAuthUserIdByEmail(
  admin: ReturnType<typeof createAdminSupabaseClient>,
  email: string,
): Promise<string | null> {
  let page = 1;
  const perPage = 200;
  for (;;) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage });
    if (error) {
      throw new Error(`Failed to list auth users: ${error.message}`);
    }
    const match = data.users.find((user) => user.email?.toLowerCase() === email);
    if (match) {
      return match.id;
    }
    if (data.users.length < perPage) {
      return null;
    }
    page += 1;
  }
}

async function ensureAuthUser(
  admin: ReturnType<typeof createAdminSupabaseClient>,
  spec: TestAccountSpec,
): Promise<string> {
  const existingId = await findAuthUserIdByEmail(admin, spec.email);
  if (existingId) {
    const { error } = await admin.auth.admin.updateUserById(existingId, {
      password: spec.password,
      email_confirm: true,
      app_metadata: { role: spec.role },
      user_metadata: { display_name: spec.displayName },
    });
    if (error) {
      throw new Error(`Failed to update auth user ${spec.email}: ${error.message}`);
    }
    return existingId;
  }

  const { data, error } = await admin.auth.admin.createUser({
    email: spec.email,
    password: spec.password,
    email_confirm: true,
    app_metadata: { role: spec.role },
    user_metadata: { display_name: spec.displayName },
  });
  if (error || !data.user) {
    throw new Error(`Failed to create auth user ${spec.email}: ${error?.message ?? 'unknown error'}`);
  }
  return data.user.id;
}

type DemoProductSpec = {
  readonly sku: string;
  readonly title: string;
  readonly description: string;
  readonly category: string;
  readonly deliveryType: DeliveryType;
  readonly wholesaleUsdt: string;
  readonly retailUsdt: string;
  readonly resellerRetailUsdt?: string;
  readonly stockUnlimited: boolean;
  readonly stockCount?: number;
  readonly maxPurchaseQty: number;
  readonly estimatedDeliveryMinutes?: number;
};

const DEMO_PRODUCTS: readonly DemoProductSpec[] = [
  {
    sku: 'VPN-SURF-1M',
    title: 'Surfshark VPN — 1 Month Key',
    description: 'Instant 1-month activation key with multi-device support and encrypted DNS.',
    category: 'VPN & Privacy',
    deliveryType: 'inventory_unit',
    wholesaleUsdt: '2.50',
    retailUsdt: '5.00',
    resellerRetailUsdt: '4.99',
    stockUnlimited: false,
    stockCount: 50,
    maxPurchaseQty: 5,
  },
  {
    sku: 'VPN-NORD-12M',
    title: 'NordVPN — 1 Year Subscription',
    description: '12-month NordVPN subscription delivered directly to the buyer Telegram chat.',
    category: 'VPN & Privacy',
    deliveryType: 'manual',
    wholesaleUsdt: '8.00',
    retailUsdt: '15.00',
    resellerRetailUsdt: '14.99',
    stockUnlimited: true,
    maxPurchaseQty: 3,
    estimatedDeliveryMinutes: 10,
  },
  {
    sku: 'AI-GPT-PLUS-1M',
    title: 'ChatGPT Plus — 1 Month Private Access',
    description: 'Full 1-month ChatGPT Plus workspace access with priority model limits.',
    category: 'AI & Productivity',
    deliveryType: 'manual',
    wholesaleUsdt: '12.00',
    retailUsdt: '20.00',
    resellerRetailUsdt: '18.99',
    stockUnlimited: true,
    maxPurchaseQty: 2,
    estimatedDeliveryMinutes: 15,
  },
  {
    sku: 'AI-CLAUDE-PRO-1M',
    title: 'Claude Pro — 1 Month Access',
    description: '1-month Claude Pro subscription with extended context and priority access.',
    category: 'AI & Productivity',
    deliveryType: 'manual',
    wholesaleUsdt: '13.50',
    retailUsdt: '22.00',
    resellerRetailUsdt: '21.50',
    stockUnlimited: true,
    maxPurchaseQty: 2,
    estimatedDeliveryMinutes: 15,
  },
  {
    sku: 'DEV-GITHUB-COPILOT',
    title: 'GitHub Copilot Pro — 1 Year Voucher',
    description: 'Redeemable 12-month individual GitHub Copilot Pro voucher code.',
    category: 'Developer Tools',
    deliveryType: 'inventory_unit',
    wholesaleUsdt: '18.00',
    retailUsdt: '32.00',
    resellerRetailUsdt: '29.99',
    stockUnlimited: false,
    stockCount: 25,
    maxPurchaseQty: 3,
  },
  {
    sku: 'EBOOK-CRYPTO-OPS',
    title: 'Web3 Security & OpSec Playbook (PDF)',
    description: 'Downloadable 140-page guide covering wallet hygiene, multisig, and operational security.',
    category: 'Ebooks & Guides',
    deliveryType: 'file_reusable',
    wholesaleUsdt: '3.00',
    retailUsdt: '7.50',
    resellerRetailUsdt: '6.99',
    stockUnlimited: true,
    maxPurchaseQty: 1,
  },
  {
    sku: 'DESIGN-CANVA-12M',
    title: 'Canva Pro — 12 Months Team Invite',
    description: 'One-year Canva Pro invite link activated on the customer email address.',
    category: 'Design & Creative',
    deliveryType: 'manual',
    wholesaleUsdt: '4.00',
    retailUsdt: '9.00',
    stockUnlimited: true,
    maxPurchaseQty: 5,
    estimatedDeliveryMinutes: 10,
  },
  {
    sku: 'STREAM-SPOTIFY-3M',
    title: 'Spotify Premium — 3 Months Gift Code',
    description: 'Global 3-month Spotify Premium digital gift code ready for instant redemption.',
    category: 'Streaming',
    deliveryType: 'inventory_unit',
    wholesaleUsdt: '6.50',
    retailUsdt: '12.00',
    stockUnlimited: false,
    stockCount: 40,
    maxPurchaseQty: 3,
  },
];

async function seedAccount(
  admin: ReturnType<typeof createAdminSupabaseClient>,
  spec: TestAccountSpec,
): Promise<string | null> {
  const db = asDbClient(admin);
  const userId = await ensureAuthUser(admin, spec);

  await getOrCreateProfile(db, userId, {
    displayName: spec.displayName,
    role: spec.role,
    status: 'active',
  });
  await updateProfile(db, userId, {
    displayName: spec.displayName,
    role: spec.role,
    status: 'active',
    onboardingCompleted: true,
  });

  if (spec.role !== 'reseller') {
    return null;
  }

  let tenantId: string;
  try {
    const existing = await getTenantByUserId(db, userId);
    tenantId = existing.id;
  } catch (error: unknown) {
    if (!(error instanceof NotFoundError)) {
      throw error;
    }
    const created = await createTenant(db, userId, spec.displayName);
    tenantId = created.id;
  }
  await updateTenantStatus(db, tenantId, 'active');
  await getOrCreateWallet(db, tenantId);
  return tenantId;
}

async function seedDemoProducts(
  admin: ReturnType<typeof createAdminSupabaseClient>,
  resellerTenantId: string,
): Promise<{ created: number; listed: number }> {
  const db = asDbClient(admin);
  let created = 0;
  let listed = 0;

  for (const spec of DEMO_PRODUCTS) {
    const sku = spec.sku.toUpperCase();
    const lookup = await db.from('products').select('id, status').eq('sku', sku).maybeSingle();

    if (lookup.error) {
      throw new Error(`Failed to look up product ${sku}: ${lookup.error.message}`);
    }

    const existingProduct = lookup.data as { id: string; status: string } | null;
    let productId: string;
    if (existingProduct === null) {
      const product = await createProduct(db, {
        sku,
        title: spec.title,
        description: spec.description,
        category: spec.category,
        deliveryType: spec.deliveryType,
        wholesalePriceMinor: usdtToMinor(spec.wholesaleUsdt),
        retailPriceMinor: usdtToMinor(spec.retailUsdt),
        stockUnlimited: spec.stockUnlimited,
        ...(spec.stockCount !== undefined ? { stockCount: spec.stockCount } : {}),
        resellerEligible: true,
        maxPurchaseQty: spec.maxPurchaseQty,
        ...(spec.estimatedDeliveryMinutes !== undefined
          ? { estimatedDeliveryMinutes: spec.estimatedDeliveryMinutes }
          : {}),
      });
      await updateProductStatus(db, product.id, 'published');
      productId = product.id;
      created += 1;
    } else {
      productId = existingProduct.id;
      if (existingProduct.status !== 'published') {
        await updateProductStatus(db, productId, 'published');
      }
    }

    if (spec.resellerRetailUsdt !== undefined) {
      const listingLookup = await db
        .from('reseller_listings')
        .select('id')
        .eq('tenant_id', resellerTenantId)
        .eq('product_id', productId)
        .maybeSingle();

      if (listingLookup.error) {
        throw new Error(`Failed to check listing for ${sku}: ${listingLookup.error.message}`);
      }

      if (listingLookup.data === null) {
        await createListing(db, {
          tenantId: resellerTenantId,
          productId,
          retailPriceMinor: usdtToMinor(spec.resellerRetailUsdt),
        });
        listed += 1;
      }
    }
  }

  return { created, listed };
}

async function main(): Promise<void> {
  const allowProd = process.argv.includes('--allow-prod');
  if (process.env.NODE_ENV === 'production' && !allowProd) {
    throw new Error('Refusing to seed test accounts when NODE_ENV=production without --allow-prod.');
  }

  const admin = createAdminSupabaseClient();
  await seedAccount(admin, OWNER_ACCOUNT);
  const resellerTenantId = await seedAccount(admin, RESELLER_ACCOUNT);
  if (resellerTenantId === null) {
    throw new Error('Reseller tenant was not created.');
  }
  const { created, listed } = await seedDemoProducts(admin, resellerTenantId);

  console.info('[seed:test] Test accounts are ready in Supabase:');
  console.info(`  Owner:    ${OWNER_ACCOUNT.email} / ${OWNER_ACCOUNT.password}`);
  console.info(`  Reseller: ${RESELLER_ACCOUNT.email} / ${RESELLER_ACCOUNT.password}`);
  console.info(`[seed:test] Demo products: ${DEMO_PRODUCTS.length} catalog total (${created} created, ${listed} listed in demo reseller store)`);
}

main().catch((error: unknown) => {
  console.error('[seed:test] failed:', error instanceof Error ? error.message : error);
  process.exit(1);
});
