import maplibregl from "maplibre-gl";
import { readCssToken } from "../theme/riskPalette";
import type { AnalyzeResponse, RiskLevel } from "../types/routing";
import { pickRouteCalloutPoints } from "./mapGeometry";
import { formatDuration } from "./recalculateRisk";

export function createRouteMarkers(
  map: maplibregl.Map,
  analysis: AnalyzeResponse,
  selectedRouteId: string | null,
  palette: Record<RiskLevel, { color: string }>,
  onSelectRoute: (routeId: string) => void
): maplibregl.Marker[] {
  const markers: maplibregl.Marker[] = [];

  const origEl = document.createElement("div");
  origEl.style.cssText = `width:14px;height:14px;border-radius:50%;background:${readCssToken("--pin-origin", "#1a73e8")};border:2.5px solid #fff;box-shadow:0 0 0 6px rgba(26,115,232,0.22);`;
  markers.push(
    new maplibregl.Marker({ element: origEl })
      .setLngLat([analysis.origin.lon, analysis.origin.lat])
      .addTo(map)
  );

  const destEl = document.createElement("div");
  destEl.innerHTML = `<svg width="26" height="32" viewBox="0 0 24 30"><path d="M12 0C5.9 0 1 4.9 1 11c0 7.7 11 19 11 19s11-11.3 11-19c0-6.1-4.9-11-11-11z" fill="${readCssToken("--pin-dest", "#ea4335")}" stroke="#fff" stroke-width="1.5"/><circle cx="12" cy="11" r="4" fill="#fff"/></svg>`;
  markers.push(
    new maplibregl.Marker({ element: destEl, anchor: "bottom" })
      .setLngLat([analysis.destination.lon, analysis.destination.lat])
      .addTo(map)
  );

  const bestDuration = analysis.routes[0]?.duration_seconds ?? 0;
  for (const { route, coord } of pickRouteCalloutPoints(analysis.routes)) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "route-callout-pill";
    const isSel = route.id === selectedRouteId;
    const risk = route.summary.max_risk_level;
    const barColor = risk === "Low" ? readCssToken("--route-low", "#1a73e8") : palette[risk].color;
    btn.style.borderLeft = `4px solid ${barColor}`;
    if (isSel) btn.style.outline = `2px solid ${readCssToken("--accent-primary", "#1a73e8")}`;

    const diffMin = Math.round((route.duration_seconds - bestDuration) / 60);
    const diffLabel = !route.is_recommended && diffMin > 0 ? ` • +${diffMin}m` : ` • ${risk}`;
    btn.textContent = `${route.is_recommended ? "★ " : ""}${formatDuration(route.duration_seconds)}${diffLabel}`;
    btn.onclick = () => onSelectRoute(route.id);
    markers.push(new maplibregl.Marker({ element: btn }).setLngLat(coord).addTo(map));
  }

  return markers;
}
