import crypto from "node:crypto";
import { adminDb, FieldValue } from "../config/firebaseAdmin.js";
import { initialInventory, pizzas as seedPizzas } from "../data/catalogSeed.js";
import { createHttpError } from "../utils/httpError.js";
import { resolveOrderPricing } from "./pricingService.js";

const seedInventoryMap = new Map(initialInventory.map((item) => [item.id, item]));

export const ORDER_STATUSES = [
  "order_received",
  "in_kitchen",
  "sent_to_delivery",
  "delivered",
];

export function serializeTimestamp(value) {
  if (!value) return null;
  if (typeof value === "string") return value;
  if (value instanceof Date) return value.toISOString();
  if (typeof value.toDate === "function") return value.toDate().toISOString();
  return null;
}

export function serializeOrder(id, data) {
  return {
    id,
    ...data,
    createdAt: serializeTimestamp(data.createdAt),
    updatedAt: serializeTimestamp(data.updatedAt),
    paidAt: serializeTimestamp(data.paidAt),
  };
}

export function validateDeliveryAddress(address) {
  const requiredFields = ["fullName", "email", "phone", "address", "city", "postalCode"];
  const normalized = {};

  for (const field of requiredFields) {
    const value = typeof address?.[field] === "string" ? address[field].trim() : "";
    if (!value) {
      throw createHttpError(400, `Delivery field "${field}" is required.`, "INVALID_ADDRESS");
    }
    normalized[field] = value;
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized.email)) {
    throw createHttpError(400, "A valid delivery email is required.", "INVALID_ADDRESS");
  }

  normalized.instructions =
    typeof address?.instructions === "string" ? address.instructions.trim() : "";
  return normalized;
}

export async function loadCatalogPizzas() {
  const snapshot = await adminDb.collection("pizzas").get();
  if (snapshot.empty) {
    return seedPizzas;
  }
  return snapshot.docs.map((docSnap) => ({ id: docSnap.id, ...docSnap.data() }));
}

export async function checkInventoryAvailability(inventoryRequirements) {
  const entries = Object.entries(inventoryRequirements);
  for (const [inventoryId, requiredQty] of entries) {
    const snap = await adminDb.collection("inventory").doc(inventoryId).get();
    const fallback = seedInventoryMap.get(inventoryId);
    const itemData = snap.exists ? snap.data() : fallback;
    if (!itemData) {
      throw createHttpError(400, `Inventory item "${inventoryId}" is not configured.`, "UNKNOWN_INVENTORY");
    }
    if (Number(itemData.quantity) < requiredQty) {
      throw createHttpError(
        409,
        `Insufficient stock for ${itemData.name}. Available: ${itemData.quantity} ${itemData.unit}.`,
        "INSUFFICIENT_STOCK",
      );
    }
  }
}

export async function createConfirmedOrder({
  user,
  items,
  deliveryAddress,
  hasCustomOffer = false,
  paymentMethod = "cod",
  paymentStatus = "pending",
  razorpayOrderId = null,
  razorpayPaymentId = null,
}) {
  const normalizedAddress = validateDeliveryAddress(deliveryAddress);
  const catalogPizzas = await loadCatalogPizzas();
  const pricing = resolveOrderPricing({ items, hasCustomOffer, catalogPizzas });

  const orderId = `PC-${Date.now().toString().slice(-6)}${crypto.randomBytes(1).toString("hex").toUpperCase()}`;

  const result = await adminDb.runTransaction(async (transaction) => {
    let intentRef = null;
    if (razorpayOrderId) {
      intentRef = adminDb.collection("paymentIntents").doc(razorpayOrderId);
      const intentSnap = await transaction.get(intentRef);
      if (intentSnap.exists && intentSnap.data()?.status === "confirmed") {
        const existingOrderId = intentSnap.data().orderId;
        const existingOrderSnap = await transaction.get(
          adminDb.collection("orders").doc(existingOrderId),
        );
        if (existingOrderSnap.exists) {
          return {
            alreadyConfirmed: true,
            order: serializeOrder(existingOrderSnap.id, existingOrderSnap.data()),
          };
        }
      }
    }

    const inventoryEntries = Object.entries(pricing.inventoryRequirements);
    const inventorySnapshots = await Promise.all(
      inventoryEntries.map(([inventoryId]) =>
        transaction.get(adminDb.collection("inventory").doc(inventoryId)),
      ),
    );

    const inventoryUpdates = [];
    for (let index = 0; index < inventoryEntries.length; index += 1) {
      const [inventoryId, requiredQty] = inventoryEntries[index];
      const snap = inventorySnapshots[index];
      const fallback = seedInventoryMap.get(inventoryId);
      const itemData = snap.exists ? snap.data() : fallback;

      if (!itemData) {
        throw createHttpError(400, `Inventory item "${inventoryId}" is missing.`, "UNKNOWN_INVENTORY");
      }

      const currentQty = Number(itemData.quantity);
      if (currentQty < requiredQty) {
        throw createHttpError(
          409,
          `Insufficient stock for ${itemData.name}. Available: ${currentQty} ${itemData.unit}.`,
          "INSUFFICIENT_STOCK",
        );
      }

      inventoryUpdates.push({
        ref: adminDb.collection("inventory").doc(inventoryId),
        exists: snap.exists,
        seed: fallback,
        nextQty: currentQty - requiredQty,
      });
    }

    const nowIso = new Date().toISOString();
    const orderRef = adminDb.collection("orders").doc(orderId);
    const userRef = adminDb.collection("users").doc(user.uid);
    const customerRef = adminDb.collection("customers").doc(user.uid);
    const earnedPoints = Math.max(10, Math.floor(pricing.total / 100) * 10);

    const orderPayload = {
      userId: user.uid,
      customerName: normalizedAddress.fullName,
      customerEmail: normalizedAddress.email,
      items: pricing.normalizedItems,
      deliveryAddress: normalizedAddress,
      subtotal: pricing.subtotal,
      deliveryFee: pricing.deliveryFee,
      tax: pricing.tax,
      total: pricing.total,
      paymentMethod,
      paymentStatus,
      status: "order_received",
      ...(razorpayOrderId ? { razorpayOrderId } : {}),
      ...(razorpayPaymentId ? { razorpayPaymentId } : {}),
      ...(paymentStatus === "paid" ? { paidAt: nowIso } : {}),
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    for (const update of inventoryUpdates) {
      if (update.exists) {
        transaction.update(update.ref, {
          quantity: update.nextQty,
          updatedAt: nowIso,
        });
      } else if (update.seed) {
        transaction.set(update.ref, {
          name: update.seed.name,
          category: update.seed.category,
          unit: update.seed.unit,
          lowStockThreshold: update.seed.lowStockThreshold,
          quantity: update.nextQty,
          updatedAt: nowIso,
        });
      }
    }

    transaction.set(orderRef, orderPayload);
    transaction.set(
      userRef,
      {
        rewardsPoints: FieldValue.increment(earnedPoints),
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true },
    );
    transaction.set(
      customerRef,
      {
        userId: user.uid,
        name: normalizedAddress.fullName,
        email: normalizedAddress.email,
        phone: normalizedAddress.phone,
        orderCount: FieldValue.increment(1),
        lifetimeValue: FieldValue.increment(pricing.total),
        lastOrderAt: nowIso,
        status: "active",
      },
      { merge: true },
    );

    if (intentRef) {
      transaction.set(
        intentRef,
        {
          status: "confirmed",
          orderId,
          razorpayPaymentId,
          confirmedAt: nowIso,
        },
        { merge: true },
      );
    }

    return {
      alreadyConfirmed: false,
      order: serializeOrder(orderId, orderPayload),
    };
  });

  return result;
}
