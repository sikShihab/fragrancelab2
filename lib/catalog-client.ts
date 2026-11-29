import type { CatalogPage, CatalogQuery, Fragrance, PriceRecord } from "./types";

export async function fetchCatalogPage(query: CatalogQuery, signal?: AbortSignal): Promise<CatalogPage> {
  const params = new URLSearchParams();
  if (query.query?.trim()) params.set("q", query.query.trim());
  if (query.filter && query.filter !== "All") params.set("filter", query.filter);
  params.set("page", String(query.page ?? 1));
  params.set("pageSize", String(query.pageSize ?? 500));
  const response = await fetch(`/api/catalog?${params}`, { signal });
  if (!response.ok) throw new Error("Catalog search failed");
  return response.json();
}

export async function fetchAllCatalogFragrances(pageSize = 5000): Promise<Fragrance[]> {
  try {
    const page = await fetchCatalogPage({ page: 1, pageSize });
    return page.items;
  } catch (error) {
    console.error("Failed to fetch catalog:", error);
    return [];
  }
}

export async function fetchCatalogFragrancesByIds(ids: string[]): Promise<Fragrance[]> {
  if (!ids.length) return [];
  try {
    const params = new URLSearchParams({ ids: ids.join(",") });
    const response = await fetch(`/api/catalog?${params}`);
    if (!response.ok) return [];
    const payload = await response.json();
    return Array.isArray(payload.items) ? payload.items : [];
  } catch (error) {
    console.error("Failed to fetch fragrances by ids:", error);
    return [];
  }
}

export async function fetchCatalogPrices(fragranceId?: string): Promise<PriceRecord[]> {
  try {
    const params = new URLSearchParams();
    if (fragranceId) params.set("fragranceId", fragranceId);
    const qs = params.toString();
    const response = await fetch(qs ? `/api/prices?${qs}` : "/api/prices");
    if (!response.ok) return [];
    const payload = await response.json();
    return Array.isArray(payload.items) ? payload.items : [];
  } catch (error) {
    console.error("Failed to fetch prices:", error);
    return [];
  }
}
