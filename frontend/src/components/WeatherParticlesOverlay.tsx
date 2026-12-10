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
  trail: [number, number][];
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

function sampleFieldAt(x: number, y: number, pts: ProjectedSample[]) {
  let wSum = 0, vx = 0, vy = 0, wind = 0, rain = 0, snow = 0, minDistSq = Infinity;
  for (const p of pts) {
    const dx = x - p.x;
    const dy = y - p.y;
    const d2 = dx * dx + dy * dy;
    if (d2 < minDistSq) minDistSq = d2;
    const w = 1 / (d2 + 1400);
    wSum += w;
    vx += p.vx * w;
    vy += p.vy * w;
    wind += p.wind * w;
    rain += p.rain * w;
    snow += p.snow * w;
  }
  const maxR2 = 210 * 210;
  if (wSum === 0 || minDistSq > maxR2) return null;
  const fade = Math.max(0, 1 - minDistSq / maxR2);
  return { vx: vx / wSum, vy: vy / wSum, wind: wind / wSum, rain: rain / wSum, snow: snow / wSum, fade };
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

    const particles: Particle[] = Array.from({ length: 220 }, () => ({
      x: Math.random() * window.innerWidth,
      y: Math.random() * window.innerHeight,
      age: Math.floor(Math.random() * 60),
      maxAge: 44 + Math.floor(Math.random() * 40),
      trail: [],
    }));

    const resetTrails = () => {
      for (const p of particles) p.trail = [];
    };
    window.addEventListener("resize", resize);
    map.on("movestart", resetTrails);

    let rafId = 0;
    const tick = () => {
      const { grid: g, hourOffset: hOff, metric: m } = stateRef.current;
      const w = window.innerWidth;
      const h = window.innerHeight;
      ctx.clearRect(0, 0, w, h);

      if (!g || g.points.length === 0) {
        rafId = requestAnimationFrame(tick);
        return;
      }

      const hIdx = Math.max(0, Math.min(g.hours_count - 1, Math.round(hOff)));
      const projected: ProjectedSample[] = g.points.map((pt) => {
        const px = map.project([pt.lon, pt.lat]);
        const spd = pt.wind[hIdx] ?? 0;
        const fromDeg = pt.wind_dir?.[hIdx] ?? 270;
        const flowRad = (((fromDeg + 180) % 360) * Math.PI) / 180;
        const vel = Math.max(0.85, Math.min(4.2, spd * 0.09));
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
      minX = Math.max(0, minX - 180);
      maxX = Math.min(w, maxX + 180);
      minY = Math.max(0, minY - 180);
      maxY = Math.min(h, maxY + 180);

      ctx.lineCap = "round";
      for (const pt of particles) {
        pt.age += 1;
        if (pt.age > pt.maxAge || pt.x < minX || pt.x > maxX || pt.y < minY || pt.y > maxY) {
          pt.x = minX + Math.random() * Math.max(20, maxX - minX);
          pt.y = minY + Math.random() * Math.max(20, maxY - minY);
          pt.age = 0;
          pt.trail = [];
        }

        const sample = sampleFieldAt(pt.x, pt.y, projected);
        if (!sample) {
          pt.age = pt.maxAge;
          pt.trail = [];
          continue;
        }

        pt.trail.push([pt.x, pt.y]);
        if (pt.trail.length > 7) pt.trail.shift();

        if ((m === "wind" || m === "combined") && pt.trail.length >= 2) {
          for (let i = 1; i < pt.trail.length; i++) {
            const alpha = (i / pt.trail.length) * 0.72 * sample.fade;
            ctx.beginPath();
            ctx.strokeStyle = `rgba(255, 255, 255, ${alpha.toFixed(2)})`;
            ctx.lineWidth = sample.wind >= 35 ? 2.0 : 1.4;
            ctx.moveTo(pt.trail[i - 1][0], pt.trail[i - 1][1]);
            ctx.lineTo(pt.trail[i][0], pt.trail[i][1]);
            ctx.stroke();
          }
        }

        if ((m === "rain" && sample.rain >= 0.01) || (m === "combined" && sample.rain >= 0.08)) {
          ctx.beginPath();
          ctx.strokeStyle = `rgba(224, 242, 254, ${(0.85 * sample.fade).toFixed(2)})`;
          ctx.lineWidth = 1.6;
          ctx.moveTo(pt.x, pt.y);
          ctx.lineTo(pt.x + 2, pt.y + 9 + Math.min(10, sample.rain * 12));
          ctx.stroke();
        }

        if ((m === "snow" && sample.snow >= 0.01) || (m === "combined" && sample.snow >= 0.15)) {
          ctx.beginPath();
          ctx.fillStyle = `rgba(255, 255, 255, ${(0.9 * sample.fade).toFixed(2)})`;
          ctx.arc(pt.x, pt.y, 2.1, 0, Math.PI * 2);
          ctx.fill();
        }

        pt.x += sample.vx;
        pt.y += sample.vy;
      }

      if (m === "wind") {
        ctx.font = "700 9px Inter, sans-serif";
        ctx.textAlign = "center";
        for (let i = 0; i < projected.length; i += 6) {
          const p = projected[i];
          if (p.x < 390 || p.x > w - 80 || p.y < 60 || p.y > h - 100) continue;
          ctx.fillStyle = "rgba(15, 23, 42, 0.58)";
          ctx.beginPath();
          ctx.roundRect(p.x - 11, p.y - 7, 22, 14, 7);
          ctx.fill();
          ctx.fillStyle = "#ffffff";
          ctx.fillText(`${Math.round(p.wind)}`, p.x, p.y + 3);
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      map.off("movestart", resetTrails);
    };
  }, [map]);

  return (
    <canvas
      ref={canvasRef}
      style={{ position: "fixed", inset: 0, width: "100vw", height: "100vh", pointerEvents: "none", zIndex: 2 }}
    />
  );
}
