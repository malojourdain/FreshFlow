// ─── Enums ───

export const Plan = {
  STARTER: "STARTER",
  PROFESSIONAL: "PROFESSIONAL",
  ENTERPRISE: "ENTERPRISE",
} as const;
export type Plan = (typeof Plan)[keyof typeof Plan];

export const Role = {
  SUPER_ADMIN: "SUPER_ADMIN",
  ORG_ADMIN: "ORG_ADMIN",
  REGIONAL_MANAGER: "REGIONAL_MANAGER",
  STORE_MANAGER: "STORE_MANAGER",
  VIEWER: "VIEWER",
} as const;
export type Role = (typeof Role)[keyof typeof Role];

export const ProductCategory = {
  PRODUCE: "PRODUCE",
  DAIRY: "DAIRY",
  MEAT: "MEAT",
  BAKERY: "BAKERY",
  DELI: "DELI",
  SEAFOOD: "SEAFOOD",
  FROZEN: "FROZEN",
  BEVERAGES: "BEVERAGES",
  READY_MEALS: "READY_MEALS",
  OTHER: "OTHER",
} as const;
export type ProductCategory =
  (typeof ProductCategory)[keyof typeof ProductCategory];

export const InventoryStatus = {
  ACTIVE: "ACTIVE",
  LOW_STOCK: "LOW_STOCK",
  CRITICAL: "CRITICAL",
  EXPIRED: "EXPIRED",
  SOLD_OUT: "SOLD_OUT",
  PULLED: "PULLED",
} as const;
export type InventoryStatus =
  (typeof InventoryStatus)[keyof typeof InventoryStatus];

export const PriceChangeReason = {
  SCHEDULED_DECAY: "SCHEDULED_DECAY",
  DEMAND_ADJUSTMENT: "DEMAND_ADJUSTMENT",
  COMPETITOR_MATCH: "COMPETITOR_MATCH",
  WASTE_PREVENTION: "WASTE_PREVENTION",
  MANUAL_OVERRIDE: "MANUAL_OVERRIDE",
  INITIAL_PRICE: "INITIAL_PRICE",
} as const;
export type PriceChangeReason =
  (typeof PriceChangeReason)[keyof typeof PriceChangeReason];

export const CurveType = {
  LINEAR_DECAY: "LINEAR_DECAY",
  EXPONENTIAL_DECAY: "EXPONENTIAL_DECAY",
  STEPPED: "STEPPED",
  DEMAND_RESPONSIVE: "DEMAND_RESPONSIVE",
  CUSTOM: "CUSTOM",
} as const;
export type CurveType = (typeof CurveType)[keyof typeof CurveType];

export const WasteReason = {
  EXPIRED: "EXPIRED",
  DAMAGED: "DAMAGED",
  RECALLED: "RECALLED",
  QUALITY_DECLINE: "QUALITY_DECLINE",
  OVERSTOCK: "OVERSTOCK",
  OTHER: "OTHER",
} as const;
export type WasteReason = (typeof WasteReason)[keyof typeof WasteReason];

// ─── API Response Types ───

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface PaginatedResponse<T> extends ApiResponse<T[]> {
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

// ─── Auth Types ───

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  email: string;
  password: string;
  name: string;
  organizationName: string;
}

export interface AuthResponse {
  token: string;
  user: UserProfile;
}

export interface UserProfile {
  id: string;
  email: string;
  name: string;
  role: Role;
  organizationId: string;
  organizationName: string;
}

// ─── Dashboard KPIs ───

export interface DashboardKPIs {
  totalActiveSKUs: number;
  wasteReductionPct: number;
  revenueProtected: number;
  productsExpiringToday: number;
  averageDiscountPct: number;
  totalItemsSavedToday: number;
  totalValueSavedToday: number;
}

// ─── Webhook Types ───

export interface POSSaleEvent {
  event: "sale";
  store_code: string;
  transaction_id: string;
  timestamp: string;
  items: Array<{
    sku: string;
    barcode?: string;
    quantity: number;
    unit_price: number;
    total: number;
  }>;
}

export interface PriceUpdateEvent {
  event: "price_update";
  store_code: string;
  updates: Array<{
    sku: string;
    barcode?: string;
    new_price: number;
    previous_price: number;
    discount_pct: number;
    reason: string;
    effective_at: string;
    expires_at: string;
  }>;
}

// ─── Pricing Engine Types ───

export interface PricingContext {
  base_price: number;
  cost_price: number;
  life_fraction: number;
  quantity_remaining: number;
  daily_demand_forecast: number;
  price_elasticity: number;
  days_remaining: number;
  current_velocity: number;
  expected_velocity: number;
  margin_weight?: number;
  waste_weight?: number;
  throughput_weight?: number;
}

export interface PricingResult {
  optimal_price: number;
  discount_pct: number;
  sell_through_prob: number;
  margin_preserved_pct: number;
  waste_risk_pct: number;
  projected_daily_demand: number;
  days_to_clear: number;
  confidence: "high" | "low";
}

export interface SimulationRequest {
  productId: string;
  storeId: string;
  quantity: number;
  shelfLifeDays: number;
  basePrice: number;
  costPrice: number;
}

export interface SimulationResult {
  priceCurve: Array<{ day: number; price: number; discount: number }>;
  expectedRevenue: number;
  expectedWastePct: number;
  expectedMarginPct: number;
}
