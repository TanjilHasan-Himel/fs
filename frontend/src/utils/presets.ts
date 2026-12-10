import type { IntervalMiles } from "../types/routing";

export interface TripPreset {
  label: string;
  origin: string;
  destination: string;
  loadWeightLb: number;
  intervalMiles: IntervalMiles;
}

export const FREIGHT_PRESETS: TripPreset[] = [
  {
    label: "Denver → Chicago (42k lb)",
    origin: "Denver, CO",
    destination: "Chicago, IL",
    loadWeightLb: 42000,
    intervalMiles: 25,
  },
  {
    label: "Seattle → Salt Lake (35k lb)",
    origin: "Seattle, WA",
    destination: "Salt Lake City, UT",
    loadWeightLb: 35000,
    intervalMiles: 25,
  },
  {
    label: "Cheyenne → Minneapolis (45k lb)",
    origin: "Cheyenne, WY",
    destination: "Minneapolis, MN",
    loadWeightLb: 45000,
    intervalMiles: 25,
  },
];
