import { NextResponse } from "next/server";
import { requireAuthUser } from "@/src/lib/auth-server.ts";
import {
  getUserCollectionBottles,
  getUserListIds,
  toggleUserListItem,
  updateCollectionBottleFillLevel,
  type ListKind,
} from "@/src/db/user-data.ts";

export async function GET(req: Request) {
  const authUser = await requireAuthUser(req);
  if (!authUser) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const kind = searchParams.get("kind");
  const includeDetails = searchParams.get("includeDetails") === "true";

  try {
    if (includeDetails) {
      const bottles = await getUserCollectionBottles(authUser.dbUser.id);
      return NextResponse.json({
        ids: bottles.map((b) => b.fragranceId),
        bottles,
      });
    }

    if (kind === "owned" || kind === "wanted") {
      const ids = await getUserListIds(authUser.dbUser.id, kind);
      return NextResponse.json({ ids });
    }
    const [owned, wanted] = await Promise.all([
      getUserListIds(authUser.dbUser.id, "owned"),
      getUserListIds(authUser.dbUser.id, "wanted"),
    ]);
    return NextResponse.json({ owned, wanted });
  } catch (error) {
    console.error("GET /api/collection failed:", error);
    return NextResponse.json(
      { error: "Failed to load collection." },
      { status: 500 }
    );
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

  const kind = body?.kind as ListKind;
  const fragranceId = typeof body?.fragranceId === "string" ? body.fragranceId : "";
  if ((kind !== "owned" && kind !== "wanted") || !fragranceId) {
    return NextResponse.json({ error: "Invalid collection request." }, { status: 400 });
  }

  try {
    const active = await toggleUserListItem(authUser.dbUser.id, kind, fragranceId);
    return NextResponse.json({ active });
  } catch (error) {
    console.error("POST /api/collection failed:", error);
    return NextResponse.json(
      { error: "Failed to update collection." },
      { status: 500 }
    );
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

  const fragranceId = typeof body?.fragranceId === "string" ? body.fragranceId : "";
  const fillLevel = Number(body?.fillLevel);
  if (!fragranceId || !Number.isFinite(fillLevel) || fillLevel < 0 || fillLevel > 100) {
    return NextResponse.json({ error: "Invalid fill level." }, { status: 400 });
  }

  try {
    const bottle = await updateCollectionBottleFillLevel(
      authUser.dbUser.id,
      fragranceId,
      fillLevel
    );
    return NextResponse.json({ bottle });
  } catch (error) {
    console.error("PATCH /api/collection failed:", error);
    return NextResponse.json(
      { error: "Failed to update bottle fill level." },
      { status: 500 }
    );
  }
}
