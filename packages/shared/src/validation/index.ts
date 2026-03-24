import { z } from "zod";

// ─── Auth Schemas ───

export const loginSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

export const registerSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .regex(/[A-Z]/, "Must contain an uppercase letter")
    .regex(/[0-9]/, "Must contain a number"),
  name: z.string().min(2, "Name must be at least 2 characters"),
  organizationName: z
    .string()
    .min(2, "Organization name must be at least 2 characters"),
});

// ─── Product Schemas ───

export const productCategoryEnum = z.enum([
  "PRODUCE",
  "DAIRY",
  "MEAT",
  "BAKERY",
  "DELI",
  "SEAFOOD",
  "FROZEN",
  "BEVERAGES",
  "READY_MEALS",
  "OTHER",
]);

export const createProductSchema = z.object({
  sku: z.string().min(1, "SKU is required"),
  name: z.string().min(1, "Product name is required"),
  category: productCategoryEnum,
  subcategory: z.string().optional(),
  basePrice: z.number().positive("Base price must be positive"),
  costPrice: z.number().positive("Cost price must be positive"),
  unit: z.string().default("each"),
  typicalShelfLifeDays: z
    .number()
    .int()
    .positive("Shelf life must be positive"),
  imageUrl: z.string().url().optional(),
  barcode: z.string().optional(),
  metadata: z.record(z.unknown()).optional(),
});

export const updateProductSchema = createProductSchema.partial();

// ─── Store Schemas ───

export const createStoreSchema = z.object({
  name: z.string().min(1, "Store name is required"),
  code: z.string().min(1, "Store code is required"),
  address: z.string().optional(),
  timezone: z.string().default("UTC"),
});

export const updateStoreSchema = createStoreSchema.partial();

// ─── Inventory Schemas ───

export const stockBatchSchema = z.object({
  storeId: z.string().cuid(),
  productId: z.string().cuid(),
  batchId: z.string().min(1, "Batch ID is required"),
  quantityStocked: z.number().int().positive(),
  expirationDate: z.string().datetime(),
  currentPrice: z.number().positive().optional(),
});

export const updateInventorySchema = z.object({
  quantityRemaining: z.number().int().min(0).optional(),
  status: z
    .enum(["ACTIVE", "LOW_STOCK", "CRITICAL", "EXPIRED", "SOLD_OUT", "PULLED"])
    .optional(),
});

// ─── Pricing Schemas ───

export const curveTypeEnum = z.enum([
  "LINEAR_DECAY",
  "EXPONENTIAL_DECAY",
  "STEPPED",
  "DEMAND_RESPONSIVE",
  "CUSTOM",
]);

export const createPricingCurveSchema = z.object({
  productId: z.string().cuid(),
  storeId: z.string().cuid().optional(),
  curveType: curveTypeEnum.default("EXPONENTIAL_DECAY"),
  parameters: z.record(z.unknown()),
  minPrice: z.number().positive(),
  maxDiscountPct: z.number().min(0).max(100),
});

export const createPricingRuleSetSchema = z.object({
  name: z.string().min(1),
  description: z.string().optional(),
  rules: z.array(
    z.object({
      condition: z.string(),
      action: z.string(),
    })
  ),
  priority: z.number().int().default(0),
});

export const simulatePricingSchema = z.object({
  productId: z.string().cuid(),
  storeId: z.string().cuid(),
  quantity: z.number().int().positive(),
  shelfLifeDays: z.number().positive(),
  basePrice: z.number().positive(),
  costPrice: z.number().positive(),
});

// ─── Waste Schemas ───

export const logWasteSchema = z.object({
  productId: z.string(),
  productSku: z.string(),
  productName: z.string(),
  quantity: z.number().int().positive(),
  costValue: z.number().positive(),
  retailValue: z.number().positive(),
  reason: z.enum([
    "EXPIRED",
    "DAMAGED",
    "RECALLED",
    "QUALITY_DECLINE",
    "OVERSTOCK",
    "OTHER",
  ]),
});

// ─── Webhook Schemas ───

export const posSaleEventSchema = z.object({
  event: z.literal("sale"),
  store_code: z.string(),
  transaction_id: z.string(),
  timestamp: z.string().datetime(),
  items: z.array(
    z.object({
      sku: z.string(),
      barcode: z.string().optional(),
      quantity: z.number().positive(),
      unit_price: z.number().positive(),
      total: z.number().positive(),
    })
  ),
});

// ─── Query Params ───

export const paginationSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(25),
});

export const dateRangeSchema = z.object({
  startDate: z.string().datetime().optional(),
  endDate: z.string().datetime().optional(),
});
