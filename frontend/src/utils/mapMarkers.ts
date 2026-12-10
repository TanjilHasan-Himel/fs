import maplibregl from "maplibre-gl";
import { readCssToken } from "../theme/riskPalette";
import type { AnalyzeResponse, RiskLevel } from "../types/routing";
import { pickRouteCalloutPoints } from "./mapGeometry";
import { formatDuration } from "./recalculateRisk";

function shortCity(fullName: string): string {
  return fullName.split(",")[0].trim();
}

export function createRouteMarkers(
  map: maplibregl.Map,
  analysis: AnalyzeResponse,
  selectedRouteId: string | null,
  palette: Record<RiskLevel, { color: string }>,
  onSelectRoute: (routeId: string) => void
): maplibregl.Marker[] {
  const markers: maplibregl.Marker[] = [];
  const activeRoute =
    analysis.routes.find((r) => r.id === selectedRouteId) ?? analysis.routes[0];
  const firstCp = activeRoute?.checkpoints[0];
  const lastCp = activeRoute?.checkpoints[activeRoute.checkpoints.length - 1];

  const origWrap = document.createElement("div");
  origWrap.style.cssText = "display:flex;flex-direction:column;align-items:center;gap:4px;";
  const origTag = document.createElement("div");
  origTag.className = "city-map-tag";
  origTag.textContent = firstCp
    ? `${shortCity(analysis.origin.name)} • ${Math.round(firstCp.wind_mph)} mph`
    : shortCity(analysis.origin.name);
  const origDot = document.createElement("div");
  origDot.style.cssText = `width:13px;height:13px;border-radius:50%;background:${readCssToken("--pin-origin", "#1a73e8")};border:2.5px solid #fff;box-shadow:0 0 0 6px rgba(26,115,232,0.22);`;
  origWrap.append(origTag, origDot);
  markers.push(
    new maplibregl.Marker({ element: origWrap, anchor: "bottom" })
      .setLngLat([analysis.origin.lon, analysis.origin.lat])
      .addTo(map)
  );

  const destWrap = document.createElement("div");
  destWrap.style.cssText = "display:flex;flex-direction:column;align-items:center;gap:2px;";
  const destTag = document.createElement("div");
  destTag.className = "city-map-tag";
  destTag.textContent = lastCp
    ? `${shortCity(analysis.destination.name)} • ${Math.round(lastCp.wind_mph)} mph`
    : shortCity(analysis.destination.name);
  const destPin = document.createElement("div");
  destPin.innerHTML = `<svg width="24" height="30" viewBox="0 0 24 30"><path d="M12 0C5.9 0 1 4.9 1 11c0 7.7 11 19 11 19s11-11.3 11-19c0-6.1-4.9-11-11-11z" fill="${readCssToken("--pin-dest", "#ea4335")}" stroke="#fff" stroke-width="1.5"/><circle cx="12" cy="11" r="4" fill="#fff"/></svg>`;
  destWrap.append(destTag, destPin);
  markers.push(
    new maplibregl.Marker({ element: destWrap, anchor: "bottom" })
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
    const diffLabel =
      !route.is_recommended && diffMin > 0
        ? ` +${diffMin >= 60 ? `${Math.round(diffMin / 60)}h` : `${diffMin}m`}`
        : ` • ${risk}`;
    btn.textContent = `${route.is_recommended ? "★ " : ""}${formatDuration(route.duration_seconds)}${diffLabel}`;
    btn.onclick = () => onSelectRoute(route.id);
    const marker = new maplibregl.Marker({ element: btn, anchor: idxOffsetAnchor(route.id) })
      .setLngLat(coord)
      .addTo(map);
    markers.push(marker);
  }

  return markers;
}

function idxOffsetAnchor(routeId: string): "top" | "bottom" {
  return routeId.endsWith("2") ? "top" : "bottom";
}
