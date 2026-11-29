"use client";
import { useEffect, useState } from "react";
import { useAuth } from "@/src/lib/auth-context.tsx";

const KEY = "fl-settings";
export default function Settings() {
  const { user, getIdToken } = useAuth();
  const [hot, setHot] = useState(true);
  const [country, setCountry] = useState("Bangladesh");
  const [context, setContext] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      if (user) {
        const token = await getIdToken();
        if (token) {
          try {
            const res = await fetch("/api/settings", {
              headers: { Authorization: `Bearer ${token}` },
            });
            if (res.ok && !cancelled) {
              const payload = await res.json();
              const s = payload.settings;
              if (s) {
                if (typeof s.dealAlertsEnabled === "boolean") setHot(s.dealAlertsEnabled);
                if (typeof s.homeMarket === "string") setCountry(s.homeMarket);
                if (typeof s.recommendationContext === "boolean") setContext(s.recommendationContext);
                return;
              }
            }
          } catch {}
        }
      }

      try {
        const s = JSON.parse(localStorage.getItem(KEY) || "{}");
        if (!cancelled) {
          if (typeof s.hot === "boolean") setHot(s.hot);
          if (typeof s.country === "string") setCountry(s.country);
          if (typeof s.context === "boolean") setContext(s.context);
        }
      } catch {}
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [user, getIdToken]);

  async function save(next: { hot: boolean; country: string; context: boolean }) {
    localStorage.setItem(KEY, JSON.stringify(next));
    if (user) {
      const token = await getIdToken();
      if (token) {
        try {
          await fetch("/api/settings", {
            method: "PATCH",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({
              homeMarket: next.country,
              dealAlertsEnabled: next.hot,
              recommendationContext: next.context,
            }),
          });
        } catch {}
      }
    }
  }

  return (
    <section className="page-shell narrow">
      <p className="eyebrow">Settings</p>
      <h1 className="display-md">Make FragranceLab <span>yours.</span></h1>
      <div className="settings-card">
        <label htmlFor="market">Market</label>
        <select id="market" value={country} onChange={(e) => { setCountry(e.target.value); save({ hot, country: e.target.value, context }); }}>
          <option>Bangladesh</option><option>United Kingdom</option><option>United States</option><option>United Arab Emirates</option>
        </select>
        <label className="toggle-row"><span><b>Deal alerts</b><small>Notify me when saved fragrances hit my target market price.</small></span>
          <input type="checkbox" checked={hot} onChange={(e) => { setHot(e.target.checked); save({ hot: e.target.checked, country, context }); }} /></label>
        <label className="toggle-row"><span><b>Recommendation context</b><small>Use my collection and want-to-buy list when Ask FragranceLab recommends.</small></span>
          <input type="checkbox" checked={context} onChange={(e) => { setContext(e.target.checked); save({ hot, country, context: e.target.checked }); }} /></label>
      </div>
    </section>
  );
}
