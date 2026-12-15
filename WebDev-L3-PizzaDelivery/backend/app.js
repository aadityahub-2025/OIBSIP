import cors from "cors";
import express from "express";
import helmet from "helmet";
import adminRouter from "./routes/admin.js";
import ordersRouter from "./routes/orders.js";
import paymentsRouter from "./routes/payments.js";
import productsRouter from "./routes/products.js";
import profileRouter from "./routes/profile.js";

export function createApp() {
  const app = express();

  const configuredOrigins = (process.env.FRONTEND_URL || "http://localhost:5173")
    .split(",")
    .map((origin) => origin.trim().replace(/\/+$/, ""))
    .filter(Boolean);

  const allowedOrigins = new Set(configuredOrigins);
  if (process.env.NODE_ENV !== "production") {
    for (const origin of configuredOrigins) {
      try {
        const parsed = new URL(origin);
        if (parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1") {
          allowedOrigins.add(`${parsed.protocol}//localhost${parsed.port ? `:${parsed.port}` : ""}`);
          allowedOrigins.add(`${parsed.protocol}//127.0.0.1${parsed.port ? `:${parsed.port}` : ""}`);
          allowedOrigins.add(`${parsed.protocol}//[::1]${parsed.port ? `:${parsed.port}` : ""}`);
        }
      } catch {
        // Ignore malformed configured origin URLs
      }
    }
  }

  app.use(helmet());
  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin || allowedOrigins.has(origin)) {
          return callback(null, true);
        }
        const corsError = new Error("Origin not allowed by CORS");
        corsError.status = 403;
        return callback(corsError);
      },
      credentials: true,
    }),
  );
  app.use(express.json({ limit: "100kb" }));

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true, service: "pizzachamber-backend" });
  });

  app.use("/api/products", productsRouter);
  app.use("/api/profile", profileRouter);
  app.use("/api/orders", ordersRouter);
  app.use("/api/payments", paymentsRouter);
  app.use("/api/admin", adminRouter);

  app.use((_req, res) => {
    res.status(404).json({ error: "API route not found." });
  });

  app.use((error, req, res, _next) => {
    const status = Number(error?.status) || 500;
    if (status >= 500) {
      console.error(
        `[api-error] ${req.method} ${req.originalUrl} status=${status} code=${error?.code || "INTERNAL_ERROR"} message=${error?.message || "Unknown error"}`,
      );
    }
    const message =
      status >= 500 && process.env.NODE_ENV === "production" && !error?.expose
        ? "An unexpected server error occurred."
        : error?.message || "Request failed.";

    res.status(status).json({
      error: message,
      ...(error?.code ? { code: error.code } : {}),
    });
  });

  return app;
}

export default createApp;
