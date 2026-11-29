"use client";

import Link from "next/link";
import { useMemo } from "react";
import type { Fragrance } from "@/lib/types";

interface ScentFingerprintRadarProps {
  ownedFragrances: Fragrance[];
}

export function ScentFingerprintRadar({
  ownedFragrances,
}: ScentFingerprintRadarProps) {
  const axes = useMemo(() => {
    if (ownedFragrances.length < 3) return [];

    const scores = new Map<string, number>();
    for (const f of ownedFragrances) {
      const weighted = f.mainAccordsWeighted ?? [];
      if (weighted.length > 0) {
        for (const item of weighted) {
          const key = item.name.trim().toLowerCase();
          if (!key) continue;
          const add =
            typeof item.weight === "number" && Number.isFinite(item.weight) && item.weight > 0
              ? item.weight
              : 1;
          scores.set(key, (scores.get(key) ?? 0) + add);
        }
      } else {
        for (const name of f.mainAccords) {
          const key = name.trim().toLowerCase();
          if (!key) continue;
          scores.set(key, (scores.get(key) ?? 0) + 1);
        }
      }
    }

    const sorted = [...scores.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8);

    if (!sorted.length) return [];
    const maxVal = sorted[0][1] || 1;

    return sorted.map(([name, raw]) => ({
      name,
      normalized: Math.round((raw / maxVal) * 100),
    }));
  }, [ownedFragrances]);

  if (ownedFragrances.length < 3) {
    return (
      <section
        aria-labelledby="fingerprint-heading"
        className="rounded-[28px] border border-white/10 bg-white/[0.04] p-7 backdrop-blur-xl shadow-[0_24px_80px_rgba(0,0,0,0.45)]"
      >
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#D4C6A8]">
          Scent Fingerprint
        </p>
        <h2
          id="fingerprint-heading"
          className="mt-2 font-display text-3xl font-semibold text-[#FAF9F6]"
        >
          Your olfactory radar
        </h2>
        <div className="mt-5 flex flex-col items-start justify-between gap-4 rounded-2xl border border-dashed border-white/15 bg-black/30 p-6 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-medium text-[#FAF9F6]">
              Own at least 3 bottles to unlock your Scent Fingerprint.
            </p>
            <p className="mt-1 text-xs text-[#FAF9F6]/65">
              You currently have {ownedFragrances.length} of 3 bottles on your shelf.
            </p>
          </div>
          <Link
            href="/discover"
            className="rounded-full border border-[#D4C6A8] bg-[#D4C6A8] px-5 py-2.5 text-xs font-semibold text-[#0B0B0B] transition hover:opacity-90 focus-visible:outline-2 focus-visible:outline-[#D4C6A8] focus-visible:outline-offset-2"
          >
            Add bottles ↗
          </Link>
        </div>
      </section>
    );
  }

  if (axes.length < 3) {
    return (
      <section
        aria-labelledby="fingerprint-heading"
        className="rounded-[28px] border border-white/10 bg-white/[0.04] p-7 backdrop-blur-xl shadow-[0_24px_80px_rgba(0,0,0,0.45)]"
      >
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#D4C6A8]">
          Scent Fingerprint
        </p>
        <h2
          id="fingerprint-heading"
          className="mt-2 font-display text-3xl font-semibold text-[#FAF9F6]"
        >
          Your olfactory radar
        </h2>
        <p className="mt-4 text-sm text-[#FAF9F6]/70">
          Not enough data — owned bottles do not have enough accord metadata yet.
        </p>
      </section>
    );
  }

  const size = 340;
  const cx = size / 2;
  const cy = size / 2;
  const maxRadius = 104;
  const ringSteps = [0.25, 0.5, 0.75, 1];
  const count = axes.length;

  const pointAt = (index: number, ratio: number) => {
    const angle = (Math.PI * 2 * index) / count - Math.PI / 2;
    return {
      x: cx + Math.cos(angle) * maxRadius * ratio,
      y: cy + Math.sin(angle) * maxRadius * ratio,
      lx: cx + Math.cos(angle) * (maxRadius + 28),
      ly: cy + Math.sin(angle) * (maxRadius + 24),
    };
  };

  const polygonPoints = axes
    .map((axis, i) => {
      const pt = pointAt(i, Math.max(0.1, axis.normalized / 100));
      return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
    })
    .join(" ");

  return (
    <section
      aria-labelledby="fingerprint-heading"
      className="rounded-[28px] border border-white/10 bg-white/[0.04] p-7 backdrop-blur-xl shadow-[0_24px_80px_rgba(0,0,0,0.45)]"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#D4C6A8]">
            Scent Fingerprint
          </p>
          <h2
            id="fingerprint-heading"
            className="mt-1 font-display text-3xl font-semibold text-[#FAF9F6]"
          >
            Dominant shelf accords
          </h2>
        </div>
        <p className="text-xs text-[#FAF9F6]/60">
          Estimated from your shelf&apos;s accords ({ownedFragrances.length} bottles)
        </p>
      </div>

      <div className="mt-6 grid items-center gap-8 lg:grid-cols-[1fr_0.9fr]">
        <div className="mx-auto w-full max-w-[360px]">
          <svg
            viewBox={`0 0 ${size} ${size}`}
            className="h-auto w-full overflow-visible"
            role="img"
            aria-label={`Scent Fingerprint radar across ${ownedFragrances.length} owned bottles: ${axes
              .map((a) => `${a.name} ${a.normalized}%`)
              .join(", ")}`}
          >
            <defs>
              <radialGradient id="fingerprintGlow" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#D4C6A8" stopOpacity="0.48" />
                <stop offset="100%" stopColor="#D4C6A8" stopOpacity="0.12" />
              </radialGradient>
            </defs>

            {ringSteps.map((step) => {
              const pts = axes
                .map((_, i) => {
                  const p = pointAt(i, step);
                  return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
                })
                .join(" ");
              return (
                <polygon
                  key={step}
                  points={pts}
                  fill="none"
                  stroke="rgba(255,255,255,0.12)"
                  strokeWidth="1"
                />
              );
            })}

            {axes.map((axis, i) => {
              const edge = pointAt(i, 1);
              return (
                <g key={axis.name}>
                  <line
                    x1={cx}
                    y1={cy}
                    x2={edge.x}
                    y2={edge.y}
                    stroke="rgba(255,255,255,0.12)"
                    strokeWidth="1"
                  />
                  <text
                    x={edge.lx}
                    y={edge.ly}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    fill="#FAF9F6"
                    fontSize="12"
                    className="capitalize"
                  >
                    {axis.name}
                  </text>
                </g>
              );
            })}

            <polygon
              points={polygonPoints}
              fill="url(#fingerprintGlow)"
              stroke="#D4C6A8"
              strokeWidth="2.2"
            />

            {axes.map((axis, i) => {
              const pt = pointAt(i, Math.max(0.1, axis.normalized / 100));
              return (
                <circle
                  key={`dot-${axis.name}`}
                  cx={pt.x}
                  cy={pt.y}
                  r="4"
                  fill="#D4C6A8"
                />
              );
            })}
          </svg>
        </div>

        <div className="space-y-2.5">
          {axes.map((axis) => (
            <div key={axis.name} className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium capitalize text-[#FAF9F6]">{axis.name}</span>
                <span className="tabular-nums text-[#D4C6A8]">{axis.normalized}%</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full bg-[#D4C6A8]"
                  style={{ width: `${axis.normalized}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      <table className="sr-only">
        <caption>Dominant accords across your fragrance collection</caption>
        <thead>
          <tr>
            <th scope="col">Accord</th>
            <th scope="col">Normalized score</th>
          </tr>
        </thead>
        <tbody>
          {axes.map((axis) => (
            <tr key={axis.name}>
              <td>{axis.name}</td>
              <td>{axis.normalized}%</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
