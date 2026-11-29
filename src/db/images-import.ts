import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { eq } from 'drizzle-orm';
import { db, isDbConfigured } from './index.ts';
import { getInMemoryCatalog } from './catalog.ts';
import { brands, fragranceImages, fragrances } from './schema.ts';

function slugify(value: string): string {
  return String(value)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

function cleanImageUrl(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('/')) return trimmed;

  const candidate =
    trimmed.match(/\]\((https?:\/\/[^\s)]+)\)/)?.[1] ||
    trimmed.match(/https?:\/\/[^\s\])]+/)?.[0];
  if (!candidate) return null;

  try {
    const parsed = new URL(candidate);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:'
      ? parsed.toString()
      : null;
  } catch {
    return null;
  }
}

function isBlockedHost(hostname: string): boolean {
  const host = hostname.toLowerCase();
  if (
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host === '0.0.0.0' ||
    host === '::1' ||
    host.endsWith('.local') ||
    host.endsWith('.internal')
  ) {
    return true;
  }
  if (/^(10\.|192\.168\.|169\.254\.|127\.)/.test(host)) return true;
  const match172 = host.match(/^172\.(\d+)\./);
  if (match172) {
    const second = Number(match172[1]);
    if (second >= 16 && second <= 31) return true;
  }
  return false;
}

async function fetchJsonTextFromLink(link: string): Promise<string> {
  const trimmed = link.trim();
  if (!trimmed) {
    throw new Error('Please provide a JSON file link.');
  }

  if (trimmed.startsWith('/')) {
    const publicDir = path.resolve(process.cwd(), 'public');
    const resolved = path.resolve(publicDir, trimmed.slice(1));
    if (!resolved.startsWith(publicDir + path.sep)) {
      throw new Error('Invalid local JSON path.');
    }
    return readFile(resolved, 'utf8');
  }

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(trimmed);
  } catch {
    throw new Error('Invalid URL. Enter a valid https:// link to a JSON or JSONL file.');
  }

  if (parsedUrl.protocol !== 'http:' && parsedUrl.protocol !== 'https:') {
    throw new Error('Only http:// and https:// links are supported.');
  }
  if (isBlockedHost(parsedUrl.hostname)) {
    throw new Error('Private or local network URLs are not allowed.');
  }

  const response = await fetch(parsedUrl.toString(), {
    signal: AbortSignal.timeout(15000),
    headers: { Accept: 'application/json, text/plain, */*' },
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch JSON file (HTTP ${response.status}).`);
  }

  const text = await response.text();
  if (text.length > 15 * 1024 * 1024) {
    throw new Error('JSON file is too large (max 15MB).');
  }
  return text;
}

interface ParsedEntry {
  key?: string;
  canonicalId?: string;
  brandName?: string;
  name?: string;
  concentration?: string;
  gender?: string;
  sourceUrl: string | null;
  thumbnailUrl: string | null;
}

function extractEntryFromObject(obj: Record<string, any>, fallbackKey?: string): ParsedEntry | null {
  const sourceUrl =
    cleanImageUrl(obj.sourceUrl) ||
    cleanImageUrl(obj.source_url) ||
    cleanImageUrl(obj.imageUrl) ||
    cleanImageUrl(obj.image_url) ||
    cleanImageUrl(obj.image) ||
    cleanImageUrl(obj.picture) ||
    cleanImageUrl(obj.photo) ||
    cleanImageUrl(obj.bottleImage) ||
    cleanImageUrl(obj.img);

  const thumbnailUrl =
    cleanImageUrl(obj.thumbnailUrl) ||
    cleanImageUrl(obj.thumbnail_url) ||
    cleanImageUrl(obj.thumbnail) ||
    cleanImageUrl(obj.thumb) ||
    sourceUrl;

  if (!sourceUrl && !thumbnailUrl) return null;

  const canonicalId =
    typeof obj.canonicalId === 'string'
      ? obj.canonicalId
      : typeof obj.canonical_id === 'string'
        ? obj.canonical_id
        : typeof obj.slug === 'string'
          ? obj.slug
          : typeof obj.id === 'string'
            ? obj.id
            : fallbackKey;

  const brandName =
    typeof obj.brandName === 'string'
      ? obj.brandName
      : typeof obj.brand === 'string'
        ? obj.brand
        : undefined;

  const name = typeof obj.name === 'string' ? obj.name : undefined;

  return {
    key: fallbackKey,
    canonicalId,
    brandName,
    name,
    concentration: typeof obj.concentration === 'string' ? obj.concentration : undefined,
    gender: typeof obj.gender === 'string' ? obj.gender : undefined,
    sourceUrl: sourceUrl || thumbnailUrl,
    thumbnailUrl: thumbnailUrl || sourceUrl,
  };
}

function parseJsonOrJsonl(rawText: string): ParsedEntry[] {
  const trimmed = rawText.trim();
  if (!trimmed) return [];

  try {
    const parsed = JSON.parse(trimmed);
    const list = Array.isArray(parsed)
      ? parsed
      : Array.isArray(parsed?.items)
        ? parsed.items
        : Array.isArray(parsed?.fragrances)
          ? parsed.fragrances
          : Array.isArray(parsed?.data)
            ? parsed.data
            : null;

    if (list) {
      return (list as unknown[])
        .map((item): ParsedEntry | null =>
          item && typeof item === 'object' ? extractEntryFromObject(item as Record<string, any>) : null
        )
        .filter((e: ParsedEntry | null): e is ParsedEntry => Boolean(e));
    }

    if (parsed && typeof parsed === 'object') {
      const entries: ParsedEntry[] = [];
      for (const [key, val] of Object.entries(parsed)) {
        if (typeof val === 'string') {
          const url = cleanImageUrl(val);
          if (url) {
            entries.push({
              key,
              canonicalId: slugify(key),
              name: key,
              sourceUrl: url,
              thumbnailUrl: url,
            });
          }
        } else if (val && typeof val === 'object') {
          const item = extractEntryFromObject(val as Record<string, any>, key);
          if (item) entries.push(item);
        }
      }
      return entries;
    }
  } catch {
    // Fall through to JSONL parsing
  }

  const entries: ParsedEntry[] = [];
  for (const line of trimmed.split(/\r?\n/)) {
    const cleanLine = line.trim();
    if (!cleanLine) continue;
    try {
      const obj = JSON.parse(cleanLine);
      if (obj && typeof obj === 'object') {
        const entry = extractEntryFromObject(obj as Record<string, any>);
        if (entry) entries.push(entry);
      }
    } catch {
      // Skip malformed JSONL lines
    }
  }
  return entries;
}

export async function importImagesFromJsonLink(link: string) {
  const rawText = await fetchJsonTextFromLink(link);
  const entries = parseJsonOrJsonl(rawText).slice(0, 2000);

  if (!entries.length) {
    throw new Error(
      'No valid fragrance image entries found in that JSON file. Include fields like canonicalId (or brand + name) and image/imageUrl/picture/thumbnail.'
    );
  }

  try {
    const existingRows = await db
      .select({
        id: fragrances.id,
        canonicalId: fragrances.canonicalId,
        name: fragrances.name,
        brandName: brands.name,
      })
      .from(fragrances)
      .innerJoin(brands, eq(fragrances.brandId, brands.id));

    const byCanonical = new Map<string, string>();
    const bySlugName = new Map<string, string>();

    for (const row of existingRows) {
      byCanonical.set(row.canonicalId.toLowerCase(), row.id);
      byCanonical.set(slugify(`${row.brandName} ${row.name}`), row.id);
      bySlugName.set(slugify(row.name), row.id);
    }

    let updatedImages = 0;
    let createdFragrances = 0;

    for (const entry of entries) {
      const candidates = [
        entry.canonicalId?.toLowerCase(),
        entry.canonicalId ? slugify(entry.canonicalId) : undefined,
        entry.key ? slugify(entry.key) : undefined,
        entry.brandName && entry.name ? slugify(`${entry.brandName} ${entry.name}`) : undefined,
      ].filter(Boolean) as string[];

      let fragranceId = candidates.map((c) => byCanonical.get(c)).find(Boolean);
      if (!fragranceId && entry.name) {
        fragranceId = bySlugName.get(slugify(entry.name));
      }

      if (!fragranceId && entry.brandName && entry.name) {
        const canonical = entry.canonicalId
          ? slugify(entry.canonicalId)
          : slugify(`${entry.brandName} ${entry.name}`);
        if (canonical) {
          await db
            .insert(brands)
            .values({ name: entry.brandName, aliases: [] })
            .onConflictDoNothing({ target: brands.name });

          const [brandRow] = await db
            .select({ id: brands.id })
            .from(brands)
            .where(eq(brands.name, entry.brandName))
            .limit(1);

          if (brandRow) {
            await db
              .insert(fragrances)
              .values({
                brandId: brandRow.id,
                name: entry.name,
                canonicalId: canonical,
                aliases: [entry.name],
                concentration: entry.concentration ?? null,
                gender: entry.gender ?? null,
                source: 'json_link',
                license: 'User-provided JSON link',
              })
              .onConflictDoNothing({ target: fragrances.canonicalId });

            const [createdRow] = await db
              .select({ id: fragrances.id })
              .from(fragrances)
              .where(eq(fragrances.canonicalId, canonical))
              .limit(1);

            if (createdRow) {
              fragranceId = createdRow.id;
              byCanonical.set(canonical, fragranceId);
              bySlugName.set(slugify(entry.name), fragranceId);
              createdFragrances += 1;
            }
          }
        }
      }

      if (!fragranceId) continue;

      await db
        .insert(fragranceImages)
        .values({
          fragranceId,
          sourceUrl: entry.sourceUrl,
          thumbnailUrl: entry.thumbnailUrl,
          provider: 'json_link',
          licenseStatus: 'authorized',
          attribution: 'Imported from JSON link',
          verified: true,
          lastChecked: new Date(),
          imageType: 'bottle',
          priority: 100,
          availabilityStatus: 'available',
        })
        .onConflictDoUpdate({
          target: [fragranceImages.fragranceId, fragranceImages.provider],
          set: {
            sourceUrl: entry.sourceUrl,
            thumbnailUrl: entry.thumbnailUrl,
            licenseStatus: 'authorized',
            verified: true,
            lastChecked: new Date(),
            priority: 100,
            availabilityStatus: 'available',
          },
        });

      updatedImages += 1;
    }

    return {
      parsed: entries.length,
      updatedImages,
      createdFragrances,
    };
  } catch (error) {
    console.error('Failed to import images from JSON link:', error);
    throw new Error('Unable to save imported fragrance images.', { cause: error });
  }
}
