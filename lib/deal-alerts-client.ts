"use client";

import { auth } from "@/src/lib/firebase.ts";

export interface DealAlert {
  id?: string;
  fragranceId: string;
  country: string;
  targetPrice: number;
  enabled: boolean;
}

function localKey() {
  return "fl-deal-alerts";
}
function readLocal(): DealAlert[] {
  try {
    return JSON.parse(localStorage.getItem(localKey()) || "[]");
  } catch {
    return [];
  }
}
function writeLocal(alerts: DealAlert[]) {
  localStorage.setItem(localKey(), JSON.stringify(alerts));
}

async function getBearerToken(): Promise<string | null> {
  if (typeof window === "undefined") return null;
  const user = auth.currentUser;
  if (!user) return null;
  try {
    return await user.getIdToken();
  } catch {
    return null;
  }
}

export async function getDealAlert(
  fragranceId: string,
  country = "Bangladesh"
): Promise<DealAlert | undefined> {
  const token = await getBearerToken();
  if (token) {
    try {
      const params = new URLSearchParams({ fragranceId, country });
      const response = await fetch(`/api/deal-alerts?${params}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (response.ok) {
        const payload = await response.json();
        return payload.alert ?? undefined;
      }
    } catch (error) {
      console.error("Failed to fetch deal alert:", error);
    }
  }
  return readLocal().find(
    (alert) => alert.fragranceId === fragranceId && alert.country === country
  );
}

export async function saveDealAlert(alert: DealAlert): Promise<DealAlert> {
  const token = await getBearerToken();
  if (token) {
    const response = await fetch("/api/deal-alerts", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(alert),
    });
    if (!response.ok) {
      throw new Error("Failed to save deal alert.");
    }
    const payload = await response.json();
    return payload.alert;
  }
  const rest = readLocal().filter(
    (item) => item.fragranceId !== alert.fragranceId || item.country !== alert.country
  );
  writeLocal([...rest, alert]);
  return alert;
}
