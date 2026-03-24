import type { ProductCategory } from "../types";

/** Default price elasticity per category (used when insufficient data) */
export const DEFAULT_ELASTICITY: Record<string, number> = {
  PRODUCE: -2.0,
  DAIRY: -1.8,
  MEAT: -1.5,
  BAKERY: -2.5,
  DELI: -2.2,
  SEAFOOD: -1.3,
  FROZEN: -1.5,
  BEVERAGES: -2.0,
  READY_MEALS: -2.8,
  OTHER: -2.0,
};

/** Recalculation frequency based on days until expiry */
export const RECALC_SCHEDULE = [
  { maxDaysUntilExpiry: 0.25, intervalMinutes: 30 },  // < 6 hours
  { maxDaysUntilExpiry: 1, intervalMinutes: 120 },     // < 24 hours
  { maxDaysUntilExpiry: 3, intervalMinutes: 360 },     // 1-3 days
  { maxDaysUntilExpiry: 5, intervalMinutes: 720 },     // 3-5 days
  { maxDaysUntilExpiry: Infinity, intervalMinutes: 1440 }, // > 5 days
] as const;

/** Price rounding options */
export const PRICE_ROUNDING_OPTIONS = [
  { label: "Nearest $0.99", value: "99" },
  { label: "Nearest $0.49", value: "49" },
  { label: "Nearest $0.29", value: "29" },
  { label: "Nearest $0.25", value: "25" },
  { label: "No rounding", value: "none" },
] as const;

/** Minimum price hold duration in minutes (regulatory compliance) */
export const DEFAULT_MIN_PRICE_HOLD_MINUTES = 120;

/** Pagination defaults */
export const DEFAULT_PAGE_SIZE = 25;
export const MAX_PAGE_SIZE = 100;

/** Category display labels */
export const CATEGORY_LABELS: Record<string, string> = {
  PRODUCE: "Produce",
  DAIRY: "Dairy",
  MEAT: "Meat & Poultry",
  BAKERY: "Bakery",
  DELI: "Deli",
  SEAFOOD: "Seafood",
  FROZEN: "Frozen",
  BEVERAGES: "Beverages",
  READY_MEALS: "Ready Meals",
  OTHER: "Other",
};

/** Waste CO2 conversion factor: kg of food waste → kg CO2e */
export const WASTE_CO2_FACTOR = 2.5;

/** Average meal weight in kg for social impact calculation */
export const AVG_MEAL_WEIGHT_KG = 0.4;
