import { asc, desc, eq, inArray } from 'drizzle-orm';
import { db, isDbConfigured } from './index.ts';
import { brands, fragranceImages, fragrances, priceRecords } from './schema.ts';
import {
  fragrances as mockFragrances,
  priceRecords as mockPriceRecords,
} from '../../lib/mock-data.ts';
import type {
  CatalogPage,
  CatalogQuery,
  Fragrance,
  FragranceImage,
  PriceRecord,
  PriceSource,
  WeightedTerm,
} from '../../lib/types.ts';

declare global {
  var _mockCatalogFragrances: Fragrance[] | undefined;
}

export function getInMemoryCatalog(): Fragrance[] {
  if (!global._mockCatalogFragrances) {
    global._mockCatalogFragrances = mockFragrances.map((f) => ({
      ...f,
      images: f.images ? [...f.images] : [],
    }));
  }
  return global._mockCatalogFragrances;
}

function asWeightedList(v: unknown): WeightedTerm[] {
  if (!Array.isArray(v)) return [];
  return v
    .map((x: any) => ({ name: String(x?.name ?? ''), weight: x?.weight ?? x?.strength ?? null }))
    .filter((x) => x.name);
}

function namesByWeight(v: unknown, limit = 12): string[] {
  return asWeightedList(v)
    .sort((a, b) => (b.weight ?? 0) - (a.weight ?? 0))
    .slice(0, limit)
    .map((t) => t.name);
}

function topVoteKeys(v: unknown, limit = 3): string[] {
  if (!v || typeof v !== 'object') return [];
  return Object.entries(v as Record<string, number>)
    .sort((a, b) => (b[1] ?? 0) - (a[1] ?? 0))
    .slice(0, limit)
    .map(([k]) => k.replace(/_/g, ' '));
}

function mapFragrance(
  row: typeof fragrances.$inferSelect,
  brand: typeof brands.$inferSelect,
  images: (typeof fragranceImages.$inferSelect)[] = []
): Fragrance {
  const hasTiers =
    row.notesTop.length > 0 || row.notesMiddle.length > 0 || row.notesBase.length > 0;

  return {
    id: row.id,
    brandId: row.brandId,
    brandName: brand.name,
    brandLogoUrl: brand.logoUrl ?? undefined,
    name: row.name,
    concentration: row.concentration ?? undefined,
    canonicalId: row.canonicalId,
    aliases: row.aliases ?? [],
    gender: row.gender ?? undefined,
    year: row.year ?? undefined,

    notesTop: hasTiers ? namesByWeight(row.notesTop) : namesByWeight(row.notesFlat),
    notesMiddle: hasTiers ? namesByWeight(row.notesMiddle) : [],
    notesBase: hasTiers ? namesByWeight(row.notesBase) : [],
    mainAccords: namesByWeight(row.mainAccords, 8),
    notesTopWeighted: asWeightedList(hasTiers ? row.notesTop : row.notesFlat),
    notesMiddleWeighted: asWeightedList(row.notesMiddle),
    notesBaseWeighted: asWeightedList(row.notesBase),
    mainAccordsWeighted: asWeightedList(row.mainAccords),

    season: topVoteKeys(row.seasons, 2),
    occasion: topVoteKeys(row.daypart, 2),
    longevity: row.longevityLabel ?? undefined,
    sillage: row.sillageLabel ?? undefined,

    rating: row.ratingAvg != null ? Number(row.ratingAvg) : undefined,
    ratingCount: row.ratingCount ?? row.peopleCount ?? 0,
    source: row.source,
    sourceUrl: row.sourceUrl ?? undefined,
    images: images.map(
      (img): FragranceImage => ({
        id: img.id,
        fragranceId: img.fragranceId,
        sourceUrl: img.sourceUrl ?? undefined,
        thumbnailUrl: img.thumbnailUrl ?? undefined,
        provider: img.provider,
        licenseStatus: img.licenseStatus as FragranceImage['licenseStatus'],
        attribution: img.attribution ?? undefined,
        verified: img.verified,
        lastChecked: img.lastChecked?.toISOString(),
        imageType: img.imageType as FragranceImage['imageType'],
        priority: img.priority,
        availabilityStatus: img.availabilityStatus as FragranceImage['availabilityStatus'],
      })
    ),
    lastUpdated: row.lastUpdated?.toISOString() ?? new Date().toISOString(),
    collection: row.collection ?? undefined,
    description: row.description ?? undefined,
    popularityMagnitude: row.popularityMagnitude ?? undefined,
    peopleCount: row.peopleCount ?? undefined,
    relation:
      row.relationHave != null || row.relationHad != null || row.relationWant != null
        ? { have: row.relationHave, had: row.relationHad, want: row.relationWant }
        : undefined,
    communityGender:
      Object.keys(row.communityGender ?? {}).length > 0 ? row.communityGender : undefined,
    seasonVotes: row.seasons,
    daypartVotes: row.daypart,
    longevityAvg: row.longevityAvg != null ? Number(row.longevityAvg) : undefined,
    sillageAvg: row.sillageAvg != null ? Number(row.sillageAvg) : undefined,
    ratingHistogram: row.ratingHistogram?.length ? row.ratingHistogram : undefined,
    longevityHistogram: row.longevityHistogram?.length ? row.longevityHistogram : undefined,
    sillageHistogram: row.sillageHistogram?.length ? row.sillageHistogram : undefined,
  };
}

function mapPrice(row: typeof priceRecords.$inferSelect): PriceRecord {
  return {
    id: row.id,
    fragranceId: row.fragranceId,
    retailerName: row.retailerName ?? 'Unknown retailer',
    country: row.country,
    currency: row.currency,
    price: Number(row.price),
    bottleSizeMl: row.bottleSizeMl ?? undefined,
    url: row.url ?? undefined,
    source: (row.source as PriceSource) || 'scraped',
    matchConfidence: row.matchConfidence != null ? Number(row.matchConfidence) : undefined,
    lastUpdated: row.lastUpdated?.toISOString() ?? new Date().toISOString(),
  };
}

async function fetchImagesMap(fragranceIds: string[]) {
  const map = new Map<string, (typeof fragranceImages.$inferSelect)[]>();
  if (!fragranceIds.length) return map;
  const rows = await db
    .select()
    .from(fragranceImages)
    .where(inArray(fragranceImages.fragranceId, fragranceIds));
  for (const img of rows) {
    const list = map.get(img.fragranceId) ?? [];
    list.push(img);
    map.set(img.fragranceId, list);
  }
  return map;
}

export async function fetchAllFragrancesFromDb(limit = 5000): Promise<Fragrance[]> {
  if (!isDbConfigured) {
    return getInMemoryCatalog().slice(0, limit);
  }
  try {
    const rows = await db
      .select({ fragrance: fragrances, brand: brands })
      .from(fragrances)
      .innerJoin(brands, eq(fragrances.brandId, brands.id))
      .orderBy(
        desc(fragrances.popularityMagnitude),
        desc(fragrances.ratingCount),
        asc(fragrances.name)
      )
      .limit(limit);

    const imgMap = await fetchImagesMap(rows.map((r) => r.fragrance.id));
    return rows.map((r) => mapFragrance(r.fragrance, r.brand, imgMap.get(r.fragrance.id) ?? []));
  } catch (error) {
    console.error('Database query failed in fetchAllFragrancesFromDb:', error);
    throw new Error('Failed to load fragrance catalog.', { cause: error });
  }
}

export async function searchCatalogPageFromDb(query: CatalogQuery = {}): Promise<CatalogPage> {
  const pageSize = Math.min(Math.max(Number(query.pageSize) || 500, 1), 5000);
  const page = Math.max(Number(query.page) || 1, 1);

  try {
    const all = await fetchAllFragrancesFromDb(5000);
    const filterValue = query.filter && query.filter !== 'All' ? query.filter : '';
    const terms = `${query.query ?? ''} ${filterValue}`
      .trim()
      .toLowerCase()
      .split(/\s+/)
      .filter(Boolean);

    const matched = !terms.length
      ? all
      : all.filter((f) => {
          const haystack = [
            f.brandName,
            f.name,
            f.canonicalId,
            ...f.aliases,
            ...f.notesTop,
            ...f.notesMiddle,
            ...f.notesBase,
            ...f.mainAccords,
            ...f.season,
            ...f.occasion,
          ]
            .join(' ')
            .toLowerCase();
          return terms.every((term) => haystack.includes(term));
        });

    return {
      items: matched.slice((page - 1) * pageSize, page * pageSize),
      total: matched.length,
      page,
      pageSize,
    };
  } catch (error) {
    console.error('Database query failed in searchCatalogPageFromDb:', error);
    throw new Error('Failed to search fragrance catalog.', { cause: error });
  }
}

export async function fetchFragrancesByIdsFromDb(ids: string[]): Promise<Fragrance[]> {
  if (!ids.length) return [];
  if (!isDbConfigured) {
    const catalog = getInMemoryCatalog();
    const byId = new Map<string, Fragrance>();
    for (const f of catalog) {
      byId.set(f.id, f);
      byId.set(f.canonicalId, f);
    }
    return ids.map((id) => byId.get(id)).filter(Boolean) as Fragrance[];
  }
  try {
    const rows = await db
      .select({ fragrance: fragrances, brand: brands })
      .from(fragrances)
      .innerJoin(brands, eq(fragrances.brandId, brands.id))
      .where(inArray(fragrances.id, ids));

    const imgMap = await fetchImagesMap(rows.map((r) => r.fragrance.id));
    const byId = new Map(
      rows.map((r) => [
        r.fragrance.id,
        mapFragrance(r.fragrance, r.brand, imgMap.get(r.fragrance.id) ?? []),
      ])
    );
    return ids.map((id) => byId.get(id)).filter(Boolean) as Fragrance[];
  } catch (error) {
    console.error('Database query failed in fetchFragrancesByIdsFromDb:', error);
    throw new Error('Failed to fetch selected fragrances.', { cause: error });
  }
}

export async function fetchFragranceByCanonicalIdFromDb(
  canonicalId: string
): Promise<Fragrance | undefined> {
  if (!isDbConfigured) {
    return getInMemoryCatalog().find(
      (f) => f.canonicalId === canonicalId || f.id === canonicalId
    );
  }
  try {
    const rows = await db
      .select({ fragrance: fragrances, brand: brands })
      .from(fragrances)
      .innerJoin(brands, eq(fragrances.brandId, brands.id))
      .where(eq(fragrances.canonicalId, canonicalId))
      .limit(1);

    if (!rows[0]) return undefined;
    const imgMap = await fetchImagesMap([rows[0].fragrance.id]);
    return mapFragrance(
      rows[0].fragrance,
      rows[0].brand,
      imgMap.get(rows[0].fragrance.id) ?? []
    );
  } catch (error) {
    console.error('Database query failed in fetchFragranceByCanonicalIdFromDb:', error);
    throw new Error('Failed to load fragrance details.', { cause: error });
  }
}

export async function fetchPriceRecordsFromDb(fragranceId?: string): Promise<PriceRecord[]> {
  if (!isDbConfigured) {
    return fragranceId
      ? mockPriceRecords.filter((p) => p.fragranceId === fragranceId)
      : mockPriceRecords;
  }
  try {
    const rows = fragranceId
      ? await db.select().from(priceRecords).where(eq(priceRecords.fragranceId, fragranceId))
      : await db.select().from(priceRecords);
    return rows.map(mapPrice);
  } catch (error) {
    console.error('Database query failed in fetchPriceRecordsFromDb:', error);
    throw new Error('Failed to load price records.', { cause: error });
  }
}
