import { Router } from "express";
import { prisma } from "../utils/prisma";
import { authenticate } from "../middleware/auth";

export const analyticsRouter = Router();
analyticsRouter.use(authenticate);

function getDateRange(query: any): { startDate: Date; endDate: Date } {
  const endDate = query.endDate ? new Date(query.endDate) : new Date();
  const startDate = query.startDate
    ? new Date(query.startDate)
    : new Date(endDate.getTime() - 30 * 24 * 60 * 60 * 1000);
  return { startDate, endDate };
}

analyticsRouter.get("/waste", async (req, res, next) => {
  try {
    const { startDate, endDate } = getDateRange(req.query);
    const orgId = req.user!.organizationId;
    const storeId = req.query.storeId as string | undefined;

    const where: any = {
      store: { organizationId: orgId },
      loggedAt: { gte: startDate, lte: endDate },
    };
    if (storeId) where.storeId = storeId;

    const [totals, byReason, byStore, trend] = await Promise.all([
      prisma.wasteLog.aggregate({
        where,
        _sum: { quantity: true, costValue: true, retailValue: true },
        _count: true,
      }),
      prisma.wasteLog.groupBy({
        by: ["reason"],
        where,
        _sum: { quantity: true, costValue: true },
        _count: true,
      }),
      prisma.wasteLog.groupBy({
        by: ["storeId"],
        where,
        _sum: { quantity: true, costValue: true, retailValue: true },
        _count: true,
      }),
      prisma.$queryRaw`
        SELECT
          DATE_TRUNC('day', "loggedAt") as date,
          SUM(quantity) as total_quantity,
          SUM("costValue") as total_cost,
          COUNT(*) as log_count
        FROM "WasteLog" w
        JOIN "Store" s ON w."storeId" = s.id
        WHERE s."organizationId" = ${orgId}
          AND w."loggedAt" >= ${startDate}
          AND w."loggedAt" <= ${endDate}
        GROUP BY DATE_TRUNC('day', "loggedAt")
        ORDER BY date ASC
      `,
    ]);

    res.json({
      success: true,
      data: { totals, byReason, byStore, trend },
    });
  } catch (err) {
    next(err);
  }
});

analyticsRouter.get("/revenue", async (req, res, next) => {
  try {
    const { startDate, endDate } = getDateRange(req.query);
    const orgId = req.user!.organizationId;

    const [totals, dailyRevenue] = await Promise.all([
      prisma.saleTransaction.aggregate({
        where: {
          store: { organizationId: orgId },
          transactionTime: { gte: startDate, lte: endDate },
        },
        _sum: { unitPrice: true, basePrice: true, discountAmount: true },
        _count: true,
      }),
      prisma.$queryRaw`
        SELECT
          DATE_TRUNC('day', "transactionTime") as date,
          SUM("unitPrice" * quantity) as revenue,
          SUM("discountAmount" * quantity) as discount_given,
          SUM("basePrice" * quantity) as full_price_revenue,
          SUM(quantity) as units_sold
        FROM "SaleTransaction" st
        JOIN "Store" s ON st."storeId" = s.id
        WHERE s."organizationId" = ${orgId}
          AND st."transactionTime" >= ${startDate}
          AND st."transactionTime" <= ${endDate}
        GROUP BY DATE_TRUNC('day', "transactionTime")
        ORDER BY date ASC
      `,
    ]);

    // Revenue from items that would have been wasted
    const wasteValue = await prisma.wasteLog.aggregate({
      where: {
        store: { organizationId: orgId },
        loggedAt: { gte: startDate, lte: endDate },
      },
      _sum: { retailValue: true },
    });

    const totalRevenue = Number(totals._sum.unitPrice || 0);
    const totalDiscount = Number(totals._sum.discountAmount || 0);
    const totalBaseline = Number(totals._sum.basePrice || 0);

    res.json({
      success: true,
      data: {
        totalRevenue,
        totalDiscount,
        totalBaseline,
        marginPreservedPct: totalBaseline > 0
          ? Math.round(((totalRevenue) / totalBaseline) * 100 * 10) / 10
          : 100,
        revenueLift: Number(wasteValue._sum.retailValue || 0) * 0.6, // estimate 60% recovery
        transactionCount: totals._count,
        dailyRevenue,
      },
    });
  } catch (err) {
    next(err);
  }
});

analyticsRouter.get("/sell-through", async (req, res, next) => {
  try {
    const orgId = req.user!.organizationId;

    // Get active and recently expired inventory to calculate sell-through
    const inventory = await prisma.storeInventory.findMany({
      where: {
        store: { organizationId: orgId },
        status: { in: ["ACTIVE", "LOW_STOCK", "CRITICAL", "SOLD_OUT", "EXPIRED"] },
      },
      select: {
        quantityStocked: true,
        quantityRemaining: true,
        status: true,
        product: { select: { category: true } },
      },
    });

    const byCategory: Record<string, { stocked: number; remaining: number; count: number }> = {};
    for (const item of inventory) {
      const cat = item.product.category;
      if (!byCategory[cat]) byCategory[cat] = { stocked: 0, remaining: 0, count: 0 };
      byCategory[cat].stocked += item.quantityStocked;
      byCategory[cat].remaining += item.quantityRemaining;
      byCategory[cat].count++;
    }

    const sellThrough = Object.entries(byCategory).map(([category, data]) => ({
      category,
      sellThroughPct:
        data.stocked > 0
          ? Math.round(((data.stocked - data.remaining) / data.stocked) * 100 * 10) / 10
          : 0,
      totalStocked: data.stocked,
      totalRemaining: data.remaining,
      batchCount: data.count,
    }));

    res.json({ success: true, data: sellThrough });
  } catch (err) {
    next(err);
  }
});

analyticsRouter.get("/forecast-accuracy", async (req, res, next) => {
  try {
    const orgId = req.user!.organizationId;
    const { startDate, endDate } = getDateRange(req.query);

    const forecasts = await prisma.demandForecast.findMany({
      where: {
        product: { organizationId: orgId },
        forecastDate: { gte: startDate, lte: endDate },
      },
      select: {
        forecastDate: true,
        expectedUnits: true,
        confidenceLow: true,
        confidenceHigh: true,
        modelVersion: true,
        storeId: true,
        productId: true,
      },
    });

    // In production, compare forecasts against actual sales for MAPE calculation
    res.json({
      success: true,
      data: {
        forecasts,
        totalForecasts: forecasts.length,
        modelVersions: [...new Set(forecasts.map((f) => f.modelVersion))],
      },
    });
  } catch (err) {
    next(err);
  }
});

analyticsRouter.get("/impact", async (req, res, next) => {
  try {
    const orgId = req.user!.organizationId;
    const { startDate, endDate } = getDateRange(req.query);

    const [waste, sales] = await Promise.all([
      prisma.wasteLog.aggregate({
        where: {
          store: { organizationId: orgId },
          loggedAt: { gte: startDate, lte: endDate },
        },
        _sum: { quantity: true, costValue: true, retailValue: true },
      }),
      prisma.saleTransaction.aggregate({
        where: {
          store: { organizationId: orgId },
          transactionTime: { gte: startDate, lte: endDate },
          discountAmount: { gt: 0 },
        },
        _sum: { quantity: true, discountAmount: true },
        _count: true,
      }),
    ]);

    const wastedUnits = Number(waste._sum.quantity || 0);
    const soldDiscountedUnits = Number(sales._sum.quantity || 0);
    const totalSaved = soldDiscountedUnits; // items sold at discount = saved from waste

    // Rough estimates
    const avgWeightKg = 0.5;
    const foodSavedKg = totalSaved * avgWeightKg;
    const co2Avoided = foodSavedKg * 2.5;
    const mealsProvided = Math.floor(foodSavedKg / 0.4);

    res.json({
      success: true,
      data: {
        foodWastedUnits: wastedUnits,
        foodSavedUnits: totalSaved,
        foodSavedKg: Math.round(foodSavedKg),
        co2AvoidedKg: Math.round(co2Avoided),
        mealsProvided,
        discountTransactions: sales._count,
        totalDiscountValue: Number(sales._sum.discountAmount || 0),
      },
    });
  } catch (err) {
    next(err);
  }
});
