"use client";

import { auth } from "@/src/lib/firebase.ts";
import type { CollectionBottle, ShelfTheme } from "./types";

export type ListKind = "owned" | "wanted";

function localKey(kind: ListKind) {
  return `fl-${kind}:guest`;
}

function localFillKey() {
  return "fl-fill-levels:guest";
}

function localThemeKey() {
  return "fl-shelf-theme:guest";
}

function readLocal(kind: ListKind): string[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(localKey(kind)) || "[]");
  } catch {
    return [];
  }
}

function writeLocal(kind: ListKind, ids: string[]) {
  localStorage.setItem(localKey(kind), JSON.stringify(ids));
  window.dispatchEvent(new Event("fl-collection"));
}

function readLocalFillLevels(): Record<string, number> {
  if (typeof window === "undefined") return {};
  try {
    return JSON.parse(localStorage.getItem(localFillKey()) || "{}");
  } catch {
    return {};
  }
}

function writeLocalFillLevels(map: Record<string, number>) {
  localStorage.setItem(localFillKey(), JSON.stringify(map));
  window.dispatchEvent(new Event("fl-collection"));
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

export async function getIds(kind: ListKind): Promise<string[]> {
  const token = await getBearerToken();
  if (token) {
    try {
      const response = await fetch(`/api/collection?kind=${kind}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (response.ok) {
        const data = await response.json();
        return Array.isArray(data.ids) ? data.ids : [];
      }
    } catch (error) {
      console.error("Failed to load collection from server:", error);
    }
  }
  return readLocal(kind);
}

export async function getCollectionBottles(): Promise<CollectionBottle[]> {
  const token = await getBearerToken();
  if (token) {
    try {
      const response = await fetch("/api/collection?includeDetails=true", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (response.ok) {
        const data = await response.json();
        if (Array.isArray(data.bottles)) {
          return data.bottles;
        }
      }
    } catch (error) {
      console.error("Failed to load collection bottle details:", error);
    }
  }
  const ids = readLocal("owned");
  const levels = readLocalFillLevels();
  return ids.map((fragranceId) => ({
    fragranceId,
    fillLevel: typeof levels[fragranceId] === "number" ? levels[fragranceId] : 100,
  }));
}

export async function setBottleFillLevel(
  fragranceId: string,
  fillLevel: number
): Promise<number> {
  const clamped = Math.min(100, Math.max(0, Math.round(fillLevel)));
  const token = await getBearerToken();
  if (token) {
    try {
      const response = await fetch("/api/collection", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ fragranceId, fillLevel: clamped }),
      });
      if (response.ok) {
        window.dispatchEvent(new Event("fl-collection"));
        return clamped;
      }
    } catch (error) {
      console.error("Failed to save bottle fill level:", error);
    }
  }
  const levels = readLocalFillLevels();
  levels[fragranceId] = clamped;
  writeLocalFillLevels(levels);
  return clamped;
}

export async function getShelfTheme(): Promise<ShelfTheme> {
  const token = await getBearerToken();
  if (token) {
    try {
      const response = await fetch("/api/settings", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (response.ok) {
        const data = await response.json();
        const theme = data?.settings?.shelfTheme;
        if (theme === "dark_walnut" || theme === "marble" || theme === "glass") {
          return theme;
        }
      }
    } catch (error) {
      console.error("Failed to load shelf theme:", error);
    }
  }
  if (typeof window === "undefined") return "dark_walnut";
  const saved = localStorage.getItem(localThemeKey());
  if (saved === "dark_walnut" || saved === "marble" || saved === "glass") {
    return saved;
  }
  return "dark_walnut";
}

export async function setShelfTheme(theme: ShelfTheme): Promise<ShelfTheme> {
  if (typeof window !== "undefined") {
    localStorage.setItem(localThemeKey(), theme);
  }
  const token = await getBearerToken();
  if (token) {
    try {
      await fetch("/api/settings", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ shelfTheme: theme }),
      });
    } catch (error) {
      console.error("Failed to persist shelf theme:", error);
    }
  }
  return theme;
}

export async function toggleId(kind: ListKind, fragranceId: string): Promise<boolean> {
  const token = await getBearerToken();
  if (token) {
    try {
      const response = await fetch("/api/collection", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ kind, fragranceId }),
      });
      if (response.ok) {
        const data = await response.json();
        window.dispatchEvent(new Event("fl-collection"));
        return Boolean(data.active);
      }
    } catch (error) {
      console.error("Failed to update collection on server:", error);
    }
  }
  const ids = readLocal(kind);
  const has = ids.includes(fragranceId);
  const next = has ? ids.filter((x) => x !== fragranceId) : [...ids, fragranceId];
  writeLocal(kind, next);
  return !has;
}
