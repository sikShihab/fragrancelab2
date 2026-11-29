"use client";

interface Bucket {
  bucket: number;
  count: number;
}

interface PerformanceHistogramsProps {
  fragranceName: string;
  longevityLabel?: string;
  longevityAvg?: number;
  longevityHistogram?: Bucket[];
  sillageLabel?: string;
  sillageAvg?: number;
  sillageHistogram?: Bucket[];
}

const LONGEVITY_NAMES: Record<number, string> = {
  1: "Very weak",
  2: "Weak",
  3: "Moderate",
  4: "Long lasting",
  5: "Eternal",
};

const SILLAGE_NAMES: Record<number, string> = {
  1: "Intimate",
  2: "Moderate",
  3: "Strong",
  4: "Enormous",
};

function HistogramCard({
  title,
  fragranceName,
  label,
  avg,
  histogram,
  bucketLabels,
}: {
  title: string;
  fragranceName: string;
  label?: string;
  avg?: number;
  histogram?: Bucket[];
  bucketLabels: Record<number, string>;
}) {
  const valid = (histogram ?? []).filter(
    (b) => typeof b.bucket === "number" && typeof b.count === "number" && b.count >= 0
  );
  const total = valid.reduce((sum, b) => sum + b.count, 0);
  const maxCount = valid.length ? Math.max(...valid.map((b) => b.count), 1) : 1;

  const computedAvg =
    typeof avg === "number" && Number.isFinite(avg)
      ? avg
      : total > 0
        ? valid.reduce((sum, b) => sum + b.bucket * b.count, 0) / total
        : null;

  return (
    <div className="rounded-2xl border border-white/10 bg-black/30 p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h3 className="text-xs font-semibold uppercase tracking-[0.18em] text-[#D4C6A8]">
            {title}
          </h3>
          {label ? (
            <p className="mt-1 text-base font-semibold text-[#FAF9F6]">{label}</p>
          ) : null}
        </div>
        {computedAvg !== null ? (
          <div className="text-right">
            <span className="font-display text-2xl font-semibold text-[#D4C6A8]">
              {computedAvg.toFixed(2)}
            </span>
            <span className="ml-1 text-xs text-[#FAF9F6]/60">avg</span>
          </div>
        ) : null}
      </div>

      {valid.length === 0 || total === 0 ? (
        <div className="mt-4 flex min-h-[120px] items-center justify-center rounded-xl border border-dashed border-white/15 px-4 text-center">
          <p className="text-sm text-[#FAF9F6]/70">Not enough data</p>
        </div>
      ) : (
        <div className="mt-5">
          <div
            role="img"
            aria-label={`${title} vote histogram for ${fragranceName}: ${valid
              .map(
                (b) =>
                  `${bucketLabels[b.bucket] || `Level ${b.bucket}`}: ${b.count} votes`
              )
              .join(", ")}`}
            className="flex h-36 items-end gap-3 pt-4"
          >
            {valid.map((b) => {
              const heightPct = Math.max(6, Math.round((b.count / maxCount) * 100));
              const bucketName = bucketLabels[b.bucket] || `Tier ${b.bucket}`;
              return (
                <div
                  key={b.bucket}
                  className="flex flex-1 flex-col items-center gap-2"
                >
                  <span className="text-xs tabular-nums text-[#FAF9F6]/70">
                    {b.count}
                  </span>
                  <div className="flex h-24 w-full items-end">
                    <div
                      className="w-full rounded-t-lg bg-gradient-to-t from-[#B8A67F]/80 via-[#D4C6A8] to-[#F3E9D2] shadow-[0_0_18px_rgba(212,198,168,0.45)] transition-[height] duration-500"
                      style={{ height: `${heightPct}%` }}
                    />
                  </div>
                  <span className="text-center text-xs leading-tight text-[#FAF9F6]/75">
                    {bucketName}
                  </span>
                </div>
              );
            })}
          </div>

          <table className="sr-only">
            <caption>
              {title} histogram for {fragranceName}
            </caption>
            <thead>
              <tr>
                <th scope="col">Rating tier</th>
                <th scope="col">Votes</th>
              </tr>
            </thead>
            <tbody>
              {valid.map((b) => (
                <tr key={b.bucket}>
                  <td>{bucketLabels[b.bucket] || `Tier ${b.bucket}`}</td>
                  <td>{b.count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export function PerformanceHistograms({
  fragranceName,
  longevityLabel,
  longevityAvg,
  longevityHistogram,
  sillageLabel,
  sillageAvg,
  sillageHistogram,
}: PerformanceHistogramsProps) {
  return (
    <section
      aria-labelledby="performance-heading"
      className="rounded-[28px] border border-white/10 bg-white/[0.04] p-6 backdrop-blur-xl shadow-[0_24px_80px_rgba(0,0,0,0.45)] sm:p-7"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#D4C6A8]">
            Performance
          </p>
          <h2
            id="performance-heading"
            className="mt-1 font-display text-2xl font-semibold text-[#FAF9F6]"
          >
            Longevity & sillage
          </h2>
        </div>
        <p className="text-xs text-[#FAF9F6]/60">Estimated from community votes</p>
      </div>

      <div className="mt-5 grid gap-4 md:grid-cols-2">
        <HistogramCard
          title="Longevity"
          fragranceName={fragranceName}
          label={longevityLabel}
          avg={longevityAvg}
          histogram={longevityHistogram}
          bucketLabels={LONGEVITY_NAMES}
        />
        <HistogramCard
          title="Sillage"
          fragranceName={fragranceName}
          label={sillageLabel}
          avg={sillageAvg}
          histogram={sillageHistogram}
          bucketLabels={SILLAGE_NAMES}
        />
      </div>
    </section>
  );
}
