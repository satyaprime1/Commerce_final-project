/**
 * @file scripts/dev-bot-poll.ts
 *
 * Local-dev Telegram bot long-polling runner (no ngrok / public URL required).
 * Connects a reseller bot token in Supabase (if provided) and polls Telegram
 * getUpdates, dispatching each update through processTelegramUpdate.
 *
 * Usage:
 *   npm run bot:poll -- --token <BOT_TOKEN>
 *   DEMO_RESELLER_BOT_TOKEN=<BOT_TOKEN> npm run bot:poll
 *   npm run bot:poll   (reuses already-connected bot in Supabase)
 *
 * @module Scripts
 */

import {
  telegramDeleteWebhook,
  telegramGetMe,
  telegramGetUpdates,
  telegramSetMyCommands,
} from '@/integrations/telegram/api';
import { processTelegramUpdate } from '@/integrations/telegram/webhook';
import { asDbClient } from '@/lib/auth/session';
import { decrypt, encrypt } from '@/lib/encryption';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import type { DbClient, QueryResult } from '@/lib/supabase/query';
import { generateWebhookSecret } from '@/lib/tokens';
import { mapBotConnectionRow, mapBotConnectionWithToken } from '@/modules/bots/map';
import type { BotConnection, BotConnectionRow } from '@/modules/bots/types';
import { getTenantByUserId } from '@/modules/tenants';
import { loadEnvLocal } from './load-env';

loadEnvLocal();

const POLL_TIMEOUT_SECONDS = 25;
const ERROR_BACKOFF_MS = 2000;

function readArg(flag: string): string | undefined {
  const prefix = `${flag}=`;
  for (let index = 2; index < process.argv.length; index += 1) {
    const arg = process.argv[index];
    if (arg === undefined) continue;
    if (arg.startsWith(prefix)) {
      return arg.slice(prefix.length).trim() || undefined;
    }
    if (arg === flag) {
      const next = process.argv[index + 1];
      return next?.trim() || undefined;
    }
  }
  return undefined;
}

function resolveToken(): string | undefined {
  return (
    readArg('--token') ??
    process.env.DEMO_RESELLER_BOT_TOKEN?.trim() ??
    process.env.TELEGRAM_BOT_TOKEN?.trim() ??
    undefined
  );
}

async function findAuthUserIdByEmail(
  admin: ReturnType<typeof createAdminSupabaseClient>,
  email: string,
): Promise<string> {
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
      throw new Error(`No auth user found for ${email}. Run "npm run seed:test" first.`);
    }
    page += 1;
  }
}

async function upsertLocalBotConnection(
  db: DbClient,
  tenantId: string,
  token: string,
): Promise<BotConnection> {
  const info = await telegramGetMe(token);
  if (!info.username) {
    throw new Error('Telegram rejected this bot token (missing bot username).');
  }

  const allBots = (await db.from('bot_connections').select('id, tenant_id, telegram_bot_id')) as QueryResult<
    unknown[] | null
  >;
  if (allBots.error) {
    throw new Error(`Failed to check existing bots: ${allBots.error.message}`);
  }
  const conflict = (Array.isArray(allBots.data) ? allBots.data : []).find((row) => {
    const bot = row as BotConnectionRow;
    return bot.telegram_bot_id === info.id && bot.tenant_id !== tenantId;
  });
  if (conflict) {
    throw new Error('This Telegram bot is already connected to another tenant account.');
  }

  const existing = await db.from('bot_connections').select('*').eq('tenant_id', tenantId).maybeSingle();
  if (existing.error) {
    throw new Error(`Failed to look up tenant bot connection: ${existing.error.message}`);
  }

  const encryptedToken = encrypt(token);
  const webhookSecret = generateWebhookSecret();
  const now = new Date().toISOString();

  if (existing.data !== null) {
    const previous = existing.data as BotConnectionRow;
    const { data, error } = await db
      .from('bot_connections')
      .update({
        telegram_bot_id: info.id,
        username: info.username,
        encrypted_token: encryptedToken,
        webhook_secret: webhookSecret,
        status: 'connected',
        last_health_at: now,
        updated_at: now,
      })
      .eq('id', previous.id)
      .select('*')
      .single();
    if (error || data === null) {
      throw new Error(error?.message ?? 'Unable to update bot_connections row');
    }
    return mapBotConnectionRow(data as BotConnectionRow);
  }

  const { data, error } = await db
    .from('bot_connections')
    .insert({
      tenant_id: tenantId,
      telegram_bot_id: info.id,
      username: info.username,
      encrypted_token: encryptedToken,
      webhook_secret: webhookSecret,
      status: 'connected',
      last_health_at: now,
    })
    .select('*')
    .single();
  if (error || data === null) {
    throw new Error(error?.message ?? 'Unable to create bot_connections row');
  }
  return mapBotConnectionRow(data as BotConnectionRow);
}

async function loadExistingConnection(
  db: DbClient,
  tenantId: string,
): Promise<{ connection: BotConnection; token: string }> {
  const { data, error } = await db.from('bot_connections').select('*').eq('tenant_id', tenantId).maybeSingle();
  if (error) {
    throw new Error(`Failed to load bot connection: ${error.message}`);
  }
  if (data === null) {
    throw new Error(
      'No bot is connected yet. Pass a token once: npm run bot:poll -- --token <BOT_TOKEN> (or set DEMO_RESELLER_BOT_TOKEN in .env.local).',
    );
  }
  const withToken = mapBotConnectionWithToken(data as BotConnectionRow);
  const token = decrypt(withToken.encryptedToken);
  return { connection: withToken, token };
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

async function main(): Promise<void> {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Refusing to run local Telegram polling when NODE_ENV=production.');
  }

  const email = (readArg('--email') ?? process.env.TEST_RESELLER_EMAIL ?? 'reseller@hexoelite.test')
    .trim()
    .toLowerCase();
  const admin = createAdminSupabaseClient();
  const db = asDbClient(admin);

  const userId = await findAuthUserIdByEmail(admin, email);
  const tenant = await getTenantByUserId(db, userId);

  const providedToken = resolveToken();
  let connection: BotConnection;
  let token: string;

  if (providedToken) {
    connection = await upsertLocalBotConnection(db, tenant.id, providedToken);
    token = providedToken;
  } else {
    const existing = await loadExistingConnection(db, tenant.id);
    connection = existing.connection;
    token = existing.token;
    await db
      .from('bot_connections')
      .update({ status: 'connected', last_health_at: new Date().toISOString(), updated_at: new Date().toISOString() })
      .eq('id', connection.id);
  }

  // Telegram rejects getUpdates while a webhook is active.
  await telegramDeleteWebhook(token);
  try {
    await telegramSetMyCommands(token);
  } catch {
    console.warn('[bot:poll] Could not refresh Telegram command menu (continuing anyway).');
  }

  console.info(`[bot:poll] Connected @${connection.username} to "${tenant.displayName}" (${email}).`);
  console.info('[bot:poll] Listening for Telegram updates via long-polling... Press Ctrl+C to stop.');

  let stopping = false;
  const stop = (): void => {
    if (!stopping) {
      stopping = true;
      console.info('\n[bot:poll] Stopping...');
    }
  };
  process.on('SIGINT', stop);
  process.on('SIGTERM', stop);

  let offset = 0;
  while (!stopping) {
    try {
      const updates = await telegramGetUpdates(token, offset, POLL_TIMEOUT_SECONDS);
      for (const update of updates) {
        offset = Math.max(offset, update.update_id + 1);
        try {
          await processTelegramUpdate(token, db, connection, connection.tenantId, update);
        } catch (error: unknown) {
          console.error(
            `[bot:poll] Failed to process update ${update.update_id}:`,
            error instanceof Error ? error.message : 'unknown error',
          );
        }
      }
    } catch (error: unknown) {
      if (stopping) break;
      console.error('[bot:poll] Poll error:', error instanceof Error ? error.message : 'unknown error');
      await sleep(ERROR_BACKOFF_MS);
    }
  }
}

main().catch((error: unknown) => {
  console.error('[bot:poll] failed:', error instanceof Error ? error.message : error);
  process.exit(1);
});
