"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { fetchCatalogFragrancesByIds } from "@/lib/catalog-client";
import { useCollectionIds } from "@/lib/use-collection";
import { useAuth } from "@/src/lib/auth-context.tsx";
import type { Fragrance } from "@/lib/types";
import { ScentFingerprintRadar } from "@/app/components/ScentFingerprintRadar";

export default function Profile() {
  const router = useRouter();
  const { user, loading, signOut } = useAuth();
  const [ownedFragrances, setOwnedFragrances] = useState<Fragrance[]>([]);
  const { owned, wanted } = useCollectionIds();

  useEffect(() => {
    if (owned.length) {
      fetchCatalogFragrancesByIds(owned).then(setOwnedFragrances);
    } else {
      setOwnedFragrances([]);
    }
  }, [owned]);

  if (loading) {
    return null;
  }

  if (!user) {
    return (
      <section className="dark-surface flex min-h-[calc(100vh-76px)] items-center justify-center bg-[#0B0B0B] px-5 py-12 text-[#FAF9F6]">
        <div className="w-full max-w-lg rounded-[30px] border border-white/10 bg-white/[0.04] p-10 text-center backdrop-blur-xl">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#D4C6A8]">
            Private area
          </p>
          <h1 className="mt-3 font-display text-4xl font-semibold tracking-[-0.04em] sm:text-5xl">
            Your shelf starts
            <br />
            <span className="text-[#FAF9F6]/60">with you.</span>
          </h1>
          <Link
            href="/login"
            className="mt-7 inline-flex rounded-full border border-[#D4C6A8] bg-[#D4C6A8] px-6 py-3 text-xs font-semibold text-[#0B0B0B] transition hover:opacity-90 focus-visible:outline-2 focus-visible:outline-[#D4C6A8] focus-visible:outline-offset-2"
          >
            Log in / Create account ↗
          </Link>
        </div>
      </section>
    );
  }

  const displayName = user.displayName || user.email?.split("@")[0] || "Collector";
  const brands = new Set(ownedFragrances.map((f) => f.brandName)).size;

  return (
    <div className="dark-surface min-h-[calc(100vh-76px)] bg-[#0B0B0B] text-[#FAF9F6]">
      <section className="mx-auto max-w-[1320px] space-y-10 px-5 py-14 sm:px-8 lg:py-16">
        <div className="flex flex-wrap items-center gap-5 border-b border-white/10 pb-10">
          <div className="grid h-20 w-20 shrink-0 place-items-center rounded-full border border-[#D4C6A8]/40 bg-[#D4C6A8]/15 font-display text-3xl font-semibold text-[#D4C6A8]">
            {displayName.slice(0, 1).toUpperCase()}
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#D4C6A8]">
              Profile
            </p>
            <h1 className="mt-2 font-display text-4xl font-semibold tracking-[-0.04em] sm:text-5xl">
              {displayName}&apos;s <span className="text-[#FAF9F6]/60">fragrance world.</span>
            </h1>
            <p className="mt-2 text-sm text-[#FAF9F6]/65">{user.email}</p>
          </div>
          <button
            type="button"
            className="ml-auto rounded-full border border-white/20 bg-white/[0.05] px-5 py-2.5 text-xs font-semibold text-[#FAF9F6] transition hover:border-[#D4C6A8] focus-visible:outline-2 focus-visible:outline-[#D4C6A8] focus-visible:outline-offset-2"
            onClick={async () => {
              await signOut();
              router.push("/");
            }}
          >
            Log out
          </button>
        </div>

        <div className="grid grid-cols-2 divide-y divide-white/10 rounded-[24px] border border-white/10 bg-white/[0.03] sm:grid-cols-4 sm:divide-x sm:divide-y-0">
          <div className="p-6">
            <b className="block font-display text-4xl text-[#D4C6A8]">{owned.length}</b>
            <span className="mt-1 block text-xs uppercase tracking-[0.16em] text-[#FAF9F6]/65">
              Owned
            </span>
          </div>
          <div className="p-6">
            <b className="block font-display text-4xl text-[#FAF9F6]">{wanted.length}</b>
            <span className="mt-1 block text-xs uppercase tracking-[0.16em] text-[#FAF9F6]/65">
              Want to buy
            </span>
          </div>
          <div className="p-6">
            <b className="block font-display text-4xl text-[#FAF9F6]">{brands}</b>
            <span className="mt-1 block text-xs uppercase tracking-[0.16em] text-[#FAF9F6]/65">
              Brands
            </span>
          </div>
          <div className="p-6">
            <b className="block font-display text-4xl text-[#D4C6A8]">
              {ownedFragrances.length ? "✓" : "–"}
            </b>
            <span className="mt-1 block text-xs uppercase tracking-[0.16em] text-[#FAF9F6]/65">
              Advisor ready
            </span>
          </div>
        </div>

        <ScentFingerprintRadar ownedFragrances={ownedFragrances} />

        <div className="grid gap-4 md:grid-cols-3">
          <Link
            href="/collection"
            className="rounded-[28px] border border-white/10 bg-white/[0.04] p-7 transition hover:-translate-y-1 hover:border-[#D4C6A8]/50 focus-visible:outline-2 focus-visible:outline-[#D4C6A8] focus-visible:outline-offset-2"
          >
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#D4C6A8]">
              My Collection
            </p>
            <h2 className="mt-10 font-display text-3xl font-semibold text-[#FAF9F6]">
              Your real shelf.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#FAF9F6]/65">
              See everything you own arranged on an illuminated shelf with material themes and fill-level tracking.
            </p>
          </Link>
          <Link
            href="/wishlist"
            className="rounded-[28px] border border-white/10 bg-white/[0.04] p-7 transition hover:-translate-y-1 hover:border-[#D4C6A8]/50 focus-visible:outline-2 focus-visible:outline-[#D4C6A8] focus-visible:outline-offset-2"
          >
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#D4C6A8]">
              Want to buy
            </p>
            <h2 className="mt-10 font-display text-3xl font-semibold text-[#FAF9F6]">
              Your next bottles.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#FAF9F6]/65">
              Save fragrances you are considering and compare them when you&apos;re ready to buy.
            </p>
          </Link>
          <Link
            href="/ask"
            className="rounded-[28px] border border-[#D4C6A8]/30 bg-gradient-to-br from-[#D4C6A8]/15 to-white/[0.03] p-7 transition hover:-translate-y-1 hover:border-[#D4C6A8] focus-visible:outline-2 focus-visible:outline-[#D4C6A8] focus-visible:outline-offset-2"
          >
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#D4C6A8]">
              Ask FragranceLab
            </p>
            <h2 className="mt-10 font-display text-3xl font-semibold text-[#FAF9F6]">
              Ask from your shelf.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#FAF9F6]/75">
              &ldquo;I want something for hot weather under ৳5,000 that doesn&apos;t smell like what I own.&rdquo;
            </p>
          </Link>
        </div>
      </section>
    </div>
  );
}
