import { NextResponse } from "next/server";
import { fetchPriceRecordsFromDb } from "@/src/db/catalog.ts";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const fragranceId = searchParams.get("fragranceId") || undefined;

  try {
    const records = await fetchPriceRecordsFromDb(fragranceId);
    return NextResponse.json({ items: records });
  } catch (error) {
    console.error("GET /api/prices failed:", error);
    return NextResponse.json({ error: "Failed to load price records." }, { status: 500 });
  }
}
