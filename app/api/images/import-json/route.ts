import { NextResponse } from "next/server";
import { importImagesFromJsonLink } from "@/src/db/images-import.ts";

export async function POST(req: Request) {
  let body: any;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const url = typeof body?.url === "string" ? body.url.trim() : "";
  if (!url) {
    return NextResponse.json({ error: "Enter a JSON file link." }, { status: 400 });
  }

  try {
    const result = await importImagesFromJsonLink(url);
    return NextResponse.json(result);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Could not import images from that JSON link.";
    const status = message.startsWith("Unable to save") ? 500 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
