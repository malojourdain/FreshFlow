import { Router } from "express";
import { prisma } from "../utils/prisma";
import { authenticate, requireRole } from "../middleware/auth";
import { AppError } from "../middleware/errorHandler";

export const organizationRouter = Router();
organizationRouter.use(authenticate);

organizationRouter.get("/:id", async (req, res, next) => {
  try {
    if (req.params.id !== req.user!.organizationId && req.user!.role !== "SUPER_ADMIN") {
      throw new AppError(403, "Access denied");
    }

    const org = await prisma.organization.findUnique({
      where: { id: req.params.id },
      include: {
        _count: { select: { stores: true, products: true, users: true } },
      },
    });

    if (!org) throw new AppError(404, "Organization not found");

    res.json({ success: true, data: org });
  } catch (err) {
    next(err);
  }
});

organizationRouter.patch(
  "/:id",
  requireRole("ORG_ADMIN", "SUPER_ADMIN"),
  async (req, res, next) => {
    try {
      if (req.params.id !== req.user!.organizationId && req.user!.role !== "SUPER_ADMIN") {
        throw new AppError(403, "Access denied");
      }

      const org = await prisma.organization.update({
        where: { id: req.params.id },
        data: {
          name: req.body.name,
          settings: req.body.settings,
          plan: req.body.plan,
        },
      });

      res.json({ success: true, data: org });
    } catch (err) {
      next(err);
    }
  }
);

organizationRouter.get("/:id/stats", async (req, res, next) => {
  try {
    if (req.params.id !== req.user!.organizationId && req.user!.role !== "SUPER_ADMIN") {
      throw new AppError(403, "Access denied");
    }

    const orgId = req.params.id;

    const [storeCount, productCount, activeInventory, recentWaste, recentSales] =
      await Promise.all([
        prisma.store.count({ where: { organizationId: orgId } }),
        prisma.product.count({ where: { organizationId: orgId, isActive: true } }),
        prisma.storeInventory.count({
          where: {
            store: { organizationId: orgId },
            status: { in: ["ACTIVE", "LOW_STOCK", "CRITICAL"] },
          },
        }),
        prisma.wasteLog.aggregate({
          where: {
            store: { organizationId: orgId },
            loggedAt: { gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) },
          },
          _sum: { costValue: true, retailValue: true },
          _count: true,
        }),
        prisma.saleTransaction.aggregate({
          where: {
            store: { organizationId: orgId },
            transactionTime: { gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) },
          },
          _sum: { unitPrice: true, discountAmount: true },
          _count: true,
        }),
      ]);

    res.json({
      success: true,
      data: {
        storeCount,
        productCount,
        activeInventory,
        waste30d: {
          count: recentWaste._count,
          costValue: recentWaste._sum.costValue || 0,
          retailValue: recentWaste._sum.retailValue || 0,
        },
        sales30d: {
          count: recentSales._count,
          revenue: recentSales._sum.unitPrice || 0,
          discountGiven: recentSales._sum.discountAmount || 0,
        },
      },
    });
  } catch (err) {
    next(err);
  }
});
