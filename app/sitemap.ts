import type { MetadataRoute } from "next";
import { fragrances as mock } from "@/lib/mock-data";
import { fetchAllFragrancesFromDb } from "@/src/db/catalog.ts";
import { siteUrl } from "@/lib/site";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const pages = ["", "/discover", "/compare", "/deal-lab"].map((p) => ({ url: `${base}${p}` }));
  let ids: string[] = mock.map((f) => f.canonicalId);
  try {
    const items = await fetchAllFragrancesFromDb(5000);
    if (items.length) ids = items.map((r) => r.canonicalId);
  } catch {
    // Fallback to seed canonical IDs if DB is unreachable at generation time
  }
  return [...pages, ...ids.map((id) => ({ url: `${base}/discover/${id}` }))];
}
