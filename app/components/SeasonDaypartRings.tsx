"use client";

interface SeasonDaypartRingsProps {
  seasonVotes?: Record<string, number>;
  daypartVotes?: Record<string, number>;
  fragranceName: string;
}

const PALETTE = ["#D4C6A8", "#9D8B66", "#6D8A96", "#C48A69", "#7C7D87"];

interface DonutProps {
  title: string;
  votes?: Record<string, number>;
  fragranceName: string;
}

function DonutChart({ title, votes, fragranceName }: DonutProps) {
  const entries = Object.entries(votes ?? {})
    .filter(([, count]) => typeof count === "number" && Number.isFinite(count) && count > 0)
    .sort((a, b) => b[1] - a[1]);

  const total = entries.reduce((sum, [, count]) => sum + count, 0);

  if (total < 10 || entries.length === 0) {
    return (
      <div className="rounded-2xl border border-white/10 bg-black/30 p-5">
        <h3 className="text-xs font-semibold uppercase tracking-[0.18em] text-[#D4C6A8]">
          {title}
        </h3>
        <div className="mt-4 flex min-h-[160px] flex-col items-center justify-center rounded-xl border border-dashed border-white/15 px-4 text-center">
          <p className="text-sm font-medium text-[#FAF9F6]/75">Not enough votes</p>
          <p className="mt-1 text-xs text-[#FAF9F6]/50">
            Requires at least 10 community votes
          </p>
        </div>
      </div>
    );
  }

  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;
  const topLabel = entries[0][0].replace(/_/g, " ");

  const segments = entries.map(([rawKey, count], index) => {
    const label = rawKey.replace(/_/g, " ");
    const fraction = count / total;
    const strokeLength = fraction * circumference;
    const segment = {
      label,
      count,
      percent: Math.round(fraction * 100),
      color: PALETTE[index % PALETTE.length],
      dasharray: `${strokeLength} ${circumference - strokeLength}`,
      dashoffset: -offset,
    };
    offset += strokeLength;
    return segment;
  });

  return (
    <div className="rounded-2xl border border-white/10 bg-black/30 p-5">
      <h3 className="text-xs font-semibold uppercase tracking-[0.18em] text-[#D4C6A8]">
        {title}
      </h3>
      <div className="mt-4 flex flex-col items-center gap-5 sm:flex-row">
        <div className="relative h-36 w-36 shrink-0">
          <svg
            viewBox="0 0 140 140"
            className="h-full w-full -rotate-90"
            role="img"
            aria-label={`${title} distribution for ${fragranceName}: ${segments
              .map((s) => `${s.label} ${s.percent}%`)
              .join(", ")}`}
          >
            <circle
              cx="70"
              cy="70"
              r={radius}
              fill="none"
              stroke="rgba(255,255,255,0.08)"
              strokeWidth="16"
            />
            {segments.map((seg) => (
              <circle
                key={seg.label}
                cx="70"
                cy="70"
                r={radius}
                fill="none"
                stroke={seg.color}
                strokeWidth="16"
                strokeDasharray={seg.dasharray}
                strokeDashoffset={seg.dashoffset}
                strokeLinecap="butt"
              />
            ))}
          </svg>
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-3 text-center">
            <span className="text-xs text-[#FAF9F6]/60">Top</span>
            <span className="max-w-full truncate text-sm font-semibold capitalize text-[#FAF9F6]">
              {topLabel}
            </span>
          </div>
        </div>

        <ul className="w-full space-y-2 text-xs">
          {segments.map((seg) => (
            <li key={seg.label} className="flex items-center justify-between gap-3">
              <span className="flex items-center gap-2 text-[#FAF9F6]">
                <span
                  className="inline-block h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: seg.color }}
                  aria-hidden="true"
                />
                <span className="capitalize">{seg.label}</span>
              </span>
              <span className="tabular-nums text-[#FAF9F6]/70">
                {seg.percent}% ({seg.count})
              </span>
            </li>
          ))}
        </ul>
      </div>

      <table className="sr-only">
        <caption>
          {title} community votes for {fragranceName}
        </caption>
        <thead>
          <tr>
            <th scope="col">{title}</th>
            <th scope="col">Votes</th>
            <th scope="col">Share</th>
          </tr>
        </thead>
        <tbody>
          {segments.map((seg) => (
            <tr key={seg.label}>
              <td>{seg.label}</td>
              <td>{seg.count}</td>
              <td>{seg.percent}%</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function SeasonDaypartRings({
  seasonVotes,
  daypartVotes,
  fragranceName,
}: SeasonDaypartRingsProps) {
  return (
    <section
      aria-labelledby="season-daypart-heading"
      className="rounded-[28px] border border-white/10 bg-white/[0.04] p-6 backdrop-blur-xl shadow-[0_24px_80px_rgba(0,0,0,0.45)] sm:p-7"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#D4C6A8]">
            Wearability
          </p>
          <h2
            id="season-daypart-heading"
            className="mt-1 font-display text-2xl font-semibold text-[#FAF9F6]"
          >
            Season & time of day
          </h2>
        </div>
        <p className="text-xs text-[#FAF9F6]/60">Estimated from community votes</p>
      </div>

      <div className="mt-5 grid gap-4 md:grid-cols-2">
        <DonutChart
          title="Season"
          votes={seasonVotes}
          fragranceName={fragranceName}
        />
        <DonutChart
          title="Time of Day"
          votes={daypartVotes}
          fragranceName={fragranceName}
        />
      </div>
    </section>
  );
}
