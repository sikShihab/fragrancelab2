"use client";
import { useCallback, useEffect, useState } from "react";
import { getCollectionBottles, getIds } from "./collection-client";

export function useCollectionIds() {
  const [owned, setOwned] = useState<string[]>([]);
  const [wanted, setWanted] = useState<string[]>([]);
  const [fillLevels, setFillLevels] = useState<Record<string, number>>({});
  const [loaded, setLoaded] = useState(false);

  const refresh = useCallback(() => {
    getCollectionBottles().then((bottles) => {
      setOwned(bottles.map((b) => b.fragranceId));
      const nextLevels: Record<string, number> = {};
      bottles.forEach((b) => {
        nextLevels[b.fragranceId] = b.fillLevel;
      });
      setFillLevels(nextLevels);
    });
    getIds("wanted")
      .then(setWanted)
      .finally(() => setLoaded(true));
  }, []);

  useEffect(() => {
    refresh();
    window.addEventListener("fl-collection", refresh);
    window.addEventListener("fl-auth", refresh);
    return () => {
      window.removeEventListener("fl-collection", refresh);
      window.removeEventListener("fl-auth", refresh);
    };
  }, [refresh]);

  return { owned, wanted, fillLevels, loaded };
}
