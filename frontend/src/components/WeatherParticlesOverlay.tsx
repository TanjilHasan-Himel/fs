import { useEffect, useRef } from "react";
import type maplibregl from "maplibre-gl";
import type { HeatmapGrid, HeatmapMetric } from "../types/routing";

interface WeatherParticlesOverlayProps {
  map: maplibregl.Map | null;
  grid: HeatmapGrid | undefined;
  hourOffset: number;
  metric: HeatmapMetric;
}

interface Particle {
  x: number;
  y: number;
  age: number;
  maxAge: number;
}

interface ProjectedSample {
  x: number;
  y: number;
  wind: number;
  vx: number;
  vy: number;
  rain: number;
  snow: number;
}

function windColor(mph: number): string {
  if (mph >= 55) return "rgba(185, 28, 28, 0.9)";
  if (mph >= 45) return "rgba(234, 67, 53, 0.85)";
  if (mph >= 35) return "rgba(249, 115, 22, 0.82)";
  if (mph >= 25) return "rgba(245, 158, 11, 0.8)";
  if (mph >= 12) return "rgba(14, 165, 233, 0.72)";
  return "rgba(56, 189, 248, 0.55)";
}

function sampleFieldAt(x: number, y: number, pts: ProjectedSample[]) {
  let wSum = 0;
  let vx = 0;
  let vy = 0;
  let wind = 0;
  let rain = 0;
  let snow = 0;
  let minDistSq = Infinity;

  for (const p of pts) {
    const dx = x - p.x;
    const dy = y - p.y;
    const d2 = dx * dx + dy * dy;
    if (d2 < minDistSq) minDistSq = d2;
    const w = 1 / (d2 + 1200);
    wSum += w;
    vx += p.vx * w;
    vy += p.vy * w;
    wind += p.wind * w;
    rain += p.rain * w;
    snow += p.snow * w;
  }

  if (wSum === 0 || minDistSq > 190 * 190) return null;
  return { vx: vx / wSum, vy: vy / wSum, wind: wind / wSum, rain: rain / wSum, snow: snow / wSum };
}

export function WeatherParticlesOverlay({
  map,
  grid,
  hourOffset,
  metric,
}: WeatherParticlesOverlayProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef({ grid, hourOffset, metric });
  stateRef.current = { grid, hourOffset, metric };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !map) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const particles: Particle[] = Array.from({ length: 240 }, () => ({
      x: Math.random() * window.innerWidth,
      y: Math.random() * window.innerHeight,
      age: Math.floor(Math.random() * 65),
      maxAge: 45 + Math.floor(Math.random() * 45),
    }));

    const clearOnMove = () => {
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    };
    window.addEventListener("resize", resize);
    map.on("movestart", clearOnMove);

    let rafId = 0;
    const tick = () => {
      const { grid: g, hourOffset: hOff, metric: m } = stateRef.current;
      const w = window.innerWidth;
      const h = window.innerHeight;

      if (!g || g.points.length === 0) {
        ctx.clearRect(0, 0, w, h);
        rafId = requestAnimationFrame(tick);
        return;
      }

      const hIdx = Math.max(0, Math.min(g.hours_count - 1, Math.round(hOff)));
      const projected: ProjectedSample[] = g.points.map((pt) => {
        const px = map.project([pt.lon, pt.lat]);
        const spd = pt.wind[hIdx] ?? 0;
        const fromDeg = pt.wind_dir?.[hIdx] ?? 270;
        // Meteorological wind_direction is "from", so flow vector points +180 deg
        const flowRad = (((fromDeg + 180) % 360) * Math.PI) / 180;
        const vel = Math.max(0.7, Math.min(4.2, spd * 0.085));
        return {
          x: px.x,
          y: px.y,
          wind: spd,
          vx: Math.sin(flowRad) * vel,
          vy: -Math.cos(flowRad) * vel,
          rain: pt.rain[hIdx] ?? 0,
          snow: pt.snow[hIdx] ?? 0,
        };
      });

      let minX = w, maxX = 0, minY = h, maxY = 0;
      for (const p of projected) {
        if (p.x < minX) minX = p.x;
        if (p.x > maxX) maxX = p.x;
        if (p.y < minY) minY = p.y;
        if (p.y > maxY) maxY = p.y;
      }
      const pad = 120;
      minX = Math.max(0, minX - pad);
      maxX = Math.min(w, maxX + pad);
      minY = Math.max(0, minY - pad);
      maxY = Math.min(h, maxY + pad);

      ctx.globalCompositeOperation = "destination-out";
      ctx.fillStyle = "rgba(0, 0, 0, 0.14)";
      ctx.fillRect(0, 0, w, h);
      ctx.globalCompositeOperation = "source-over";

      for (const pt of particles) {
        pt.age += 1;
        if (pt.age > pt.maxAge || pt.x < minX || pt.x > maxX || pt.y < minY || pt.y > maxY) {
          pt.x = minX + Math.random() * Math.max(20, maxX - minX);
          pt.y = minY + Math.random() * Math.max(20, maxY - minY);
          pt.age = 0;
        }

        const sample = sampleFieldAt(pt.x, pt.y, projected);
        if (!sample) {
          pt.age = pt.maxAge;
          continue;
        }

        const nx = pt.x + sample.vx;
        const ny = pt.y + sample.vy;

        if (m === "wind" || m === "combined") {
          ctx.beginPath();
          ctx.strokeStyle = windColor(sample.wind);
          ctx.lineWidth = sample.wind >= 35 ? 2.2 : 1.5;
          ctx.moveTo(pt.x, pt.y);
          ctx.lineTo(nx, ny);
          ctx.stroke();
        }

        if ((m === "rain" && sample.rain >= 0.01) || (m === "combined" && sample.rain >= 0.1)) {
          const rx = pt.x + 1.5;
          const ry = pt.y + 8 + Math.min(10, sample.rain * 12);
          ctx.beginPath();
          ctx.strokeStyle = "rgba(2, 132, 199, 0.78)";
          ctx.lineWidth = 1.6;
          ctx.moveTo(pt.x, pt.y);
          ctx.lineTo(rx, ry);
          ctx.stroke();
        }

        if ((m === "snow" && sample.snow >= 0.01) || (m === "combined" && sample.snow >= 0.2)) {
          ctx.beginPath();
          ctx.fillStyle = "rgba(255, 255, 255, 0.92)";
          ctx.arc(pt.x, pt.y, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }

        pt.x = nx;
        pt.y = ny;
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      map.off("movestart", clearOnMove);
    };
  }, [map]);

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: "fixed",
        inset: 0,
        width: "100vw",
        height: "100vh",
        pointerEvents: "none",
        zIndex: 4,
      }}
    />
  );
}
