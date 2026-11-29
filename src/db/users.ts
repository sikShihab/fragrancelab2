import { eq } from 'drizzle-orm';
import { db, isDbConfigured } from './index.ts';
import { users } from './schema.ts';
import type { ShelfTheme } from '../../lib/types.ts';

const VALID_THEMES = new Set<ShelfTheme>(['dark_walnut', 'marble', 'glass']);

type MockUserRow = typeof users.$inferSelect;

declare global {
  var _mockUsersStore:
    | {
        nextId: number;
        byUid: Map<string, MockUserRow>;
        byId: Map<number, MockUserRow>;
      }
    | undefined;
}

function getMockUsersStore() {
  if (!global._mockUsersStore) {
    global._mockUsersStore = {
      nextId: 1,
      byUid: new Map(),
      byId: new Map(),
    };
  }
  return global._mockUsersStore;
}

export function normalizeShelfTheme(value: unknown): ShelfTheme {
  return typeof value === 'string' && VALID_THEMES.has(value as ShelfTheme)
    ? (value as ShelfTheme)
    : 'dark_walnut';
}

export async function getOrCreateUser(uid: string, email: string, displayName?: string) {
  if (!isDbConfigured) {
    const store = getMockUsersStore();
    const existing = store.byUid.get(uid);
    if (existing) {
      existing.email = email;
      if (displayName) existing.displayName = displayName;
      return existing;
    }
    const created: MockUserRow = {
      id: store.nextId++,
      uid,
      email,
      displayName: displayName || email.split('@')[0] || 'Collector',
      homeMarket: 'Bangladesh',
      shelfTheme: 'dark_walnut',
      dealAlertsEnabled: true,
      recommendationContext: true,
      createdAt: new Date(),
    };
    store.byUid.set(uid, created);
    store.byId.set(created.id, created);
    return created;
  }

  try {
    const result = await db
      .insert(users)
      .values({
        uid,
        email,
        displayName: displayName || email.split('@')[0] || 'Collector',
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email,
          ...(displayName ? { displayName } : {}),
        },
      })
      .returning();

    return result[0];
  } catch (error) {
    console.error('Failed to upsert user:', error);
    throw new Error('Unable to sync user profile.', { cause: error });
  }
}

export async function getUserSettings(userId: number) {
  if (!isDbConfigured) {
    const row = getMockUsersStore().byId.get(userId);
    return {
      homeMarket: row?.homeMarket ?? 'Bangladesh',
      shelfTheme: normalizeShelfTheme(row?.shelfTheme),
      dealAlertsEnabled: row?.dealAlertsEnabled ?? true,
      recommendationContext: row?.recommendationContext ?? true,
    };
  }

  try {
    const rows = await db
      .select({
        homeMarket: users.homeMarket,
        shelfTheme: users.shelfTheme,
        dealAlertsEnabled: users.dealAlertsEnabled,
        recommendationContext: users.recommendationContext,
      })
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);

    const row = rows[0];
    return {
      homeMarket: row?.homeMarket ?? 'Bangladesh',
      shelfTheme: normalizeShelfTheme(row?.shelfTheme),
      dealAlertsEnabled: row?.dealAlertsEnabled ?? true,
      recommendationContext: row?.recommendationContext ?? true,
    };
  } catch (error) {
    console.error('Failed to fetch user settings:', error);
    throw new Error('Unable to load user settings.', { cause: error });
  }
}

export async function updateUserSettings(
  userId: number,
  settings: {
    homeMarket?: string;
    shelfTheme?: ShelfTheme;
    dealAlertsEnabled?: boolean;
    recommendationContext?: boolean;
  }
) {
  if (!isDbConfigured) {
    const row = getMockUsersStore().byId.get(userId);
    if (row) {
      if (typeof settings.homeMarket === 'string' && settings.homeMarket.trim()) {
        row.homeMarket = settings.homeMarket.trim();
      }
      if (settings.shelfTheme !== undefined) {
        row.shelfTheme = normalizeShelfTheme(settings.shelfTheme);
      }
      if (typeof settings.dealAlertsEnabled === 'boolean') {
        row.dealAlertsEnabled = settings.dealAlertsEnabled;
      }
      if (typeof settings.recommendationContext === 'boolean') {
        row.recommendationContext = settings.recommendationContext;
      }
    }
    return {
      homeMarket: row?.homeMarket ?? 'Bangladesh',
      shelfTheme: normalizeShelfTheme(row?.shelfTheme),
      dealAlertsEnabled: row?.dealAlertsEnabled ?? true,
      recommendationContext: row?.recommendationContext ?? true,
    };
  }

  try {
    const updates: Partial<{
      homeMarket: string;
      shelfTheme: string;
      dealAlertsEnabled: boolean;
      recommendationContext: boolean;
    }> = {};

    if (typeof settings.homeMarket === 'string' && settings.homeMarket.trim()) {
      updates.homeMarket = settings.homeMarket.trim();
    }
    if (settings.shelfTheme !== undefined) {
      updates.shelfTheme = normalizeShelfTheme(settings.shelfTheme);
    }
    if (typeof settings.dealAlertsEnabled === 'boolean') {
      updates.dealAlertsEnabled = settings.dealAlertsEnabled;
    }
    if (typeof settings.recommendationContext === 'boolean') {
      updates.recommendationContext = settings.recommendationContext;
    }

    const updated = await db
      .update(users)
      .set(updates)
      .where(eq(users.id, userId))
      .returning({
        homeMarket: users.homeMarket,
        shelfTheme: users.shelfTheme,
        dealAlertsEnabled: users.dealAlertsEnabled,
        recommendationContext: users.recommendationContext,
      });

    const row = updated[0];
    return {
      homeMarket: row?.homeMarket ?? 'Bangladesh',
      shelfTheme: normalizeShelfTheme(row?.shelfTheme),
      dealAlertsEnabled: row?.dealAlertsEnabled ?? true,
      recommendationContext: row?.recommendationContext ?? true,
    };
  } catch (error) {
    console.error('Failed to update user settings:', error);
    throw new Error('Unable to save user settings.', { cause: error });
  }
}
