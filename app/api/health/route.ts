import { NextResponse } from "next/server";
import { db, isDbConfigured } from "@/src/db/index.ts";
import { brands } from "@/src/db/schema.ts";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!isDbConfigured) {
    return NextResponse.json({ ok: true, mode: "mock" });
  }
  try {
    await db.select({ id: brands.id }).from(brands).limit(1);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Health check failed:", error);
    return NextResponse.json({ ok: false }, { status: 503 });
  }
}
