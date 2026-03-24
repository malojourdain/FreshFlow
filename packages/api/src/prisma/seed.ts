import { PrismaClient, ProductCategory, CurveType, WasteReason, PriceChangeReason, InventoryStatus } from "@prisma/client";
import * as bcrypt from "bcryptjs";

const prisma = new PrismaClient();

// ─── HELPERS ───

function rand(min: number, max: number) {
  return Math.random() * (max - min) + min;
}
function randInt(min: number, max: number) {
  return Math.floor(rand(min, max + 1));
}
function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}
function daysAgo(n: number): Date {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d;
}
function daysFromNow(n: number): Date {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d;
}

// ─── PRODUCT CATALOG ───

interface ProductDef {
  sku: string;
  name: string;
  category: ProductCategory;
  subcategory: string;
  basePrice: number;
  costPrice: number;
  unit: string;
  shelfLife: number;
}

const PRODUCTS: ProductDef[] = [
  // PRODUCE (12)
  { sku: "PRD-001", name: "Organic Strawberries 1lb", category: "PRODUCE", subcategory: "Berries", basePrice: 4.99, costPrice: 2.10, unit: "pack", shelfLife: 5 },
  { sku: "PRD-002", name: "Baby Spinach 5oz", category: "PRODUCE", subcategory: "Greens", basePrice: 3.49, costPrice: 1.40, unit: "bag", shelfLife: 7 },
  { sku: "PRD-003", name: "Avocados (each)", category: "PRODUCE", subcategory: "Fruit", basePrice: 1.99, costPrice: 0.80, unit: "each", shelfLife: 5 },
  { sku: "PRD-004", name: "Bananas (bunch)", category: "PRODUCE", subcategory: "Fruit", basePrice: 1.29, costPrice: 0.45, unit: "bunch", shelfLife: 6 },
  { sku: "PRD-005", name: "Mixed Berries 12oz", category: "PRODUCE", subcategory: "Berries", basePrice: 5.99, costPrice: 2.80, unit: "pack", shelfLife: 4 },
  { sku: "PRD-006", name: "Romaine Hearts 3pk", category: "PRODUCE", subcategory: "Greens", basePrice: 3.99, costPrice: 1.60, unit: "pack", shelfLife: 7 },
  { sku: "PRD-007", name: "Grape Tomatoes 1pt", category: "PRODUCE", subcategory: "Vegetables", basePrice: 3.49, costPrice: 1.30, unit: "pack", shelfLife: 8 },
  { sku: "PRD-008", name: "Fresh Herbs Bundle", category: "PRODUCE", subcategory: "Herbs", basePrice: 2.99, costPrice: 1.10, unit: "bunch", shelfLife: 5 },
  { sku: "PRD-009", name: "Organic Blueberries 6oz", category: "PRODUCE", subcategory: "Berries", basePrice: 4.49, costPrice: 2.00, unit: "pack", shelfLife: 7 },
  { sku: "PRD-010", name: "Mango (each)", category: "PRODUCE", subcategory: "Fruit", basePrice: 1.49, costPrice: 0.55, unit: "each", shelfLife: 5 },
  { sku: "PRD-011", name: "Fresh Cut Pineapple", category: "PRODUCE", subcategory: "Fruit", basePrice: 4.99, costPrice: 1.80, unit: "container", shelfLife: 3 },
  { sku: "PRD-012", name: "Kale Bunch", category: "PRODUCE", subcategory: "Greens", basePrice: 2.49, costPrice: 0.90, unit: "bunch", shelfLife: 6 },

  // DAIRY (10)
  { sku: "DRY-001", name: "Whole Milk 1gal", category: "DAIRY", subcategory: "Milk", basePrice: 3.99, costPrice: 1.80, unit: "gallon", shelfLife: 12 },
  { sku: "DRY-002", name: "Greek Yogurt Plain 32oz", category: "DAIRY", subcategory: "Yogurt", basePrice: 5.49, costPrice: 2.60, unit: "tub", shelfLife: 21 },
  { sku: "DRY-003", name: "Oat Milk 64oz", category: "DAIRY", subcategory: "Alt Milk", basePrice: 4.29, costPrice: 1.90, unit: "carton", shelfLife: 10 },
  { sku: "DRY-004", name: "Shredded Mozzarella 8oz", category: "DAIRY", subcategory: "Cheese", basePrice: 3.79, costPrice: 1.60, unit: "bag", shelfLife: 30 },
  { sku: "DRY-005", name: "Large Eggs 12ct", category: "DAIRY", subcategory: "Eggs", basePrice: 3.49, costPrice: 1.50, unit: "dozen", shelfLife: 28 },
  { sku: "DRY-006", name: "Heavy Cream 16oz", category: "DAIRY", subcategory: "Cream", basePrice: 3.99, costPrice: 1.70, unit: "pint", shelfLife: 14 },
  { sku: "DRY-007", name: "Butter Unsalted 1lb", category: "DAIRY", subcategory: "Butter", basePrice: 4.99, costPrice: 2.40, unit: "pack", shelfLife: 60 },
  { sku: "DRY-008", name: "Cream Cheese 8oz", category: "DAIRY", subcategory: "Cheese", basePrice: 2.99, costPrice: 1.20, unit: "pack", shelfLife: 21 },
  { sku: "DRY-009", name: "Strawberry Yogurt 4pk", category: "DAIRY", subcategory: "Yogurt", basePrice: 3.99, costPrice: 1.70, unit: "pack", shelfLife: 18 },
  { sku: "DRY-010", name: "Half & Half 32oz", category: "DAIRY", subcategory: "Cream", basePrice: 3.29, costPrice: 1.40, unit: "carton", shelfLife: 14 },

  // BAKERY (8)
  { sku: "BKR-001", name: "Sourdough Loaf", category: "BAKERY", subcategory: "Bread", basePrice: 5.49, costPrice: 1.90, unit: "loaf", shelfLife: 4 },
  { sku: "BKR-002", name: "Croissants 4pk", category: "BAKERY", subcategory: "Pastries", basePrice: 4.99, costPrice: 1.80, unit: "pack", shelfLife: 3 },
  { sku: "BKR-003", name: "Whole Wheat Bread", category: "BAKERY", subcategory: "Bread", basePrice: 3.99, costPrice: 1.40, unit: "loaf", shelfLife: 5 },
  { sku: "BKR-004", name: "Blueberry Muffins 4pk", category: "BAKERY", subcategory: "Muffins", basePrice: 5.99, costPrice: 2.20, unit: "pack", shelfLife: 3 },
  { sku: "BKR-005", name: "Cinnamon Rolls 6pk", category: "BAKERY", subcategory: "Pastries", basePrice: 6.99, costPrice: 2.50, unit: "pack", shelfLife: 4 },
  { sku: "BKR-006", name: "Baguette", category: "BAKERY", subcategory: "Bread", basePrice: 2.99, costPrice: 0.90, unit: "each", shelfLife: 2 },
  { sku: "BKR-007", name: "Chocolate Chip Cookies 12ct", category: "BAKERY", subcategory: "Cookies", basePrice: 4.49, costPrice: 1.60, unit: "pack", shelfLife: 5 },
  { sku: "BKR-008", name: "Everything Bagels 6pk", category: "BAKERY", subcategory: "Bagels", basePrice: 3.99, costPrice: 1.30, unit: "pack", shelfLife: 4 },

  // MEAT (8)
  { sku: "MET-001", name: "Chicken Breast 1lb", category: "MEAT", subcategory: "Poultry", basePrice: 6.99, costPrice: 3.50, unit: "lb", shelfLife: 5 },
  { sku: "MET-002", name: "Ground Beef 80/20 1lb", category: "MEAT", subcategory: "Beef", basePrice: 5.99, costPrice: 3.20, unit: "lb", shelfLife: 4 },
  { sku: "MET-003", name: "Pork Chops 1lb", category: "MEAT", subcategory: "Pork", basePrice: 5.49, costPrice: 2.80, unit: "lb", shelfLife: 5 },
  { sku: "MET-004", name: "Turkey Deli Slices 8oz", category: "MEAT", subcategory: "Deli Meat", basePrice: 4.99, costPrice: 2.30, unit: "pack", shelfLife: 7 },
  { sku: "MET-005", name: "Bacon 12oz", category: "MEAT", subcategory: "Pork", basePrice: 6.49, costPrice: 3.00, unit: "pack", shelfLife: 14 },
  { sku: "MET-006", name: "Italian Sausage 4ct", category: "MEAT", subcategory: "Sausage", basePrice: 5.99, costPrice: 2.70, unit: "pack", shelfLife: 6 },
  { sku: "MET-007", name: "NY Strip Steak 10oz", category: "MEAT", subcategory: "Beef", basePrice: 14.99, costPrice: 8.50, unit: "each", shelfLife: 4 },
  { sku: "MET-008", name: "Rotisserie Chicken", category: "MEAT", subcategory: "Prepared", basePrice: 8.99, costPrice: 4.20, unit: "each", shelfLife: 3 },

  // SEAFOOD (6)
  { sku: "SEA-001", name: "Atlantic Salmon Fillet 8oz", category: "SEAFOOD", subcategory: "Fish", basePrice: 14.99, costPrice: 8.00, unit: "fillet", shelfLife: 3 },
  { sku: "SEA-002", name: "Jumbo Shrimp 1lb", category: "SEAFOOD", subcategory: "Shellfish", basePrice: 12.99, costPrice: 7.50, unit: "lb", shelfLife: 3 },
  { sku: "SEA-003", name: "Tilapia Fillets 1lb", category: "SEAFOOD", subcategory: "Fish", basePrice: 8.99, costPrice: 4.50, unit: "lb", shelfLife: 3 },
  { sku: "SEA-004", name: "Crab Cakes 2pk", category: "SEAFOOD", subcategory: "Prepared", basePrice: 9.99, costPrice: 5.00, unit: "pack", shelfLife: 4 },
  { sku: "SEA-005", name: "Smoked Salmon 4oz", category: "SEAFOOD", subcategory: "Smoked", basePrice: 8.99, costPrice: 4.80, unit: "pack", shelfLife: 14 },
  { sku: "SEA-006", name: "Mahi Mahi 6oz", category: "SEAFOOD", subcategory: "Fish", basePrice: 11.99, costPrice: 6.50, unit: "fillet", shelfLife: 3 },

  // DELI (4)
  { sku: "DEL-001", name: "Rotisserie Chicken Salad 1lb", category: "DELI", subcategory: "Salads", basePrice: 7.99, costPrice: 3.50, unit: "lb", shelfLife: 4 },
  { sku: "DEL-002", name: "Fresh Sushi Variety 12pc", category: "DELI", subcategory: "Sushi", basePrice: 12.99, costPrice: 6.00, unit: "pack", shelfLife: 1 },
  { sku: "DEL-003", name: "Caesar Wrap", category: "DELI", subcategory: "Wraps", basePrice: 6.99, costPrice: 2.80, unit: "each", shelfLife: 2 },
  { sku: "DEL-004", name: "Hummus & Veggie Tray", category: "DELI", subcategory: "Platters", basePrice: 8.99, costPrice: 3.80, unit: "tray", shelfLife: 5 },

  // READY_MEALS (4)
  { sku: "RDY-001", name: "Chicken Tikka Masala", category: "READY_MEALS", subcategory: "Indian", basePrice: 8.99, costPrice: 3.80, unit: "meal", shelfLife: 4 },
  { sku: "RDY-002", name: "Mac & Cheese Family Size", category: "READY_MEALS", subcategory: "American", basePrice: 7.99, costPrice: 3.20, unit: "tray", shelfLife: 5 },
  { sku: "RDY-003", name: "Veggie Stir Fry Bowl", category: "READY_MEALS", subcategory: "Asian", basePrice: 6.99, costPrice: 2.80, unit: "bowl", shelfLife: 3 },
  { sku: "RDY-004", name: "Beef Lasagna", category: "READY_MEALS", subcategory: "Italian", basePrice: 9.99, costPrice: 4.50, unit: "tray", shelfLife: 5 },
];

// ─── STORES ───

const STORES = [
  { code: "DT-001", name: "Downtown Flagship", address: "123 Main St, Downtown", timezone: "America/New_York" },
  { code: "SB-002", name: "Suburban Mall", address: "456 Oak Ave, Suburbia", timezone: "America/New_York" },
  { code: "AP-003", name: "Airport Express", address: "789 Terminal Blvd, Airport", timezone: "America/New_York" },
];

// ─── MAIN SEED ───

async function main() {
  console.log("🌱 Seeding FreshFlow demo data...\n");

  // 1. Organization
  const org = await prisma.organization.upsert({
    where: { slug: "greengrocer-markets" },
    update: {},
    create: {
      name: "GreenGrocer Markets",
      slug: "greengrocer-markets",
      plan: "STARTER",
      settings: {
        marginFloor: 5,
        maxDiscount: 70,
        wasteTarget: 2,
        pricingPhilosophy: 50,
        currency: "USD",
      },
    },
  });
  console.log(`  ✓ Organization: ${org.name}`);

  // 2. Users
  const passwordHash = await bcrypt.hash("demo123", 10);
  const users = [
    { email: "admin@greengrocer.com", name: "Demo Admin", role: "ORG_ADMIN" as const },
    { email: "manager@greengrocer.com", name: "Sarah Chen", role: "STORE_MANAGER" as const },
    { email: "viewer@greengrocer.com", name: "Mike Johnson", role: "VIEWER" as const },
  ];
  for (const u of users) {
    await prisma.user.upsert({
      where: { email: u.email },
      update: {},
      create: { ...u, passwordHash, organizationId: org.id },
    });
  }
  console.log(`  ✓ Users: ${users.length} created`);

  // 3. Stores
  const storeRecords = [];
  for (const s of STORES) {
    const store = await prisma.store.upsert({
      where: { organizationId_code: { organizationId: org.id, code: s.code } },
      update: {},
      create: { ...s, organizationId: org.id },
    });
    storeRecords.push(store);
  }
  console.log(`  ✓ Stores: ${storeRecords.length} created`);

  // 4. Products
  const productRecords = [];
  for (const p of PRODUCTS) {
    const product = await prisma.product.upsert({
      where: { organizationId_sku: { organizationId: org.id, sku: p.sku } },
      update: {},
      create: {
        organizationId: org.id,
        sku: p.sku,
        name: p.name,
        category: p.category,
        subcategory: p.subcategory,
        basePrice: p.basePrice,
        costPrice: p.costPrice,
        unit: p.unit,
        typicalShelfLifeDays: p.shelfLife,
        isActive: true,
      },
    });
    productRecords.push(product);
  }
  console.log(`  ✓ Products: ${productRecords.length} created`);

  // 5. Inventory batches (active stock across stores)
  console.log("  ⏳ Generating inventory batches...");
  let invCount = 0;
  const inventoryRecords: Array<{ id: string; productId: string; storeId: string }> = [];

  for (const store of storeRecords) {
    for (const product of productRecords) {
      // Each store carries ~70% of products
      if (Math.random() > 0.7) continue;

      const pDef = PRODUCTS.find((p) => p.sku === product.sku)!;
      const daysLeft = randInt(0, pDef.shelfLife);
      const expirationDate = daysFromNow(daysLeft);
      const stockedDaysAgo = pDef.shelfLife - daysLeft;
      const quantityStocked = randInt(10, 80);
      const sold = Math.min(quantityStocked, randInt(0, Math.floor(quantityStocked * 0.8)));
      const quantityRemaining = quantityStocked - sold;
      const lifeFrac = daysLeft / pDef.shelfLife;
      const discount = Math.max(0, Math.min(70, (1 - lifeFrac) * 50 + rand(-5, 5)));
      const currentPrice = Math.max(pDef.costPrice, pDef.basePrice * (1 - discount / 100));
      const status: InventoryStatus =
        daysLeft === 0 ? "EXPIRED" :
        daysLeft <= 1 ? "CRITICAL" :
        quantityRemaining <= 3 ? "LOW_STOCK" :
        quantityRemaining === 0 ? "SOLD_OUT" : "ACTIVE";

      const inv = await prisma.storeInventory.create({
        data: {
          storeId: store.id,
          productId: product.id,
          batchId: `BATCH-${store.code}-${product.sku}-${Date.now()}-${invCount}`,
          quantityStocked,
          quantityRemaining,
          stockedAt: daysAgo(stockedDaysAgo),
          expirationDate,
          currentPrice: +currentPrice.toFixed(2),
          currentDiscount: +discount.toFixed(2),
          status,
        },
      });
      inventoryRecords.push({ id: inv.id, productId: product.id, storeId: store.id });
      invCount++;
    }
  }
  console.log(`  ✓ Inventory batches: ${invCount}`);

  // 6. Price points (history for each inventory item)
  console.log("  ⏳ Generating price history...");
  let pricePointCount = 0;
  for (const inv of inventoryRecords) {
    const pDef = PRODUCTS.find((_, i) => productRecords[i].id === inv.productId);
    if (!pDef) continue;
    const steps = randInt(1, 4);
    for (let s = 0; s < steps; s++) {
      const decay = (s + 1) / (steps + 1);
      const price = Math.max(pDef.costPrice, pDef.basePrice * (1 - decay * 0.5));
      await prisma.pricePoint.create({
        data: {
          inventoryId: inv.id,
          productId: inv.productId,
          price: +price.toFixed(2),
          discountPct: +((1 - price / pDef.basePrice) * 100).toFixed(2),
          reason: s === 0 ? "INITIAL_PRICE" : pick(["SCHEDULED_DECAY", "DEMAND_ADJUSTMENT", "WASTE_PREVENTION"]) as PriceChangeReason,
          appliedAt: daysAgo(steps - s),
          generatedBy: "OPTIMIZER",
        },
      });
      pricePointCount++;
    }
  }
  console.log(`  ✓ Price points: ${pricePointCount}`);

  // 7. Sales transactions (90 days of history)
  console.log("  ⏳ Generating 90 days of sales history...");
  let salesCount = 0;
  for (let dayOffset = 90; dayOffset >= 0; dayOffset--) {
    const date = daysAgo(dayOffset);
    const dayOfWeek = date.getDay();
    const weekendMultiplier = dayOfWeek === 0 || dayOfWeek === 6 ? 1.4 : 1;

    for (const store of storeRecords) {
      // ~30-50 transactions per store per day
      const txCount = Math.floor(randInt(30, 50) * weekendMultiplier);
      for (let t = 0; t < txCount; t++) {
        const product = pick(productRecords);
        const pDef = PRODUCTS.find((p) => p.sku === product.sku)!;
        const quantity = randInt(1, 5);
        const daysUntilExpiry = randInt(0, pDef.shelfLife);
        const lifeFrac = daysUntilExpiry / pDef.shelfLife;
        const discount = Math.max(0, (1 - lifeFrac) * rand(20, 50));
        const unitPrice = Math.max(pDef.costPrice, pDef.basePrice * (1 - discount / 100));
        const discountAmount = (pDef.basePrice - unitPrice) * quantity;

        const txTime = new Date(date);
        txTime.setHours(randInt(7, 21), randInt(0, 59));

        await prisma.saleTransaction.create({
          data: {
            storeId: store.id,
            productId: product.id,
            quantity,
            unitPrice: +unitPrice.toFixed(2),
            basePrice: pDef.basePrice,
            discountAmount: +Math.max(0, discountAmount).toFixed(2),
            transactionTime: txTime,
            posTransactionId: `POS-${store.code}-${Date.now()}-${salesCount}`,
            daysUntilExpiry,
          },
        });
        salesCount++;
      }
    }
  }
  console.log(`  ✓ Sales transactions: ${salesCount}`);

  // 8. Waste logs (90 days)
  console.log("  ⏳ Generating waste logs...");
  let wasteCount = 0;
  const wasteReasons: WasteReason[] = ["EXPIRED", "QUALITY_DECLINE", "DAMAGED", "OVERSTOCK", "OTHER"];

  for (let dayOffset = 90; dayOffset >= 0; dayOffset--) {
    for (const store of storeRecords) {
      // 2-6 waste events per store per day
      const count = randInt(2, 6);
      for (let w = 0; w < count; w++) {
        const product = pick(productRecords);
        const pDef = PRODUCTS.find((p) => p.sku === product.sku)!;
        const quantity = randInt(1, 8);
        const logDate = daysAgo(dayOffset);
        logDate.setHours(randInt(6, 10));

        await prisma.wasteLog.create({
          data: {
            storeId: store.id,
            productId: product.id,
            productSku: pDef.sku,
            productName: pDef.name,
            quantity,
            costValue: +(pDef.costPrice * quantity).toFixed(2),
            retailValue: +(pDef.basePrice * quantity).toFixed(2),
            reason: pick(wasteReasons),
            loggedAt: logDate,
          },
        });
        wasteCount++;
      }
    }
  }
  console.log(`  ✓ Waste logs: ${wasteCount}`);

  // 9. Pricing rules
  const rules = [
    {
      name: "Expiry Emergency",
      description: "Aggressive markdown for items expiring within 24h",
      rules: { condition: "daysUntilExpiry <= 1", action: "setDiscount(50%)" },
      priority: 10,
    },
    {
      name: "Bakery Weekend Push",
      description: "Higher discounts for bakery items on Sunday",
      rules: { condition: "dayOfWeek = Sunday AND category = BAKERY", action: "maxDiscount(60%)" },
      priority: 8,
    },
    {
      name: "Slow Mover Boost",
      description: "Increase discount when sales underperform forecast",
      rules: { condition: "actualSales < expectedSales * 0.7", action: "increaseDiscount(10%)" },
      priority: 5,
    },
    {
      name: "Seafood Quick Clear",
      description: "Fast price decay for short shelf-life seafood",
      rules: { condition: "category = SEAFOOD AND daysUntilExpiry <= 2", action: "setDiscount(40%)" },
      priority: 7,
    },
  ];

  for (const r of rules) {
    await prisma.pricingRuleSet.create({
      data: { organizationId: org.id, ...r },
    });
  }
  console.log(`  ✓ Pricing rules: ${rules.length}`);

  // 10. Pricing curves for selected products
  const curveProducts = productRecords.slice(0, 8);
  const curveTypes: CurveType[] = ["EXPONENTIAL_DECAY", "LINEAR_DECAY", "STEPPED", "DEMAND_RESPONSIVE"];
  for (const product of curveProducts) {
    const pDef = PRODUCTS.find((p) => p.sku === product.sku)!;
    await prisma.pricingCurve.create({
      data: {
        productId: product.id,
        curveType: pick(curveTypes),
        parameters: { decayRate: rand(0.5, 2.0).toFixed(2), steepness: rand(1, 3).toFixed(2) },
        minPrice: pDef.costPrice,
        maxDiscountPct: randInt(40, 65),
        isActive: true,
      },
    });
  }
  console.log(`  ✓ Pricing curves: ${curveProducts.length}`);

  // 11. Demand forecasts (next 7 days)
  console.log("  ⏳ Generating demand forecasts...");
  let forecastCount = 0;
  for (const store of storeRecords) {
    for (const product of productRecords.slice(0, 20)) {
      for (let d = 0; d < 7; d++) {
        const expected = rand(5, 40);
        await prisma.demandForecast.create({
          data: {
            productId: product.id,
            storeId: store.id,
            forecastDate: daysFromNow(d),
            expectedUnits: +expected.toFixed(2),
            confidenceLow: +(expected * 0.7).toFixed(2),
            confidenceHigh: +(expected * 1.3).toFixed(2),
            modelVersion: "ewma-v1",
            factors: { dayOfWeek: daysFromNow(d).getDay(), trend: rand(-0.1, 0.1).toFixed(3) },
          },
        });
        forecastCount++;
      }
    }
  }
  console.log(`  ✓ Demand forecasts: ${forecastCount}`);

  console.log("\n🎉 Seed complete!");
}

main()
  .catch((e) => {
    console.error("❌ Seed failed:", e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
