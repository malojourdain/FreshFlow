import express from "express";
import cors from "cors";
import { authRouter } from "./routes/auth";
import { organizationRouter } from "./routes/organizations";
import { storeRouter } from "./routes/stores";
import { productRouter } from "./routes/products";
import { inventoryRouter } from "./routes/inventory";
import { pricingRouter } from "./routes/pricing";
import { analyticsRouter } from "./routes/analytics";
import { webhookRouter } from "./routes/webhooks";
import { errorHandler } from "./middleware/errorHandler";
import { requestLogger } from "./middleware/requestLogger";

const app = express();
const PORT = process.env.PORT || 4000;

// Middleware
app.use(cors({ origin: process.env.NEXTAUTH_URL || "http://localhost:3000", credentials: true }));
app.use(express.json({ limit: "10mb" }));
app.use(requestLogger);

// Health check
app.get("/health", (_req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

// API routes
app.use("/api/v1/auth", authRouter);
app.use("/api/v1/organizations", organizationRouter);
app.use("/api/v1/stores", storeRouter);
app.use("/api/v1/products", productRouter);
app.use("/api/v1/inventory", inventoryRouter);
app.use("/api/v1/pricing", pricingRouter);
app.use("/api/v1/analytics", analyticsRouter);
app.use("/api/v1/webhooks", webhookRouter);

// Error handling
app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`🚀 FreshFlow API running on http://localhost:${PORT}`);
  console.log(`📊 Health check: http://localhost:${PORT}/health`);
});

export default app;
