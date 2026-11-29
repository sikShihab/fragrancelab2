"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { fetchCatalogFragrancesByIds, fetchCatalogPrices } from "@/lib/catalog-client";
import { toggleId } from "@/lib/collection-client";
import { useCollectionIds } from "@/lib/use-collection";
import type { Fragrance, PriceRecord } from "@/lib/types";
import { FragranceImage } from "@/app/components/FragranceImage";
import { resolveFragranceImage, showDevBadge } from "@/lib/fragrance-images";
import { ScentPyramid } from "@/app/components/ScentPyramid";
import { AccordBars } from "@/app/components/AccordBars";
import { SeasonDaypartRings } from "@/app/components/SeasonDaypartRings";
import { PerformanceHistograms } from "@/app/components/PerformanceHistograms";

export default function FragranceDetail({ initial }: { initial: Fragrance }) {
  const f = initial;
  const [prices, setPrices] = useState<PriceRecord[]>([]);
  const [shelfFragrances, setShelfFragrances] = useState<Fragrance[]>([]);
  const { owned, wanted } = useCollectionIds();

  useEffect(() => {
    fetchCatalogPrices(f.id).then(setPrices);
  }, [f.id]);

  useEffect(() => {
    if (owned.length > 0) {
      fetchCatalogFragrancesByIds(owned).then(setShelfFragrances);
    } else {
      setShelfFragrances([]);
    }
  }, [owned]);

  const isOwned = owned.includes(f.id);
  const isWanted = wanted.includes(f.id);
  const resolvedImage = resolveFragranceImage(f, "detail");

  return (
    <div className="dark-surface min-h-screen bg-[#0B0B0B] text-[#FAF9F6]">
      <section className="mx-auto max-w-[1320px] px-5 py-12 sm:px-8 lg:py-16">
        <div className="grid gap-10 lg:grid-cols-[0.78fr_1.22fr]">
          <div className="lg:sticky lg:top-28 lg:self-start">
            <div className="relative flex aspect-[1/1.08] items-center justify-center overflow-hidden rounded-[34px] border border-white/10 bg-gradient-to-br from-[#171614] via-[#101010] to-[#1a1815] shadow-[0_30px_90px_rgba(0,0,0,0.6)]">
              <div
                className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_35%,rgba(212,198,168,0.14),transparent_62%)]"
                aria-hidden="true"
              />
              <FragranceImage
                fragrance={f}
                variant="detail"
                alt={`${f.brandName} ${f.name}`}
                className="relative z-10 h-[86%] w-[78%] object-contain drop-shadow-[0_24px_38px_rgba(0,0,0,0.65)]"
                placeholderClassName="flex h-[78%] w-[62%] flex-col items-center justify-center gap-2 rounded-[24px] border border-dashed border-white/20 bg-white/[0.03] p-6 text-center text-[#FAF9F6]"
              />
              {resolvedImage?.isDevelopmentReference && showDevBadge() ? (
                <span className="absolute left-4 top-4 z-20 rounded-full border border-white/15 bg-black/70 px-3 py-1.5 text-xs font-semibold tracking-[0.12em] text-[#D4C6A8]">
                  DEV REFERENCE
                </span>
              ) : null}
            </div>
            {resolvedImage?.isDevelopmentReference ? (
              <p className="mt-3 text-xs text-[#FAF9F6]/60">
                Photo via Fragrantica dataset (reference only)
              </p>
            ) : null}
          </div>

          <div className="space-y-7">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-[#D4C6A8]">
                {f.brandLogoUrl ? (
                  <img
                    src={f.brandLogoUrl}
                    alt={f.brandName}
                    className="max-h-5 max-w-[110px] object-contain brightness-0 invert opacity-80"
                  />
                ) : (
                  <span>{f.brandName}</span>
                )}
              </div>
              <h1 className="mt-3 font-display text-4xl font-semibold tracking-[-0.04em] text-[#FAF9F6] sm:text-6xl">
                {f.name}
              </h1>
              <p className="mt-3 text-sm text-[#FAF9F6]/65">
                {[f.concentration, f.gender, f.year ? String(f.year) : null]
                  .filter(Boolean)
                  .join(" · ") || "Concentration pending"}
              </p>
              {f.description ? (
                <p className="mt-4 max-w-2xl text-sm leading-relaxed text-[#FAF9F6]/75">
                  {f.description}
                </p>
              ) : null}
            </div>

            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => toggleId("owned", f.id)}
                className={`rounded-full border px-5 py-3 text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-[#D4C6A8] focus-visible:outline-offset-2 ${
                  isOwned
                    ? "border-[#D4C6A8] bg-[#D4C6A8] text-[#0B0B0B] shadow-[0_0_24px_rgba(212,198,168,0.35)]"
                    : "border-white/20 bg-white/[0.06] text-[#FAF9F6] hover:border-[#D4C6A8]"
                }`}
              >
                {isOwned ? "✓ In your collection" : "Add to Collection"}
              </button>
              <button
                type="button"
                onClick={() => toggleId("wanted", f.id)}
                className={`rounded-full border px-5 py-3 text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-[#D4C6A8] focus-visible:outline-offset-2 ${
                  isWanted
                    ? "border-[#D4C6A8] bg-[#D4C6A8] text-[#0B0B0B] shadow-[0_0_24px_rgba(212,198,168,0.35)]"
                    : "border-white/20 bg-white/[0.06] text-[#FAF9F6] hover:border-[#D4C6A8]"
                }`}
              >
                {isWanted ? "♡ On your wishlist" : "Want to Buy"}
              </button>
              <Link
                href={`/compare?a=${f.canonicalId}`}
                className="rounded-full border border-white/20 bg-white/[0.06] px-5 py-3 text-xs font-semibold text-[#FAF9F6] transition hover:border-[#D4C6A8] focus-visible:outline-2 focus-visible:outline-[#D4C6A8] focus-visible:outline-offset-2"
              >
                Compare
              </Link>
              <Link
                href="/ask"
                className="rounded-full border border-white/20 bg-white/[0.06] px-5 py-3 text-xs font-semibold text-[#FAF9F6] transition hover:border-[#D4C6A8] focus-visible:outline-2 focus-visible:outline-[#D4C6A8] focus-visible:outline-offset-2"
              >
                Ask FragranceLab
              </Link>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-5 backdrop-blur-xl">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#D4C6A8]">
                  Rating
                </p>
                <p className="mt-2 font-display text-3xl text-[#FAF9F6]">
                  {f.rating ? f.rating.toFixed(1) : "—"}
                </p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-5 backdrop-blur-xl">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#D4C6A8]">
                  Longevity
                </p>
                <p className="mt-2 text-sm text-[#FAF9F6]">
                  {f.longevity || "Not enough data"}
                </p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-5 backdrop-blur-xl">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#D4C6A8]">
                  Sillage
                </p>
                <p className="mt-2 text-sm text-[#FAF9F6]">
                  {f.sillage || "Not enough data"}
                </p>
              </div>
            </div>

            <ScentPyramid fragrance={f} shelfFragrances={shelfFragrances} />

            <AccordBars
              accords={
                f.mainAccordsWeighted?.length
                  ? f.mainAccordsWeighted
                  : f.mainAccords.map((name) => ({ name, weight: null }))
              }
              fragranceName={f.name}
            />

            <SeasonDaypartRings
              seasonVotes={f.seasonVotes}
              daypartVotes={f.daypartVotes}
              fragranceName={f.name}
            />

            <PerformanceHistograms
              fragranceName={f.name}
              longevityLabel={f.longevity}
              longevityAvg={f.longevityAvg}
              longevityHistogram={f.longevityHistogram}
              sillageLabel={f.sillage}
              sillageAvg={f.sillageAvg}
              sillageHistogram={f.sillageHistogram}
            />

            <section className="rounded-[28px] border border-white/10 bg-white/[0.04] p-6 backdrop-blur-xl sm:p-7">
              <h2 className="font-display text-2xl font-semibold text-[#FAF9F6]">
                Observed prices
              </h2>
              <div className="mt-4 divide-y divide-white/10 rounded-2xl border border-white/10 bg-black/30">
                {prices.length ? (
                  prices.map((p) => (
                    <div key={p.id} className="flex items-center justify-between gap-4 p-5">
                      <div>
                        <p className="font-medium text-[#FAF9F6]">{p.retailerName}</p>
                        <p className="mt-1 text-xs text-[#FAF9F6]/65">
                          {p.country} · {p.bottleSizeMl ?? 100}ml
                        </p>
                      </div>
                      <p className="font-display text-2xl text-[#D4C6A8]">
                        {p.currency} {p.price.toLocaleString()}
                      </p>
                    </div>
                  ))
                ) : (
                  <div className="p-6 text-sm text-[#FAF9F6]/65">
                    No verified price records yet.
                  </div>
                )}
              </div>
            </section>
          </div>
        </div>
      </section>
    </div>
  );
}
