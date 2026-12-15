import { Router } from "express";
import { adminDb } from "../config/firebaseAdmin.js";
import { initialInventory, pizzas as seedPizzas } from "../data/catalogSeed.js";
import { requireAdmin, requireAuth } from "../middleware/auth.js";
import { ORDER_STATUSES, serializeOrder } from "../services/orderService.js";
import {
  checkAndNotifyLowStock,
  loadInventoryItems,
  sendTestAlertEmail,
  verifyResendConnection,
} from "../services/stockAlertService.js";

const router = Router();
const seedInventoryMap = new Map(initialInventory.map((item) => [item.id, item]));

router.use(requireAuth, requireAdmin);

router.get("/session", (req, res) => {
  res.json({
    admin: true,
    uid: req.user.uid,
    email: req.user.email,
  });
});

router.get("/orders", async (_req, res, next) => {
  try {
    const snapshot = await adminDb.collection("orders").get();
    const orders = snapshot.docs
      .map((docSnap) => serializeOrder(docSnap.id, docSnap.data()))
      .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
    res.json({ orders });
  } catch (error) {
    next(error);
  }
});

router.patch("/orders/:id/status", async (req, res, next) => {
  try {
    const status = req.body?.status;
    if (!ORDER_STATUSES.includes(status)) {
      return res.status(400).json({
        error: `Status must be one of: ${ORDER_STATUSES.join(", ")}.`,
      });
    }

    const orderRef = adminDb.collection("orders").doc(req.params.id);
    const snapshot = await orderRef.get();
    if (!snapshot.exists) {
      return res.status(404).json({ error: "Order not found." });
    }

    const updatedAt = new Date().toISOString();
    await orderRef.update({ status, updatedAt });

    return res.json({
      order: serializeOrder(snapshot.id, {
        ...snapshot.data(),
        status,
        updatedAt,
      }),
    });
  } catch (error) {
    return next(error);
  }
});

router.get("/inventory", async (_req, res, next) => {
  try {
    const items = await loadInventoryItems();
    res.json({ inventory: items });
  } catch (error) {
    next(error);
  }
});

router.patch("/inventory/:id", async (req, res, next) => {
  try {
    const inventoryId = req.params.id;
    const invRef = adminDb.collection("inventory").doc(inventoryId);
    const snapshot = await invRef.get();
    const seedItem = seedInventoryMap.get(inventoryId);

    if (!snapshot.exists && !seedItem) {
      return res.status(404).json({ error: "Inventory item not found." });
    }

    const current = snapshot.exists
      ? { id: snapshot.id, ...snapshot.data() }
      : { ...seedItem };

    let nextQuantity = Number(current.quantity);
    if (req.body?.quantity !== undefined) {
      const parsed = Number(req.body.quantity);
      if (!Number.isFinite(parsed) || parsed < 0) {
        return res.status(400).json({ error: "Quantity must be a non-negative number." });
      }
      nextQuantity = parsed;
    } else if (req.body?.delta !== undefined) {
      const delta = Number(req.body.delta);
      if (!Number.isFinite(delta)) {
        return res.status(400).json({ error: "Delta must be a valid number." });
      }
      nextQuantity = Math.max(0, nextQuantity + delta);
    }

    let nextThreshold = Number(current.lowStockThreshold ?? 20);
    if (req.body?.lowStockThreshold !== undefined) {
      const parsedThreshold = Number(req.body.lowStockThreshold);
      if (!Number.isFinite(parsedThreshold) || parsedThreshold < 0) {
        return res.status(400).json({ error: "Low-stock threshold must be a non-negative number." });
      }
      nextThreshold = parsedThreshold;
    }

    const updatedAt = new Date().toISOString();
    const updatedItem = {
      name: current.name,
      category: current.category || "ingredient",
      unit: current.unit || "units",
      quantity: nextQuantity,
      lowStockThreshold: nextThreshold,
      updatedAt,
      ...(nextQuantity >= nextThreshold ? { lastLowStockAlertAt: null } : {}),
    };

    await invRef.set(updatedItem, { merge: true });

    return res.json({
      item: {
        id: inventoryId,
        ...updatedItem,
      },
    });
  } catch (error) {
    return next(error);
  }
});

router.post("/inventory/check-low-stock", async (req, res, next) => {
  try {
    const result = await checkAndNotifyLowStock({
      force: Boolean(req.body?.force),
    });
    res.json(result);
  } catch (error) {
    next(error);
  }
});

router.post("/inventory/verify-email", async (req, res, next) => {
  try {
    const verification = await verifyResendConnection();
    if (!verification.ok) {
      return res.status(503).json(verification);
    }

    if (req.body?.sendTest) {
      const testResult = await sendTestAlertEmail();
      return res.json({
        ...verification,
        testEmailSent: testResult.ok,
        messageId: testResult.messageId,
        sentAt: testResult.sentAt,
      });
    }

    return res.json(verification);
  } catch (error) {
    return next(error);
  }
});

router.post("/products", async (req, res, next) => {
  try {
    const payload = validateProductPayload(req.body);
    const id =
      typeof req.body?.id === "string" && req.body.id.trim()
        ? req.body.id.trim()
        : `pizza-${Date.now()}`;
    const now = new Date().toISOString();
    const product = { ...payload, createdAt: now, updatedAt: now };

    await adminDb.collection("pizzas").doc(id).set(product);
    return res.status(201).json({ product: { id, ...product } });
  } catch (error) {
    return next(error);
  }
});

router.put("/products/:id", async (req, res, next) => {
  try {
    const payload = validateProductPayload(req.body);
    const docRef = adminDb.collection("pizzas").doc(req.params.id);
    const snapshot = await docRef.get();
    const fallback = seedPizzas.find((item) => item.id === req.params.id);

    if (!snapshot.exists && !fallback) {
      return res.status(404).json({ error: "Product not found." });
    }

    const updatedAt = new Date().toISOString();
    const product = {
      ...(fallback || {}),
      ...(snapshot.exists ? snapshot.data() : {}),
      ...payload,
      updatedAt,
    };
    await docRef.set(product, { merge: true });
    return res.json({ product: { id: req.params.id, ...product } });
  } catch (error) {
    return next(error);
  }
});

router.delete("/products/:id", async (req, res, next) => {
  try {
    await adminDb.collection("pizzas").doc(req.params.id).delete();
    return res.json({ deleted: true, id: req.params.id });
  } catch (error) {
    return next(error);
  }
});

router.get("/customers", async (_req, res, next) => {
  try {
    const snapshot = await adminDb.collection("customers").get();
    const customers = snapshot.docs.map((docSnap) => ({
      id: docSnap.id,
      ...docSnap.data(),
    }));
    res.json({ customers });
  } catch (error) {
    next(error);
  }
});

router.patch("/customers/:id", async (req, res, next) => {
  try {
    const status = req.body?.status;
    if (status !== "active" && status !== "disabled") {
      return res.status(400).json({ error: "Customer status must be active or disabled." });
    }

    const customerRef = adminDb.collection("customers").doc(req.params.id);
    const snapshot = await customerRef.get();
    if (!snapshot.exists) {
      return res.status(404).json({ error: "Customer not found." });
    }

    await customerRef.update({ status });
    return res.json({
      customer: {
        id: snapshot.id,
        ...snapshot.data(),
        status,
      },
    });
  } catch (error) {
    return next(error);
  }
});

function validateProductPayload(body) {
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  const description = typeof body?.description === "string" ? body.description.trim() : "";
  const price = Number(body?.price);
  const rating = Number(body?.rating ?? 4.5);
  const category = typeof body?.category === "string" ? body.category.trim() : "signature";
  const image = typeof body?.image === "string" ? body.image.trim() : "";
  const tags = Array.isArray(body?.tags)
    ? body.tags.map((tag) => String(tag).trim()).filter(Boolean)
    : [];

  if (!name || !description || !Number.isFinite(price) || price <= 0 || !image) {
    const error = new Error("Product requires valid name, description, positive price, and image URL.");
    error.status = 400;
    throw error;
  }

  return {
    name,
    description,
    price,
    rating: Number.isFinite(rating) ? Math.min(5, Math.max(1, rating)) : 4.5,
    category,
    tags,
    image,
    isAvailable: body?.isAvailable !== false,
    ...(body?.ingredients && typeof body.ingredients === "object"
      ? { ingredients: body.ingredients }
      : {}),
  };
}

export default router;
