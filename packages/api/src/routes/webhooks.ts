import { Router } from "express";
import { prisma } from "../utils/prisma";
import { posSaleEventSchema } from "@freshflow/shared";
import { AppError } from "../middleware/errorHandler";

export const webhookRouter = Router();

// POS sale event webhook — does not require JWT auth, uses webhook secret instead
webhookRouter.post("/pos/sale", async (req, res, next) => {
  try {
    const webhookSecret = req.headers["x-webhook-secret"];
    if (webhookSecret !== process.env.WEBHOOK_SECRET) {
      throw new AppError(401, "Invalid webhook secret");
    }

    const event = posSaleEventSchema.parse(req.body);

    // Find store by code
    const store = await prisma.store.findFirst({
      where: { code: event.store_code },
    });
    if (!store) throw new AppError(404, `Store not found: ${event.store_code}`);

    // Idempotency: check if transaction already processed
    const existing = await prisma.saleTransaction.findFirst({
      where: { posTransactionId: event.transaction_id },
    });
    if (existing) {
      return res.json({
        success: true,
        data: { message: "Transaction already processed", duplicate: true },
      });
    }

    // Process each item
    const results = [];
    for (const item of event.items) {
      const product = await prisma.product.findFirst({
        where: { sku: item.sku, organizationId: store.organizationId },
      });
      if (!product) continue;

      // Record sale
      const sale = await prisma.saleTransaction.create({
        data: {
          storeId: store.id,
          productId: product.id,
          quantity: item.quantity,
          unitPrice: item.unit_price,
          basePrice: Number(product.basePrice),
          discountAmount: Math.max(0, Number(product.basePrice) - item.unit_price),
          transactionTime: new Date(event.timestamp),
          posTransactionId: event.transaction_id,
        },
      });

      // Update inventory quantities (decrement from oldest batch first)
      const batches = await prisma.storeInventory.findMany({
        where: {
          storeId: store.id,
          productId: product.id,
          status: { in: ["ACTIVE", "LOW_STOCK", "CRITICAL"] },
          quantityRemaining: { gt: 0 },
        },
        orderBy: { expirationDate: "asc" },
      });

      let remainingToDeduct = item.quantity;
      for (const batch of batches) {
        if (remainingToDeduct <= 0) break;
        const deduction = Math.min(remainingToDeduct, batch.quantityRemaining);
        const newRemaining = batch.quantityRemaining - deduction;

        await prisma.storeInventory.update({
          where: { id: batch.id },
          data: {
            quantityRemaining: newRemaining,
            status: newRemaining === 0 ? "SOLD_OUT" : newRemaining <= 3 ? "LOW_STOCK" : batch.status,
          },
        });

        remainingToDeduct -= deduction;
      }

      results.push({ sku: item.sku, recorded: true });
    }

    res.json({ success: true, data: { processed: results.length, items: results } });
  } catch (err) {
    next(err);
  }
});

// Stock-in webhook
webhookRouter.post("/pos/stock", async (req, res, next) => {
  try {
    const webhookSecret = req.headers["x-webhook-secret"];
    if (webhookSecret !== process.env.WEBHOOK_SECRET) {
      throw new AppError(401, "Invalid webhook secret");
    }

    const { store_code, items } = req.body;

    const store = await prisma.store.findFirst({
      where: { code: store_code },
    });
    if (!store) throw new AppError(404, `Store not found: ${store_code}`);

    const results = [];
    for (const item of items || []) {
      const product = await prisma.product.findFirst({
        where: { sku: item.sku, organizationId: store.organizationId },
      });
      if (!product) continue;

      const inventory = await prisma.storeInventory.create({
        data: {
          storeId: store.id,
          productId: product.id,
          batchId: item.batch_id || `BATCH-${Date.now()}`,
          quantityStocked: item.quantity,
          quantityRemaining: item.quantity,
          expirationDate: new Date(item.expiration_date),
          currentPrice: Number(product.basePrice),
          currentDiscount: 0,
        },
      });

      results.push({ sku: item.sku, inventoryId: inventory.id });
    }

    res.json({ success: true, data: { stocked: results.length, items: results } });
  } catch (err) {
    next(err);
  }
});

// Waste webhook
webhookRouter.post("/pos/waste", async (req, res, next) => {
  try {
    const webhookSecret = req.headers["x-webhook-secret"];
    if (webhookSecret !== process.env.WEBHOOK_SECRET) {
      throw new AppError(401, "Invalid webhook secret");
    }

    const { store_code, items } = req.body;

    const store = await prisma.store.findFirst({
      where: { code: store_code },
    });
    if (!store) throw new AppError(404, `Store not found: ${store_code}`);

    const results = [];
    for (const item of items || []) {
      const product = await prisma.product.findFirst({
        where: { sku: item.sku, organizationId: store.organizationId },
      });

      const wasteLog = await prisma.wasteLog.create({
        data: {
          storeId: store.id,
          productId: product?.id || "",
          productSku: item.sku,
          productName: product?.name || item.name || "Unknown",
          quantity: item.quantity,
          costValue: product ? Number(product.costPrice) * item.quantity : 0,
          retailValue: product ? Number(product.basePrice) * item.quantity : 0,
          reason: item.reason || "EXPIRED",
        },
      });

      results.push({ sku: item.sku, wasteLogId: wasteLog.id });
    }

    res.json({ success: true, data: { logged: results.length, items: results } });
  } catch (err) {
    next(err);
  }
});
