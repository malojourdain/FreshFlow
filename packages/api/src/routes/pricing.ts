import { Router } from "express";
import { prisma } from "../utils/prisma";
import { authenticate, requireRole } from "../middleware/auth";
import { AppError } from "../middleware/errorHandler";
import {
  createPricingRuleSetSchema,
  createPricingCurveSchema,
  simulatePricingSchema,
} from "@freshflow/shared";
import { DEFAULT_ELASTICITY } from "@freshflow/shared";

export const pricingRouter = Router();
pricingRouter.use(authenticate);

// ─── Rule Sets ───

pricingRouter.get("/rules", async (req, res, next) => {
  try {
    const rules = await prisma.pricingRuleSet.findMany({
      where: { organizationId: req.user!.organizationId },
      orderBy: { priority: "desc" },
    });
    res.json({ success: true, data: rules });
  } catch (err) {
    next(err);
  }
});

pricingRouter.post(
  "/rules",
  requireRole("ORG_ADMIN", "SUPER_ADMIN"),
  async (req, res, next) => {
    try {
      const data = createPricingRuleSetSchema.parse(req.body);
      const ruleSet = await prisma.pricingRuleSet.create({
        data: {
          ...data,
          organizationId: req.user!.organizationId,
        },
      });
      res.status(201).json({ success: true, data: ruleSet });
    } catch (err) {
      next(err);
    }
  }
);

pricingRouter.patch(
  "/rules/:id",
  requireRole("ORG_ADMIN", "SUPER_ADMIN"),
  async (req, res, next) => {
    try {
      const result = await prisma.pricingRuleSet.updateMany({
        where: { id: req.params.id, organizationId: req.user!.organizationId },
        data: {
          name: req.body.name,
          description: req.body.description,
          rules: req.body.rules,
          priority: req.body.priority,
          isActive: req.body.isActive,
        },
      });
      if (result.count === 0) throw new AppError(404, "Rule set not found");

      const updated = await prisma.pricingRuleSet.findUnique({
        where: { id: req.params.id },
      });
      res.json({ success: true, data: updated });
    } catch (err) {
      next(err);
    }
  }
);

// ─── Curves ───

pricingRouter.get("/curves", async (req, res, next) => {
  try {
    const productId = req.query.productId as string | undefined;
    const where: any = {
      product: { organizationId: req.user!.organizationId },
    };
    if (productId) where.productId = productId;

    const curves = await prisma.pricingCurve.findMany({
      where,
      include: { product: { select: { name: true, sku: true } } },
      orderBy: { createdAt: "desc" },
    });
    res.json({ success: true, data: curves });
  } catch (err) {
    next(err);
  }
});

pricingRouter.post(
  "/curves",
  requireRole("ORG_ADMIN", "REGIONAL_MANAGER", "SUPER_ADMIN"),
  async (req, res, next) => {
    try {
      const data = createPricingCurveSchema.parse(req.body);

      // Deactivate existing active curves for this product/store combo
      await prisma.pricingCurve.updateMany({
        where: {
          productId: data.productId,
          storeId: data.storeId || null,
          isActive: true,
        },
        data: { isActive: false, validUntil: new Date() },
      });

      const curve = await prisma.pricingCurve.create({ data });
      res.status(201).json({ success: true, data: curve });
    } catch (err) {
      next(err);
    }
  }
);

// ─── Simulation ───

pricingRouter.post("/simulate", async (req, res, next) => {
  try {
    const data = simulatePricingSchema.parse(req.body);

    // Simple simulation without calling the Python engine
    const margin = (data.basePrice - data.costPrice) / data.basePrice;
    const elasticity =
      DEFAULT_ELASTICITY["OTHER"] || -2.0;

    const priceCurve: Array<{ day: number; price: number; discount: number }> = [];
    let totalRevenue = 0;
    const dailySales = data.quantity / data.shelfLifeDays;

    for (let day = 0; day <= data.shelfLifeDays; day++) {
      const lifeFraction = 1 - day / data.shelfLifeDays;
      // Exponential decay curve
      const decayFactor = Math.pow(lifeFraction, 1.5);
      const price = Math.max(
        data.costPrice,
        data.costPrice + (data.basePrice - data.costPrice) * decayFactor
      );
      const discount = ((data.basePrice - price) / data.basePrice) * 100;
      priceCurve.push({
        day,
        price: Math.round(price * 100) / 100,
        discount: Math.round(discount * 10) / 10,
      });
      totalRevenue += price * dailySales;
    }

    const maxRevenue = data.basePrice * data.quantity;
    const expectedWastePct = Math.max(0, 5 - margin * 10);

    res.json({
      success: true,
      data: {
        priceCurve,
        expectedRevenue: Math.round(totalRevenue * 100) / 100,
        expectedWastePct: Math.round(expectedWastePct * 10) / 10,
        expectedMarginPct: Math.round(((totalRevenue - data.costPrice * data.quantity) / totalRevenue) * 100 * 10) / 10,
      },
    });
  } catch (err) {
    next(err);
  }
});

// ─── Manual Recalculation Trigger ───

pricingRouter.post(
  "/recalculate",
  requireRole("ORG_ADMIN", "REGIONAL_MANAGER", "STORE_MANAGER", "SUPER_ADMIN"),
  async (req, res, next) => {
    try {
      const { storeId, batchId } = req.body;

      // In production, this would queue a BullMQ job to call the Python pricing engine
      // For now, return a placeholder response
      res.json({
        success: true,
        data: {
          message: "Recalculation queued",
          storeId,
          batchId,
          estimatedCompletionSeconds: 30,
        },
      });
    } catch (err) {
      next(err);
    }
  }
);
