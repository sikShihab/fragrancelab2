"use client";
import { useEffect, useState, type FormEvent } from "react";
import { FragranceCard } from "@/app/components/FragranceCard";
import { fetchCatalogPage } from "@/lib/catalog-client";
import { useCollectionIds } from "@/lib/use-collection";
import type { Fragrance } from "@/lib/types";

const filters = ["All", "Sweet", "Fresh", "Vanilla", "Woody", "Oud", "Coffee", "Amber", "Citrus"];
const PAGE_SIZE = 500;

export default function DiscoverPage() {
  const [fragrances, setFragrances] = useState<Fragrance[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("All");
  const [refreshTick, setRefreshTick] = useState(0);

  const [jsonUrl, setJsonUrl] = useState("");
  const [importing, setImporting] = useState(false);
  const [importMessage, setImportMessage] = useState("");
  const [importError, setImportError] = useState("");

  const { owned, wanted } = useCollectionIds();

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      setLoading(true);
      fetchCatalogPage({ query, filter, page, pageSize: PAGE_SIZE }, controller.signal)
        .then((result) => {
          setFragrances(result.items);
          setTotal(result.total);
        })
        .catch((error) => {
          if (error.name !== "AbortError") {
            setFragrances([]);
            setTotal(0);
          }
        })
        .finally(() => setLoading(false));
    }, query ? 180 : 0);
    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [query, filter, page, refreshTick]);

  async function handleImportJson(e: FormEvent) {
    e.preventDefault();
    if (!jsonUrl.trim() || importing) return;
    setImporting(true);
    setImportError("");
    setImportMessage("");
    try {
      const response = await fetch("/api/images/import-json", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: jsonUrl.trim() }),
      });
      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload.error || "Could not import images from that JSON link.");
      }
      const createdNote =
        payload.createdFragrances > 0
          ? ` and added ${payload.createdFragrances} fragrances`
          : "";
      setImportMessage(`Updated ${payload.updatedImages} fragrance images${createdNote}.`);
      setRefreshTick((t) => t + 1);
    } catch (err) {
      setImportError(
        err instanceof Error ? err.message : "Could not import images from that JSON link."
      );
    } finally {
      setImporting(false);
    }
  }

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const setCatalogFilter = (value: string) => {
    setFilter(value);
    setPage(1);
  };
  const setCatalogQuery = (value: string) => {
    setQuery(value);
    setPage(1);
  };

  return (
    <section className="mx-auto max-w-[1240px] px-5 py-14 sm:px-8 lg:px-10 lg:py-20">
      <div className="grid gap-8 lg:grid-cols-[.8fr_1.2fr] lg:items-end">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[.24em] text-ink/55">Fragrance catalog</p>
          <h1 className="mt-3 font-display text-5xl font-semibold tracking-[-.04em] sm:text-6xl">
            Find what
            <br />
            <span className="text-ink/60">smells like you.</span>
          </h1>
          <p className="mt-5 max-w-xl text-sm leading-6 text-ink/50">
            Search the catalog by fragrance, brand, note, accord or vibe.
          </p>
        </div>
        <div>
          <label className="sr-only" htmlFor="search">
            Search fragrances
          </label>
          <div className="rounded-2xl border border-ink/10 bg-white/70 px-5 py-4 shadow-sm">
            <input
              id="search"
              value={query}
              onChange={(e) => setCatalogQuery(e.target.value)}
              className="w-full bg-transparent text-sm outline-none placeholder:text-ink/55"
              placeholder="Search a fragrance, note, brand or vibe"
            />
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            {filters.map((x) => (
              <button
                key={x}
                onClick={() => setCatalogFilter(x)}
                className={`rounded-full border px-3 py-1.5 text-xs transition ${filter === x ? "border-ink bg-ink text-bg" : "border-ink/10 hover:border-ink/25"}`}
              >
                {x}
              </button>
            ))}
          </div>
        </div>
      </div>

      <form
        onSubmit={handleImportJson}
        className="mt-8 flex flex-col gap-3 rounded-2xl border border-ink/10 bg-white/70 p-4 sm:flex-row sm:items-center"
      >
        <label className="sr-only" htmlFor="json-image-url">
          JSON file link for fragrance images
        </label>
        <input
          id="json-image-url"
          type="text"
          value={jsonUrl}
          onChange={(e) => setJsonUrl(e.target.value)}
          placeholder="Paste a .json or .jsonl file link to load bottle images (https://...)"
          className="flex-1 bg-transparent px-2 py-1 text-sm outline-none placeholder:text-ink/50"
        />
        <button
          type="submit"
          disabled={!jsonUrl.trim() || importing}
          className="secondary-btn whitespace-nowrap"
        >
          {importing ? "Loading images..." : "Load images from JSON"}
        </button>
      </form>
      {importMessage ? (
        <p className="mt-2 text-xs text-ink/70">{importMessage}</p>
      ) : null}
      {importError ? (
        <p className="mt-2 text-xs text-red-600">{importError}</p>
      ) : null}

      <div className="mt-10 flex items-center justify-between border-b border-ink/10 pb-4">
        <p className="text-xs text-ink/60">
          {loading ? "Searching catalog…" : `${total.toLocaleString()} fragrances shown`}
        </p>
        <p className="text-[10px] uppercase tracking-[.18em] text-ink/55">Full catalog</p>
      </div>
      <div className="mt-7 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {fragrances.map((f) => (
          <FragranceCard key={f.id} fragrance={f} owned={owned.includes(f.id)} wanted={wanted.includes(f.id)} />
        ))}
      </div>
      {!loading && !fragrances.length && (
        <div className="rounded-[28px] border border-dashed border-ink/15 p-16 text-center">
          <p className="font-display text-3xl">Nothing matched that search.</p>
          <p className="mt-2 text-sm text-ink/60">Try a brand, note, accord or fragrance name.</p>
        </div>
      )}
      {totalPages > 1 && (
        <div className="mt-10 flex items-center justify-center gap-3">
          <button className="secondary-btn" disabled={page === 1 || loading} onClick={() => setPage((current) => current - 1)}>
            Previous
          </button>
          <span className="text-xs text-ink/60">
            Page {page} of {totalPages}
          </span>
          <button className="secondary-btn" disabled={page === totalPages || loading} onClick={() => setPage((current) => current + 1)}>
            Next
          </button>
        </div>
      )}
    </section>
  );
}
