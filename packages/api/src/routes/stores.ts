import { Router } from "express";
import { prisma } from "../utils/prisma";
import { authenticate, requireRole } from "../middleware/auth";
import { AppError } from "../middleware/errorHandler";
import { createStoreSchema, updateStoreSchema, logWasteSchema, paginationSchema } from "@freshflow/shared";

export const storeRouter = Router();
storeRouter.use(authenticate);

storeRouter.get("/", async (req, res, next) => {
  try {
    const { page, limit } = paginationSchema.parse(req.query);
    const orgId = req.user!.organizationId;

    const [stores, total] = await Promise.all([
      prisma.store.findMany({
        where: { organizationId: orgId },
        include: {
          _count: {
            select: { inventory: true, salesTransactions: true, wasteLogs: true },
          },
        },
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { name: "asc" },
      }),
      prisma.store.count({ where: { organizationId: orgId } }),
    ]);

    res.json({
      success: true,
      data: stores,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (err) {
    next(err);
  }
});

storeRouter.post(
  "/",
  requireRole("ORG_ADMIN", "SUPER_ADMIN"),
  async (req, res, next) => {
    try {
      const data = createStoreSchema.parse(req.body);
      const store = await prisma.store.create({
        data: {
          ...data,
          organizationId: req.user!.organizationId,
        },
      });
      res.status(201).json({ success: true, data: store });
    } catch (err) {
      next(err);
    }
  }
);

storeRouter.get("/:id", async (req, res, next) => {
  try {
    const store = await prisma.store.findFirst({
      where: { id: req.params.id, organizationId: req.user!.organizationId },
      include: {
        _count: {
          select: { inventory: true, salesTransactions: true, wasteLogs: true },
        },
      },
    });

    if (!store) throw new AppError(404, "Store not found");
    res.json({ success: true, data: store });
  } catch (err) {
    next(err);
  }
});

storeRouter.patch(
  "/:id",
  requireRole("ORG_ADMIN", "REGIONAL_MANAGER", "SUPER_ADMIN"),
  async (req, res, next) => {
    try {
      const data = updateStoreSchema.parse(req.body);
      const store = await prisma.store.updateMany({
        where: { id: req.params.id, organizationId: req.user!.organizationId },
        data,
      });
      if (store.count === 0) throw new AppError(404, "Store not found");

      const updated = await prisma.store.findUnique({ where: { id: req.params.id } });
      res.json({ success: true, data: updated });
    } catch (err) {
      next(err);
    }
  }
);

storeRouter.get("/:id/inventory", async (req, res, next) => {
  try {
    const { page, limit } = paginationSchema.parse(req.query);
    const status = req.query.status as string | undefined;
    const category = req.query.category as string | undefined;

    const where: any = {
      storeId: req.params.id,
      store: { organizationId: req.user!.organizationId },
    };
    if (status) where.status = status;
    if (category) where.product = { category };

    const [items, total] = await Promise.all([
      prisma.storeInventory.findMany({
        where,
        include: { product: { select: { name: true, sku: true, category: true, basePrice: true } } },
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { expirationDate: "asc" },
      }),
      prisma.storeInventory.count({ where }),
    ]);

    res.json({
      success: true,
      data: items,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (err) {
    next(err);
  }
});

storeRouter.get("/:id/dashboard", async (req, res, next) => {
  try {
    const storeId = req.params.id;
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const tomorrowStart = new Date(todayStart.getTime() + 24 * 60 * 60 * 1000);

    const [
      inventoryCounts,
      expiringToday,
      todaySales,
      todayWaste,
      recentPriceChanges,
    ] = await Promise.all([
      prisma.storeInventory.groupBy({
        by: ["status"],
        where: { storeId },
        _count: true,
      }),
      prisma.storeInventory.count({
        where: {
          storeId,
          expirationDate: { gte: todayStart, lt: tomorrowStart },
          status: { in: ["ACTIVE", "LOW_STOCK", "CRITICAL"] },
        },
      }),
      prisma.saleTransaction.aggregate({
        where: { storeId, transactionTime: { gte: todayStart } },
        _sum: { unitPrice: true, discountAmount: true },
        _count: true,
      }),
      prisma.wasteLog.aggregate({
        where: { storeId, loggedAt: { gte: todayStart } },
        _sum: { costValue: true, retailValue: true },
        _count: true,
      }),
      prisma.pricePoint.findMany({
        where: { inventory: { storeId } },
        orderBy: { appliedAt: "desc" },
        take: 20,
        include: { product: { select: { name: true, sku: true } } },
      }),
    ]);

    res.json({
      success: true,
      data: {
        inventoryCounts,
        expiringToday,
        todaySales: {
          count: todaySales._count,
          revenue: todaySales._sum.unitPrice || 0,
          discountGiven: todaySales._sum.discountAmount || 0,
        },
        todayWaste: {
          count: todayWaste._count,
          costValue: todayWaste._sum.costValue || 0,
          retailValue: todayWaste._sum.retailValue || 0,
        },
        recentPriceChanges,
      },
    });
  } catch (err) {
    next(err);
  }
});

storeRouter.post("/:id/waste", authenticate, async (req, res, next) => {
  try {
    const data = logWasteSchema.parse(req.body);

    const store = await prisma.store.findFirst({
      where: { id: req.params.id, organizationId: req.user!.organizationId },
    });
    if (!store) throw new AppError(404, "Store not found");

    const wasteLog = await prisma.wasteLog.create({
      data: {
        ...data,
        storeId: req.params.id,
        loggedBy: req.user!.userId,
      },
    });

    res.status(201).json({ success: true, data: wasteLog });
  } catch (err) {
    next(err);
  }
});
