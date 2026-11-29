import { cache } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { fetchFragranceByCanonicalIdFromDb } from "@/src/db/catalog.ts";
import FragranceDetail from "./detail-client";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ id: string }> };
const load = cache(async (id: string) => {
  try {
    return await fetchFragranceByCanonicalIdFromDb(id);
  } catch {
    return undefined;
  }
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const f = await load((await params).id);
  if (!f) return { title: "Fragrance not found", robots: { index: false } };
  const notes = [...f.notesTop, ...f.notesMiddle, ...f.notesBase].slice(0, 6).join(", ");
  const description = [`${f.brandName} ${f.name}`, f.concentration, f.mainAccords.slice(0, 3).join(", "), notes && `Notes: ${notes}`].filter(Boolean).join(" · ");
  return { title: `${f.brandName} ${f.name}`, description, alternates: { canonical: `/discover/${f.canonicalId}` }, openGraph: { title: `${f.brandName} ${f.name}`, description, type: "website" } };
}

export default async function Page({ params }: Props) {
  const f = await load((await params).id);
  if (!f) notFound();
  return <FragranceDetail initial={f} />;
}
