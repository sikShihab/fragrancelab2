import { NextResponse } from "next/server";
import { requireAuthUser } from "@/src/lib/auth-server.ts";
import { getUserDealAlert, upsertUserDealAlert } from "@/src/db/user-data.ts";

export async function GET(req: Request) {
  const authUser = await requireAuthUser(req);
  if (!authUser) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const fragranceId = searchParams.get("fragranceId") || "";
  const country = searchParams.get("country") || "Bangladesh";

  if (!fragranceId) {
    return NextResponse.json({ error: "fragranceId is required." }, { status: 400 });
  }

  try {
    const alert = await getUserDealAlert(authUser.dbUser.id, fragranceId, country);
    return NextResponse.json({ alert: alert ?? null });
  } catch (error) {
    console.error("GET /api/deal-alerts failed:", error);
    return NextResponse.json({ error: "Failed to load deal alert." }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const authUser = await requireAuthUser(req);
  if (!authUser) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: any;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const fragranceId = typeof body?.fragranceId === "string" ? body.fragranceId : "";
  const country = typeof body?.country === "string" && body.country ? body.country : "Bangladesh";
  const targetPrice = Number(body?.targetPrice);
  const enabled = typeof body?.enabled === "boolean" ? body.enabled : true;

  if (!fragranceId || !Number.isFinite(targetPrice) || targetPrice <= 0) {
    return NextResponse.json({ error: "Invalid deal alert payload." }, { status: 400 });
  }

  try {
    const alert = await upsertUserDealAlert(authUser.dbUser.id, {
      fragranceId,
      country,
      targetPrice,
      enabled,
    });
    return NextResponse.json({ alert });
  } catch (error) {
    console.error("POST /api/deal-alerts failed:", error);
    return NextResponse.json({ error: "Failed to save deal alert." }, { status: 500 });
  }
}
