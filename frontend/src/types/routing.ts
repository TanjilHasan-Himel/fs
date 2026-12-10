export type RiskLevel = "Low" | "Moderate" | "High" | "Severe" | "No Travel";
export type ThemeMode = "light" | "dark";
export type MapBasemap = "liberty" | "satellite" | "dark";
export type HeatmapMetric = "combined" | "wind" | "rain" | "snow";
export type IntervalMiles = 10 | 25 | 50;

export interface GeoPlace {
  name: string;
  lat: number;
  lon: number;
  admin1?: string;
  country_code?: string;
}

export interface Checkpoint {
  index: number;
  lat: number;
  lon: number;
  mile_marker: number;
  segment_miles: number;
  eta_seconds: number;
  eta_utc: string;
  wind_mph: number;
  rain_in_hr: number;
  snow_in_hr: number;
  risk_level: RiskLevel;
  risk_score: number;
  wind_risk: RiskLevel;
  rain_risk: RiskLevel;
  snow_risk: RiskLevel;
  load_override: boolean;
  reason: string;
  routeId?: string;
  routeName?: string;
}

export interface RouteSummary {
  miles_by_risk: Record<RiskLevel, number>;
  no_travel_miles: number;
  severe_miles: number;
  high_miles: number;
  weighted_avg_risk: number;
  max_risk_level: RiskLevel;
  has_no_travel: boolean;
  no_travel_reasons: string[];
}

export interface RouteOption {
  id: string;
  name: string;
  provider: string;
  distance_miles: number;
  duration_seconds: number;
  coordinates: [number, number][];
  checkpoints: Checkpoint[];
  summary: RouteSummary;
  rank: number;
  is_recommended: boolean;
  recommendation_reason: string;
}

export interface HeatmapPoint {
  lat: number;
  lon: number;
  wind: number[];
  wind_dir?: number[];
  rain: number[];
  snow: number[];
}

export interface HeatmapGrid {
  base_time_utc: string;
  hours_count: number;
  points: HeatmapPoint[];
}

export interface AnalyzeResponse {
  origin: GeoPlace;
  destination: GeoPlace;
  departure_time_utc: string;
  load_weight_lb: number;
  interval_miles: IntervalMiles;
  all_routes_hazardous: boolean;
  routes: RouteOption[];
  heatmap_grid: HeatmapGrid;
}

export interface AnalyzePayload {
  origin: string;
  destination: string;
  departure_time: string;
  load_weight_lb: number;
  interval_miles: IntervalMiles;
}
