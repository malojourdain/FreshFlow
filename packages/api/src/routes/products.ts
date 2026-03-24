import { Router } from "express";
import { prisma } from "../utils/prisma";
import { authenticate, requireRole } from "../middleware/auth";
import { AppError } from "../middleware/errorHandler";
import {
  createProductSchema,
  updateProductSchema,
  paginationSchema,
} from "@freshflow/shared";

export const productRouter = Router();
productRouter.use(authenticate);

productRouter.get("/", async (req, res, next) => {
  try {
    const { page, limit } = paginationSchema.parse(req.query);
    const orgId = req.user!.organizationId;
    const search = req.query.search as string | undefined;
    const category = req.query.category as string | undefined;
    const isActive = req.query.isActive !== undefined ? req.query.isActive === "true" : undefined;

    const where: any = { organizationId: orgId };
    if (category) where.category = category;
    if (isActive !== undefined) where.isActive = isActive;
    if (search) {
      where.OR = [
        { name: { contains: search, mode: "insensitive" } },
        { sku: { contains: search, mode: "insensitive" } },
        { barcode: { contains: search, mode: "insensitive" } },
      ];
    }

    const [products, total] = await Promise.all([
      prisma.product.findMany({
        where,
        include: {
          _count: { select: { inventory: true, salesTransactions: true } },
          inventory: {
            where: { status: { in: ["ACTIVE", "LOW_STOCK", "CRITICAL"] } },
            select: { currentDiscount: true },
          },
        },
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { name: "asc" },
      }),
      prisma.product.count({ where }),
    ]);

    const data = products.map((p) => {
      const avgDiscount =
        p.inventory.length > 0
          ? p.inventory.reduce((sum, i) => sum + Number(i.currentDiscount), 0) /
            p.inventory.length
          : 0;
      const { inventory: _, ...product } = p;
      return { ...product, avgDiscount: Math.round(avgDiscount * 10) / 10 };
    });

    res.json({
      success: true,
      data,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (err) {
    next(err);
  }
});

productRouter.post(
  "/",
  requireRole("ORG_ADMIN", "REGIONAL_MANAGER", "SUPER_ADMIN"),
  async (req, res, next) => {
    try {
      const data = createProductSchema.parse(req.body);
      const product = await prisma.product.create({
        data: {
          ...data,
          basePrice: data.basePrice,
          costPrice: data.costPrice,
          organizationId: req.user!.organizationId,
        },
      });
      res.status(201).json({ success: true, data: product });
    } catch (err) {
      next(err);
    }
  }
);

productRouter.post(
  "/import",
  requireRole("ORG_ADMIN", "REGIONAL_MANAGER", "SUPER_ADMIN"),
  async (req, res, next) => {
    try {
      const { products } = req.body;
      if (!Array.isArray(products) || products.length === 0) {
        throw new AppError(400, "Products array is required");
      }

      const orgId = req.user!.organizationId;
      let created = 0;
      let skipped = 0;

      for (const item of products) {
        try {
          const data = createProductSchema.parse(item);
          await prisma.product.upsert({
            where: { organizationId_sku: { organizationId: orgId, sku: data.sku } },
            create: { ...data, organizationId: orgId },
            update: { ...data },
          });
          created++;
        } catch {
          skipped++;
        }
      }

      res.json({
        success: true,
        data: { created, skipped, total: products.length },
      });
    } catch (err) {
      next(err);
    }
  }
);

productRouter.get("/:id", async (req, res, next) => {
  try {
    const product = await prisma.product.findFirst({
      where: { id: req.params.id, organizationId: req.user!.organizationId },
      include: {
        inventory: {
          where: { status: { in: ["ACTIVE", "LOW_STOCK", "CRITICAL"] } },
          include: { store: { select: { name: true, code: true } } },
          orderBy: { expirationDate: "asc" },
        },
        pricingCurves: { where: { isActive: true } },
        _count: { select: { salesTransactions: true, forecasts: true } },
      },
    });

    if (!product) throw new AppError(404, "Product not found");
    res.json({ success: true, data: product });
  } catch (err) {
    next(err);
  }
});

productRouter.patch(
  "/:id",
  requireRole("ORG_ADMIN", "REGIONAL_MANAGER", "STORE_MANAGER", "SUPER_ADMIN"),
  async (req, res, next) => {
    try {
      const data = updateProductSchema.parse(req.body);
      const result = await prisma.product.updateMany({
        where: { id: req.params.id, organizationId: req.user!.organizationId },
        data,
      });
      if (result.count === 0) throw new AppError(404, "Product not found");

      const product = await prisma.product.findUnique({ where: { id: req.params.id } });
      res.json({ success: true, data: product });
    } catch (err) {
      next(err);
    }
  }
);

productRouter.get("/:id/price-history", async (req, res, next) => {
  try {
    const startDate = req.query.startDate
      ? new Date(req.query.startDate as string)
      : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const endDate = req.query.endDate
      ? new Date(req.query.endDate as string)
      : new Date();

    const history = await prisma.pricePoint.findMany({
      where: {
        productId: req.params.id,
        product: { organizationId: req.user!.organizationId },
        appliedAt: { gte: startDate, lte: endDate },
      },
      orderBy: { appliedAt: "asc" },
      include: {
        inventory: { select: { batchId: true, store: { select: { name: true } } } },
      },
    });

    res.json({ success: true, data: history });
  } catch (err) {
    next(err);
  }
});

productRouter.get("/:id/sales-history", async (req, res, next) => {
  try {
    const startDate = req.query.startDate
      ? new Date(req.query.startDate as string)
      : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const endDate = req.query.endDate
      ? new Date(req.query.endDate as string)
      : new Date();

    const sales = await prisma.saleTransaction.findMany({
      where: {
        productId: req.params.id,
        product: { organizationId: req.user!.organizationId },
        transactionTime: { gte: startDate, lte: endDate },
      },
      orderBy: { transactionTime: "asc" },
      include: { store: { select: { name: true } } },
    });

    res.json({ success: true, data: sales });
  } catch (err) {
    next(err);
  }
});

productRouter.get("/:id/forecast", async (req, res, next) => {
  try {
    const forecasts = await prisma.demandForecast.findMany({
      where: {
        productId: req.params.id,
        product: { organizationId: req.user!.organizationId },
        forecastDate: { gte: new Date() },
      },
      orderBy: { forecastDate: "asc" },
      take: 14,
    });

    res.json({ success: true, data: forecasts });
  } catch (err) {
    next(err);
  }
});

productRouter.get("/:id/pricing-curve", async (req, res, next) => {
  try {
    const curves = await prisma.pricingCurve.findMany({
      where: {
        productId: req.params.id,
        product: { organizationId: req.user!.organizationId },
        isActive: true,
      },
    });

    res.json({ success: true, data: curves });
  } catch (err) {
    next(err);
  }
});
