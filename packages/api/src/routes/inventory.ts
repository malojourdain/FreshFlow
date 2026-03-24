import { Router } from "express";
import { prisma } from "../utils/prisma";
import { authenticate, requireRole } from "../middleware/auth";
import { AppError } from "../middleware/errorHandler";
import { stockBatchSchema, updateInventorySchema } from "@freshflow/shared";

export const inventoryRouter = Router();
inventoryRouter.use(authenticate);

inventoryRouter.post(
  "/",
  requireRole("ORG_ADMIN", "REGIONAL_MANAGER", "STORE_MANAGER", "SUPER_ADMIN"),
  async (req, res, next) => {
    try {
      const data = stockBatchSchema.parse(req.body);

      // Verify store belongs to user's org
      const store = await prisma.store.findFirst({
        where: { id: data.storeId, organizationId: req.user!.organizationId },
      });
      if (!store) throw new AppError(404, "Store not found");

      // Verify product belongs to org
      const product = await prisma.product.findFirst({
        where: { id: data.productId, organizationId: req.user!.organizationId },
      });
      if (!product) throw new AppError(404, "Product not found");

      const currentPrice = data.currentPrice || Number(product.basePrice);

      const inventory = await prisma.storeInventory.create({
        data: {
          storeId: data.storeId,
          productId: data.productId,
          batchId: data.batchId,
          quantityStocked: data.quantityStocked,
          quantityRemaining: data.quantityStocked,
          expirationDate: new Date(data.expirationDate),
          currentPrice,
          currentDiscount: 0,
        },
      });

      // Create initial price point
      await prisma.pricePoint.create({
        data: {
          inventoryId: inventory.id,
          productId: data.productId,
          price: currentPrice,
          discountPct: 0,
          reason: "INITIAL_PRICE",
          generatedBy: "SYSTEM",
        },
      });

      res.status(201).json({ success: true, data: inventory });
    } catch (err) {
      next(err);
    }
  }
);

inventoryRouter.patch(
  "/:id",
  requireRole("ORG_ADMIN", "REGIONAL_MANAGER", "STORE_MANAGER", "SUPER_ADMIN"),
  async (req, res, next) => {
    try {
      const data = updateInventorySchema.parse(req.body);

      const inventory = await prisma.storeInventory.findFirst({
        where: { id: req.params.id, store: { organizationId: req.user!.organizationId } },
      });
      if (!inventory) throw new AppError(404, "Inventory item not found");

      const updated = await prisma.storeInventory.update({
        where: { id: req.params.id },
        data,
      });

      res.json({ success: true, data: updated });
    } catch (err) {
      next(err);
    }
  }
);

inventoryRouter.get("/expiring", async (req, res, next) => {
  try {
    const hours = Number(req.query.hours) || 24;
    const deadline = new Date(Date.now() + hours * 60 * 60 * 1000);

    const items = await prisma.storeInventory.findMany({
      where: {
        store: { organizationId: req.user!.organizationId },
        expirationDate: { lte: deadline },
        status: { in: ["ACTIVE", "LOW_STOCK", "CRITICAL"] },
      },
      include: {
        product: { select: { name: true, sku: true, category: true, basePrice: true } },
        store: { select: { name: true, code: true } },
      },
      orderBy: { expirationDate: "asc" },
      take: 100,
    });

    res.json({ success: true, data: items });
  } catch (err) {
    next(err);
  }
});

inventoryRouter.post(
  "/:id/price-override",
  requireRole("ORG_ADMIN", "REGIONAL_MANAGER", "STORE_MANAGER", "SUPER_ADMIN"),
  async (req, res, next) => {
    try {
      const { price, reason } = req.body;
      if (!price || price <= 0) throw new AppError(400, "Valid price is required");

      const inventory = await prisma.storeInventory.findFirst({
        where: { id: req.params.id, store: { organizationId: req.user!.organizationId } },
        include: { product: true },
      });
      if (!inventory) throw new AppError(404, "Inventory item not found");

      const basePrice = Number(inventory.product.basePrice);
      const discountPct = Math.round((1 - price / basePrice) * 100 * 100) / 100;

      // Price monotonicity: can't increase price
      if (price > Number(inventory.currentPrice)) {
        throw new AppError(
          400,
          "Price cannot be increased for an existing batch (monotonicity rule)"
        );
      }

      const [updated, pricePoint] = await prisma.$transaction([
        prisma.storeInventory.update({
          where: { id: req.params.id },
          data: { currentPrice: price, currentDiscount: Math.max(0, discountPct) },
        }),
        prisma.pricePoint.create({
          data: {
            inventoryId: req.params.id,
            productId: inventory.productId,
            price,
            discountPct: Math.max(0, discountPct),
            reason: "MANUAL_OVERRIDE",
            generatedBy: `USER:${req.user!.userId}`,
          },
        }),
      ]);

      res.json({ success: true, data: { inventory: updated, pricePoint } });
    } catch (err) {
      next(err);
    }
  }
);
