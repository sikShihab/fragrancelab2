"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import type { Fragrance, WeightedTerm } from "@/lib/types";
import { FragranceImage } from "./FragranceImage";

interface ScentPyramidProps {
  fragrance: Fragrance;
  shelfFragrances: Fragrance[];
}

function normalizeTerms(
  weighted: WeightedTerm[] | undefined,
  plain: string[]
): WeightedTerm[] {
  if (weighted && weighted.length > 0) {
    return weighted;
  }
  return plain.map((name) => ({ name, weight: null }));
}

function allNotesOf(f: Fragrance): string[] {
  return [...f.notesTop, ...f.notesMiddle, ...f.notesBase].map((n) =>
    n.trim().toLowerCase()
  );
}

export function ScentPyramid({ fragrance, shelfFragrances }: ScentPyramidProps) {
  const [selectedNote, setSelectedNote] = useState<string | null>(null);

  const tiers = useMemo(
    () => [
      {
        key: "top",
        label: "Top Notes",
        subtitle: "First impression",
        terms: normalizeTerms(fragrance.notesTopWeighted, fragrance.notesTop),
      },
      {
        key: "heart",
        label: "Heart Notes",
        subtitle: "Core character",
        terms: normalizeTerms(fragrance.notesMiddleWeighted, fragrance.notesMiddle),
      },
      {
        key: "base",
        label: "Base Notes",
        subtitle: "Drydown trail",
        terms: normalizeTerms(fragrance.notesBaseWeighted, fragrance.notesBase),
      },
    ],
    [fragrance]
  );

  const hasAnyNotes = tiers.some((t) => t.terms.length > 0);

  const maxWeight = useMemo(() => {
    const weights = tiers
      .flatMap((t) => t.terms)
      .map((term) => term.weight)
      .filter((w): w is number => typeof w === "number" && Number.isFinite(w) && w > 0);
    return weights.length ? Math.max(...weights) : null;
  }, [tiers]);

  const matchingShelfIds = useMemo(() => {
    if (!selectedNote) return new Set<string>();
    const needle = selectedNote.trim().toLowerCase();
    return new Set(
      shelfFragrances
        .filter((bottle) => allNotesOf(bottle).includes(needle))
        .map((bottle) => bottle.id)
    );
  }, [selectedNote, shelfFragrances]);

  return (
    <section
      aria-labelledby="olfactory-pyramid-heading"
      className="rounded-[28px] border border-white/10 bg-white/[0.04] p-6 backdrop-blur-xl shadow-[0_24px_80px_rgba(0,0,0,0.45)] sm:p-7"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#D4C6A8]">
            Olfactory Pyramid
          </p>
          <h2
            id="olfactory-pyramid-heading"
            className="mt-1 font-display text-2xl font-semibold text-[#FAF9F6]"
          >
            Note structure
          </h2>
        </div>
        {hasAnyNotes && (
          <p className="text-xs text-[#FAF9F6]/65">
            Tap a note to highlight matching bottles on your shelf
          </p>
        )}
      </div>

      {!hasAnyNotes ? (
        <div className="mt-5 rounded-2xl border border-dashed border-white/15 bg-black/30 px-5 py-8 text-center">
          <p className="text-sm text-[#FAF9F6]/70">
            Not enough data — note pyramid unavailable for this fragrance.
          </p>
        </div>
      ) : (
        <div className="mt-6 space-y-3">
          {tiers.map((tier, index) => {
            const widthClass =
              index === 0
                ? "lg:mx-12"
                : index === 1
                  ? "lg:mx-5"
                  : "";

            return (
              <div
                key={tier.key}
                className={`rounded-2xl border border-white/10 bg-gradient-to-b from-white/[0.07] to-white/[0.02] p-4 backdrop-blur-md transition ${widthClass}`}
              >
                <div className="mb-3 flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold uppercase tracking-[0.16em] text-[#D4C6A8]">
                    {tier.label}
                  </span>
                  <span className="text-xs text-[#FAF9F6]/55">{tier.subtitle}</span>
                </div>
                {tier.terms.length === 0 ? (
                  <p className="text-xs text-[#FAF9F6]/55">Not enough data for this layer.</p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {tier.terms.map((term) => {
                      const isSelected =
                        selectedNote?.toLowerCase() === term.name.toLowerCase();
                      const ratio =
                        maxWeight && typeof term.weight === "number" && term.weight > 0
                          ? Math.min(1, term.weight / maxWeight)
                          : null;
                      const fontSizePx =
                        ratio !== null ? Math.round(12 + ratio * 5) : 13;
                      const opacity =
                        ratio !== null ? Number((0.68 + ratio * 0.32).toFixed(2)) : 0.92;

                      return (
                        <button
                          key={`${tier.key}-${term.name}`}
                          type="button"
                          aria-pressed={isSelected}
                          onClick={() =>
                            setSelectedNote((prev) =>
                              prev?.toLowerCase() === term.name.toLowerCase()
                                ? null
                                : term.name
                            )
                          }
                          style={{
                            fontSize: `${fontSizePx}px`,
                            opacity: isSelected ? 1 : opacity,
                          }}
                          className={`rounded-full border px-3.5 py-1.5 font-medium transition focus-visible:outline-2 focus-visible:outline-[#D4C6A8] focus-visible:outline-offset-2 ${
                            isSelected
                              ? "border-[#D4C6A8] bg-[#D4C6A8] text-[#0B0B0B] shadow-[0_0_24px_rgba(212,198,168,0.45)]"
                              : "border-white/15 bg-white/[0.06] text-[#FAF9F6] hover:border-[#D4C6A8]/60 hover:bg-white/[0.11]"
                          }`}
                        >
                          {term.name}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* My shelf note-matching strip */}
      <div className="mt-6 border-t border-white/10 pt-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-xs font-semibold uppercase tracking-[0.18em] text-[#D4C6A8]">
            My shelf
          </h3>
          {selectedNote ? (
            <span className="text-xs text-[#FAF9F6]/75">
              {matchingShelfIds.size > 0
                ? `${matchingShelfIds.size} ${matchingShelfIds.size === 1 ? "bottle shares" : "bottles share"} “${selectedNote}”`
                : `No bottles on your shelf list “${selectedNote}”`}
            </span>
          ) : (
            <span className="text-xs text-[#FAF9F6]/60">
              {shelfFragrances.length > 0
                ? `${shelfFragrances.length} bottles in your collection`
                : "Add bottles to your collection to compare notes"}
            </span>
          )}
        </div>

        {shelfFragrances.length === 0 ? (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-black/30 px-4 py-3">
            <p className="text-xs text-[#FAF9F6]/65">
              Your shelf is empty. Add bottles to see which ones share notes with {fragrance.name}.
            </p>
            <Link
              href="/discover"
              className="rounded-full border border-[#D4C6A8]/40 px-3 py-1.5 text-xs font-semibold text-[#D4C6A8] hover:bg-[#D4C6A8] hover:text-[#0B0B0B] focus-visible:outline-2 focus-visible:outline-[#D4C6A8] focus-visible:outline-offset-2"
            >
              Browse catalog
            </Link>
          </div>
        ) : (
          <div className="mt-3 flex gap-3 overflow-x-auto pb-2">
            {shelfFragrances.map((bottle) => {
              const isMatch = selectedNote ? matchingShelfIds.has(bottle.id) : false;
              const isDimmed = Boolean(selectedNote) && !isMatch;

              return (
                <Link
                  key={bottle.id}
                  href={`/discover/${bottle.canonicalId}`}
                  className={`flex min-w-[148px] max-w-[164px] shrink-0 items-center gap-3 rounded-xl border p-2.5 transition focus-visible:outline-2 focus-visible:outline-[#D4C6A8] focus-visible:outline-offset-2 ${
                    isMatch
                      ? "border-[#D4C6A8] bg-[#D4C6A8]/15 shadow-[0_0_24px_rgba(212,198,168,0.28)]"
                      : isDimmed
                        ? "border-white/5 bg-white/[0.02] opacity-40"
                        : "border-white/10 bg-white/[0.04] hover:border-white/25"
                  }`}
                >
                  <div className="h-11 w-11 shrink-0 overflow-hidden rounded-lg bg-white/10 p-1">
                    <FragranceImage
                      fragrance={bottle}
                      variant="shelf"
                      alt={`${bottle.brandName} ${bottle.name}`}
                      className="h-full w-full object-contain"
                      placeholderClassName="flex h-full w-full items-center justify-center text-xs text-[#FAF9F6]/70"
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-xs text-[#FAF9F6]/60">{bottle.brandName}</p>
                    <p className="truncate text-xs font-semibold text-[#FAF9F6]">
                      {bottle.name}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
