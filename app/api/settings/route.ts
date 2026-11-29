import { NextResponse } from "next/server";
import { requireAuthUser } from "@/src/lib/auth-server.ts";
import {
  getUserSettings,
  normalizeShelfTheme,
  updateUserSettings,
} from "@/src/db/users.ts";

export async function GET(req: Request) {
  const authUser = await requireAuthUser(req);
  if (!authUser) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const settings = await getUserSettings(authUser.dbUser.id);
    return NextResponse.json({ settings });
  } catch (error) {
    console.error("GET /api/settings failed:", error);
    return NextResponse.json({ error: "Failed to load settings." }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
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

  try {
    const settings = await updateUserSettings(authUser.dbUser.id, {
      homeMarket:
        typeof body?.homeMarket === "string" && body.homeMarket.trim()
          ? body.homeMarket.trim()
          : undefined,
      shelfTheme:
        body?.shelfTheme !== undefined ? normalizeShelfTheme(body.shelfTheme) : undefined,
      dealAlertsEnabled:
        typeof body?.dealAlertsEnabled === "boolean"
          ? body.dealAlertsEnabled
          : undefined,
      recommendationContext:
        typeof body?.recommendationContext === "boolean"
          ? body.recommendationContext
          : undefined,
    });
    return NextResponse.json({ settings });
  } catch (error) {
    console.error("PATCH /api/settings failed:", error);
    return NextResponse.json({ error: "Failed to save settings." }, { status: 500 });
  }
}
