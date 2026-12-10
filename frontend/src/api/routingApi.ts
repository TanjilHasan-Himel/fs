import type { AnalyzePayload, AnalyzeResponse, GeoPlace } from "../types/routing";

const API_BASE = (import.meta.env.VITE_API_BASE_URL || "").replace(/\/$/, "");

async function parseJsonOrThrow<T>(resp: Response): Promise<T> {
  const data = await resp.json().catch(() => ({}));
  if (!resp.ok) {
    const msg =
      typeof data?.error === "string"
        ? data.error
        : `Request failed with status ${resp.status}`;
    throw new Error(msg);
  }
  return data as T;
}

export async function geocodeSuggest(
  query: string,
  signal?: AbortSignal
): Promise<GeoPlace[]> {
  if (query.trim().length < 2) return [];
  const url = `${API_BASE}/api/geocode/?q=${encodeURIComponent(query.trim())}`;
  const resp = await fetch(url, { signal });
  const data = await parseJsonOrThrow<{ results: GeoPlace[] }>(resp);
  return data.results ?? [];
}

export async function analyzeRoutes(
  payload: AnalyzePayload,
  signal?: AbortSignal
): Promise<AnalyzeResponse> {
  const resp = await fetch(`${API_BASE}/api/routes/analyze/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    signal,
  });
  return parseJsonOrThrow<AnalyzeResponse>(resp);
}
