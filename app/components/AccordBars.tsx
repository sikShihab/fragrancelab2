"use client";

import type { WeightedTerm } from "@/lib/types";

interface AccordBarsProps {
  accords?: WeightedTerm[];
  fragranceName: string;
}

export function AccordBars({ accords = [], fragranceName }: AccordBarsProps) {
  const weighted = accords
    .filter((a) => typeof a.weight === "number" && Number.isFinite(a.weight) && a.weight > 0)
    .sort((a, b) => (b.weight ?? 0) - (a.weight ?? 0))
    .slice(0, 8);

  const hasNumericWeights = weighted.length > 0;
  const plainNames = accords.slice(0, 8).map((a) => a.name);

  return (
    <section
      aria-labelledby="accord-bars-heading"
      className="rounded-[28px] border border-white/10 bg-white/[0.04] p-6 backdrop-blur-xl shadow-[0_24px_80px_rgba(0,0,0,0.45)] sm:p-7"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#D4C6A8]">
            Main Accords
          </p>
          <h2
            id="accord-bars-heading"
            className="mt-1 font-display text-2xl font-semibold text-[#FAF9F6]"
          >
            Accord profile
          </h2>
        </div>
        {hasNumericWeights && (
          <p className="text-xs text-[#FAF9F6]/60">Estimated from community votes</p>
        )}
      </div>

      {accords.length === 0 ? (
        <div className="mt-5 rounded-2xl border border-dashed border-white/15 bg-black/30 px-5 py-7 text-center">
          <p className="text-sm text-[#FAF9F6]/70">Not enough data</p>
        </div>
      ) : !hasNumericWeights ? (
        <div className="mt-5 space-y-3">
          <div className="flex flex-wrap gap-2">
            {plainNames.map((name) => (
              <span
                key={name}
                className="rounded-full border border-[#D4C6A8]/30 bg-[#D4C6A8]/10 px-3.5 py-1.5 text-xs font-medium text-[#FAF9F6]"
              >
                {name}
              </span>
            ))}
          </div>
          <p className="text-xs text-[#FAF9F6]/60">
            Not enough data — accord strength percentages unavailable for {fragranceName}.
          </p>
        </div>
      ) : (
        <div className="mt-5">
          <div
            role="img"
            aria-label={`Accord strength bars for ${fragranceName}: ${weighted
              .map((a) => `${a.name} ${Math.round(Math.min(100, Math.max(0, a.weight ?? 0)))}%`)
              .join(", ")}`}
            className="space-y-3"
          >
            {weighted.map((accord) => {
              const value = Math.round(Math.min(100, Math.max(0, accord.weight ?? 0)));
              return (
                <div key={accord.name} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium capitalize text-[#FAF9F6]">
                      {accord.name}
                    </span>
                    <span className="tabular-nums text-[#D4C6A8]">{value}%</span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/10">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#B8A67F] via-[#D4C6A8] to-[#F3E9D2] shadow-[0_0_16px_rgba(212,198,168,0.65)] transition-[width] duration-500"
                      style={{ width: `${value}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
          <table className="sr-only">
            <caption>Accord strength percentages for {fragranceName}</caption>
            <thead>
              <tr>
                <th scope="col">Accord</th>
                <th scope="col">Strength</th>
              </tr>
            </thead>
            <tbody>
              {weighted.map((accord) => (
                <tr key={accord.name}>
                  <td>{accord.name}</td>
                  <td>{Math.round(Math.min(100, Math.max(0, accord.weight ?? 0)))}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
