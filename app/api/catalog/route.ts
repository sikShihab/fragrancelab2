import { NextResponse } from "next/server";
import {
  fetchFragrancesByIdsFromDb,
  searchCatalogPageFromDb,
} from "@/src/db/catalog.ts";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const idsParam = searchParams.get("ids");

  try {
    if (idsParam !== null) {
      const ids = idsParam
        .split(",")
        .map((id) => id.trim())
        .filter(Boolean)
        .slice(0, 200);
      const items = await fetchFragrancesByIdsFromDb(ids);
      return NextResponse.json({ items, total: items.length, page: 1, pageSize: items.length || 24 });
    }

    const page = await searchCatalogPageFromDb({
      query: searchParams.get("q") ?? undefined,
      filter: searchParams.get("filter") ?? undefined,
      page: Number(searchParams.get("page") ?? 1),
      pageSize: Number(searchParams.get("pageSize") ?? 500),
    });
    return NextResponse.json(page);
  } catch (error) {
    console.error("GET /api/catalog failed:", error);
    return NextResponse.json({ error: "Failed to load fragrance catalog." }, { status: 500 });
  }
}
