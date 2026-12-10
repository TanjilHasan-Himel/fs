import { useEffect, useState } from "react";
import { geocodeSuggest } from "../api/routingApi";
import type { GeoPlace } from "../types/routing";

export function usePlaceSuggestions(query: string): string[] {
  const [options, setOptions] = useState<string[]>([]);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setOptions([]);
      return;
    }
    const ctrl = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        const res: GeoPlace[] = await geocodeSuggest(trimmed, ctrl.signal);
        setOptions(res.map((p) => p.name));
      } catch {
        // Ignore canceled or transient suggestion errors
      }
    }, 240);

    return () => {
      ctrl.abort();
      window.clearTimeout(timer);
    };
  }, [query]);

  return options;
}
