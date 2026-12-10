# Weather-Aware Truck Routing (Spotter Dispatch)

Full-stack **React + TypeScript + Material UI (MUI v6) + MapLibre GL JS** and **Django + Django REST Framework** application that helps truck drivers and dispatchers choose the safest, fastest route across 3 alternatives using **ETA-matched hourly weather forecasts**, **load weight risk overrides**, and a **60fps 0–48 hour corridor weather heatmap**.

---

## Architecture Overview

```text
React + MUI v6 + MapLibre GL JS (frontend/)
  ├── GET  /api/geocode/?q=...        -> Open-Meteo Geocoding (cached)
  └── POST /api/routes/analyze/       -> Django + DRF (backend/)
         ├── routes_client.py         -> OpenRouteService (driving-hgv) + OSRM fallback (3 routes)
         ├── sampler.py               -> Haversine interpolation every 10 / 25 / 50 mi + ETA
         ├── weather_client.py        -> Batched Open-Meteo UTC hourly forecast
         ├── risk_engine.py           -> Wind / Rain / Snow + Load Weight classification
         ├── recommender.py           -> 5-step deterministic tie-breaker ranking
         └── heatmap_grid.py          -> 0–48h corridor weather grid (in-memory 60fps scrub)
```

### Key Features
- **3 Distinct Route Options:** Uses OpenRouteService (`driving-hgv` truck profile when `ORS_API_KEY` is configured) with automatic key-free **OSRM** fallback and perpendicular-waypoint diversification to return 3 distinct corridors.
- **ETA-Matched Weather Sampling:** Samples checkpoints every **10, 25, or 50 miles** along each route and queries Open-Meteo in UTC for the truck's **estimated arrival hour** (`departure_time + cumulative_duration`) at each checkpoint.
- **Zero-Lag 0–48h Weather Corridor & Particles:** Preloads the 48-hour corridor weather grid (wind speed, wind direction, rain, snow) in the initial payload so scrubbing or playing the timeline animates the smooth corridor weather field, wind streamlines, rain/snow particles, and live truck position at 60fps with zero extra API calls.
- **Instant Load-Weight What-If:** Switching load weight (`20k / 35k / 45k lb` or custom weight) recalculates checkpoint risks, polylines, and route rankings immediately in-memory.
- **Daylight, Satellite & Night Modes + 3D View:** Google Maps / Windy-inspired UI built with custom MUI v6 + centralized CSS tokens (`frontend/src/styles/tokens.css`) and free OpenFreeMap / Esri tiles with 3D perspective toggle.

---

## Risk & Recommendation Rules

### Weather Thresholds
| Condition | Low | Moderate | High | Severe | No Travel |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Wind (mph)** | `< 25` | `25 – < 35` | `35 – < 45` | `45 – < 55` | `>= 55` |
| **Rain (in/hr)** | `< 0.10` | `0.10 – < 0.25` | `0.25 – < 0.50` | `0.50 – 1.00` | `> 1.00` |
| **Snow (in/hr)** | `< 0.5` | `0.5 – < 1.0` | `1.0 – < 2.0` | `2.0 – 3.0` | `> 3.0` |

### Load Weight Overrides (`load_weight_lb`)
- **Wind `>= 55 mph`** → `No Travel` (any load)
- **Wind `45 – < 55 mph` + Load `> 30,000 lb`** → `No Travel`
- **Wind `35 – < 45 mph` + Load `> 40,000 lb`** → Escalated to at least `Severe`

Final checkpoint risk is the highest severity across Wind, Rain, Snow, and Load overrides.

### Route Recommendation Priority
1. Routes with `0` `No Travel` miles always rank above routes with any `No Travel` miles (flagged clearly).
2. Fewest `Severe` miles
3. Fewest `High` miles
4. Lowest distance-weighted average risk (`Low=1, Moderate=2, High=3, Severe=4, No Travel=5`)
5. Shortest total travel time

---

## Local Setup

### 1. Backend (Django + DRF + pytest)
```bash
cd backend
python -m venv .venv
# Windows: .venv\Scripts\activate
# macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
python manage.py runserver
```

Run the backend test suite:
```bash
cd backend
pytest -v
```

### 2. Frontend (React + TypeScript + Vite + MUI v6 + MapLibre)
```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```
Open `http://localhost:5173`. Vite proxies `/api/*` requests directly to `http://127.0.0.1:8000`.

Run the frontend unit tests and production build:
```bash
cd frontend
npm test
npm run build
```

---

## Deployment (Render + Vercel)

- **Backend (Render):** Root Blueprint [`render.yaml`](render.yaml) and [`backend/Procfile`](backend/Procfile) configure Gunicorn + WhiteNoise. Set `CORS_ALLOWED_ORIGINS` to your Vercel URL (and optionally `ORS_API_KEY` for `driving-hgv` truck routing).
- **Frontend (Vercel):** Deploy `frontend/` with [`frontend/vercel.json`](frontend/vercel.json) and set `VITE_API_BASE_URL` to your deployed Render backend URL.
