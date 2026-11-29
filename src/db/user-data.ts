import { and, eq } from 'drizzle-orm';
import { db } from './index.ts';
import { collectionItems, dealAlerts, wishlistItems } from './schema.ts';
import type { CollectionBottle } from '../../lib/types.ts';

export type ListKind = 'owned' | 'wanted';

export async function getUserListIds(userId: number, kind: ListKind): Promise<string[]> {
  try {
    if (kind === 'owned') {
      const rows = await db
        .select({ fragranceId: collectionItems.fragranceId })
        .from(collectionItems)
        .where(eq(collectionItems.userId, userId));
      return rows.map((r) => r.fragranceId);
    }

    const rows = await db
      .select({ fragranceId: wishlistItems.fragranceId })
      .from(wishlistItems)
      .where(eq(wishlistItems.userId, userId));
    return rows.map((r) => r.fragranceId);
  } catch (error) {
    console.error('Database query failed in getUserListIds:', error);
    throw new Error('Failed to load user fragrance list.', { cause: error });
  }
}

export async function getUserCollectionBottles(userId: number): Promise<CollectionBottle[]> {
  try {
    const rows = await db
      .select({
        fragranceId: collectionItems.fragranceId,
        fillLevel: collectionItems.fillLevel,
      })
      .from(collectionItems)
      .where(eq(collectionItems.userId, userId));

    return rows.map((r) => ({
      fragranceId: r.fragranceId,
      fillLevel: Math.min(100, Math.max(0, Number(r.fillLevel ?? 100))),
    }));
  } catch (error) {
    console.error('Database query failed in getUserCollectionBottles:', error);
    throw new Error('Failed to load collection bottle levels.', { cause: error });
  }
}

export async function updateCollectionBottleFillLevel(
  userId: number,
  fragranceId: string,
  fillLevel: number
): Promise<CollectionBottle> {
  const clamped = Math.min(100, Math.max(0, Math.round(fillLevel)));
  try {
    const updated = await db
      .update(collectionItems)
      .set({ fillLevel: clamped })
      .where(
        and(
          eq(collectionItems.userId, userId),
          eq(collectionItems.fragranceId, fragranceId)
        )
      )
      .returning({
        fragranceId: collectionItems.fragranceId,
        fillLevel: collectionItems.fillLevel,
      });

    if (!updated[0]) {
      const inserted = await db
        .insert(collectionItems)
        .values({ userId, fragranceId, fillLevel: clamped })
        .onConflictDoUpdate({
          target: [collectionItems.userId, collectionItems.fragranceId],
          set: { fillLevel: clamped },
        })
        .returning({
          fragranceId: collectionItems.fragranceId,
          fillLevel: collectionItems.fillLevel,
        });
      return inserted[0];
    }

    return updated[0];
  } catch (error) {
    console.error('Database mutation failed in updateCollectionBottleFillLevel:', error);
    throw new Error('Failed to update bottle fill level.', { cause: error });
  }
}

export async function toggleUserListItem(
  userId: number,
  kind: ListKind,
  fragranceId: string
): Promise<boolean> {
  try {
    if (kind === 'owned') {
      const existing = await db
        .select({ id: collectionItems.id })
        .from(collectionItems)
        .where(
          and(
            eq(collectionItems.userId, userId),
            eq(collectionItems.fragranceId, fragranceId)
          )
        )
        .limit(1);

      if (existing[0]) {
        await db.delete(collectionItems).where(eq(collectionItems.id, existing[0].id));
        return false;
      }

      await db.insert(collectionItems).values({ userId, fragranceId, fillLevel: 100 });
      return true;
    }

    const existing = await db
      .select({ id: wishlistItems.id })
      .from(wishlistItems)
      .where(
        and(
          eq(wishlistItems.userId, userId),
          eq(wishlistItems.fragranceId, fragranceId)
        )
      )
      .limit(1);

    if (existing[0]) {
      await db.delete(wishlistItems).where(eq(wishlistItems.id, existing[0].id));
      return false;
    }

    await db.insert(wishlistItems).values({ userId, fragranceId });
    return true;
  } catch (error) {
    console.error('Database mutation failed in toggleUserListItem:', error);
    throw new Error('Failed to update fragrance list.', { cause: error });
  }
}

export async function getUserDealAlert(
  userId: number,
  fragranceId: string,
  country = 'Bangladesh'
) {
  try {
    const rows = await db
      .select()
      .from(dealAlerts)
      .where(
        and(
          eq(dealAlerts.userId, userId),
          eq(dealAlerts.fragranceId, fragranceId),
          eq(dealAlerts.country, country)
        )
      )
      .limit(1);

    const row = rows[0];
    if (!row) return undefined;
    return {
      id: row.id,
      fragranceId: row.fragranceId,
      country: row.country,
      targetPrice: Number(row.targetPrice),
      enabled: row.enabled,
    };
  } catch (error) {
    console.error('Database query failed in getUserDealAlert:', error);
    throw new Error('Failed to fetch deal alert.', { cause: error });
  }
}

export async function upsertUserDealAlert(
  userId: number,
  input: {
    fragranceId: string;
    country: string;
    targetPrice: number;
    enabled: boolean;
  }
) {
  try {
    const rows = await db
      .insert(dealAlerts)
      .values({
        userId,
        fragranceId: input.fragranceId,
        country: input.country,
        targetPrice: String(input.targetPrice),
        enabled: input.enabled,
      })
      .onConflictDoUpdate({
        target: [dealAlerts.userId, dealAlerts.fragranceId, dealAlerts.country],
        set: {
          targetPrice: String(input.targetPrice),
          enabled: input.enabled,
          updatedAt: new Date(),
        },
      })
      .returning();

    const row = rows[0];
    return {
      id: row.id,
      fragranceId: row.fragranceId,
      country: row.country,
      targetPrice: Number(row.targetPrice),
      enabled: row.enabled,
    };
  } catch (error) {
    console.error('Database mutation failed in upsertUserDealAlert:', error);
    throw new Error('Failed to save deal alert.', { cause: error });
  }
}
