"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { fetchCatalogFragrancesByIds } from "@/lib/catalog-client";
import {
  getShelfTheme,
  setBottleFillLevel,
  setShelfTheme,
} from "@/lib/collection-client";
import { useCollectionIds } from "@/lib/use-collection";
import type { Fragrance, ShelfTheme } from "@/lib/types";
import { FragranceImage } from "@/app/components/FragranceImage";

const THEMES: { id: ShelfTheme; label: string }[] = [
  { id: "dark_walnut", label: "Dark Walnut" },
  { id: "marble", label: "Marble" },
  { id: "glass", label: "Glass" },
];

export default function CollectionPage() {
  const [fragrances, setFragrances] = useState<Fragrance[]>([]);
  const [theme, setTheme] = useState<ShelfTheme>("dark_walnut");
  const [draftLevels, setDraftLevels] = useState<Record<string, number>>({});
  const { owned: ids, fillLevels, loaded } = useCollectionIds();

  useEffect(() => {
    getShelfTheme().then(setTheme);
  }, []);

  useEffect(() => {
    setDraftLevels(fillLevels);
  }, [fillLevels]);

  useEffect(() => {
    if (ids.length) fetchCatalogFragrancesByIds(ids).then(setFragrances);
    else setFragrances([]);
  }, [ids]);

  const owned = useMemo(() => fragrances.filter((f) => ids.includes(f.id)), [fragrances, ids]);
  const accords = owned.flatMap((f) => f.mainAccords);
  const warm = accords.filter((a) => ["sweet", "amber", "vanilla", "warm spicy", "coffee"].includes(a)).length;
  const cool = accords.filter((a) => ["fresh", "citrus", "aromatic", "aquatic"].includes(a)).length;

  async function handleThemeChange(nextTheme: ShelfTheme) {
    setTheme(nextTheme);
    await setShelfTheme(nextTheme);
  }

  return (
    <section className="dark-surface bg-[#0B0B0B] text-[#FAF9F6]">
      <div className="mx-auto max-w-[1320px] px-5 py-12 sm:px-8 lg:py-16">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#D4C6A8]">
              My Collection
            </p>
            <h1 className="mt-3 font-display text-5xl font-semibold tracking-[-0.04em] sm:text-6xl">
              Your shelf.
              <br />
              <span className="text-[#FAF9F6]/60">Your rules.</span>
            </h1>
            <p className="mt-4 text-sm text-[#FAF9F6]/70">
              {owned.length} fragrances tracked · {warm >= cool ? "warm / evening leaning" : "fresh / daytime leaning"}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div
              role="group"
              aria-label="Shelf material theme"
              className="flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.04] p-1.5 backdrop-blur-md"
            >
              {THEMES.map((option) => {
                const active = theme === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => handleThemeChange(option.id)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-[#D4C6A8] focus-visible:outline-offset-2 ${
                      active
                        ? "bg-[#D4C6A8] text-[#0B0B0B]"
                        : "text-[#FAF9F6]/75 hover:text-[#FAF9F6]"
                    }`}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>
            <Link
              href="/discover"
              className="rounded-full border border-white/20 bg-white/[0.06] px-5 py-2.5 text-xs font-semibold text-[#FAF9F6] transition hover:border-[#D4C6A8] focus-visible:outline-2 focus-visible:outline-[#D4C6A8] focus-visible:outline-offset-2"
            >
              + Add fragrance
            </Link>
            <Link
              href="/ask"
              className="rounded-full border border-[#D4C6A8] bg-[#D4C6A8] px-5 py-2.5 text-xs font-semibold text-[#0B0B0B] transition hover:opacity-90 focus-visible:outline-2 focus-visible:outline-[#D4C6A8] focus-visible:outline-offset-2"
            >
              Ask my shelf ↗
            </Link>
          </div>
        </div>
      </div>

      <div className="shelf-room">
        <div className="room-glow" />
        <div className="shelf-header !text-xs !text-[#FAF9F6]/65">
          <span>FRAGRANCELAB PRIVATE SHELF</span>
          <span>
            {owned.length} bottles · {THEMES.find((t) => t.id === theme)?.label}
          </span>
        </div>

        <div className={`shelf-unit theme-${theme}`}>
          <div className="shelf-top-light" />
          {Array.from({ length: Math.max(3, Math.ceil(owned.length / 4)) }, (_, row) => row).map((row) => (
            <div className="shelf-row !min-h-[260px]" key={row}>
              <div className="shelf-light" />
              <div className="shelf-bottles !h-auto items-end">
                {owned.slice(row * 4, row * 4 + 4).map((f) => {
                  const fill = draftLevels[f.id] ?? fillLevels[f.id] ?? 100;
                  const sliderId = `fill-slider-${f.id}`;

                  return (
                    <div key={f.id} className="shelf-bottle !w-[160px] shrink-0">
                      <Link
                        href={`/discover/${f.canonicalId}`}
                        className="block rounded-xl focus-visible:outline-2 focus-visible:outline-[#D4C6A8] focus-visible:outline-offset-2"
                      >
                        <div className="bottle-photo relative overflow-hidden rounded-xl border border-white/10 bg-black/25 p-2">
                          <div
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#B8A67F]/45 via-[#D4C6A8]/30 to-[#D4C6A8]/15 transition-[height] duration-300"
                            style={{ height: `${fill}%` }}
                          >
                            <div className="h-[2px] w-full bg-[#D4C6A8]/80 shadow-[0_0_10px_rgba(212,198,168,0.8)]" />
                          </div>
                          <FragranceImage
                            fragrance={f}
                            variant="shelf"
                            alt={`${f.brandName} ${f.name}`}
                            className="relative z-10 max-h-[112px] max-w-[100px] object-contain drop-shadow-[0_14px_18px_rgba(0,0,0,0.6)]"
                            placeholderClassName="photo-placeholder small relative z-10 !text-xs"
                          />
                        </div>
                        <div className="bottle-label !text-[#FAF9F6]/80">
                          <small className="!text-xs !tracking-[0.08em] !text-[#D4C6A8]">
                            {f.brandName}
                          </small>
                          <b className="!text-xs !font-semibold !text-[#FAF9F6]">{f.name}</b>
                        </div>
                      </Link>

                      <div className="mt-2.5 px-1">
                        <div className="flex items-center justify-between text-xs text-[#FAF9F6]/75">
                          <label htmlFor={sliderId} className="text-xs">
                            Fill
                          </label>
                          <span className="tabular-nums text-[#D4C6A8]">{fill}%</span>
                        </div>
                        <input
                          id={sliderId}
                          type="range"
                          min={0}
                          max={100}
                          value={fill}
                          aria-label={`${f.brandName} ${f.name} fill level percentage`}
                          onChange={(e) => {
                            const next = Number(e.target.value);
                            setDraftLevels((prev) => ({ ...prev, [f.id]: next }));
                          }}
                          onMouseUp={(e) =>
                            setBottleFillLevel(f.id, Number((e.target as HTMLInputElement).value))
                          }
                          onTouchEnd={(e) =>
                            setBottleFillLevel(f.id, Number((e.target as HTMLInputElement).value))
                          }
                          onKeyUp={(e) =>
                            setBottleFillLevel(f.id, Number((e.target as HTMLInputElement).value))
                          }
                          className="mt-1 h-1.5 w-full cursor-pointer accent-[#D4C6A8]"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="wood-edge" />
            </div>
          ))}
        </div>

        {loaded && owned.length === 0 && (
          <div className="empty-shelf">
            <p className="text-sm text-[#FAF9F6]/75">Your shelf is empty.</p>
            <Link
              href="/discover"
              className="mt-4 inline-flex rounded-full border border-[#D4C6A8] bg-[#D4C6A8] px-6 py-3 text-xs font-semibold text-[#0B0B0B] focus-visible:outline-2 focus-visible:outline-[#D4C6A8] focus-visible:outline-offset-2"
            >
              Find your first bottle ↗
            </Link>
          </div>
        )}
      </div>

      <div className="mx-auto max-w-[1320px] px-5 py-12 sm:px-8">
        <div className="flex flex-wrap items-end justify-between gap-6 rounded-[28px] border border-white/10 bg-white/[0.04] p-8 backdrop-blur-xl">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#D4C6A8]">
              Collection intelligence
            </p>
            <h2 className="mt-2 font-display text-3xl font-semibold text-[#FAF9F6]">
              {warm >= cool ? "Your shelf leans warm, sweet and evening-ready." : "Your shelf has a fresh, daytime profile."}
            </h2>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#FAF9F6]/70">
              FragranceLab uses what you actually own — not a generic taste profile — when it suggests what to try next.
            </p>
          </div>
          <Link
            href="/ask"
            className="rounded-full border border-[#D4C6A8] bg-[#D4C6A8] px-5 py-3 text-xs font-semibold text-[#0B0B0B] transition hover:opacity-90 focus-visible:outline-2 focus-visible:outline-[#D4C6A8] focus-visible:outline-offset-2"
          >
            Ask what I&apos;m missing ↗
          </Link>
        </div>
      </div>
    </section>
  );
}
