import { pizzas as seedPizzas } from "../data/pizzaData";
import {
  firestoreMockModule,
  getMockDocument,
  getMockUserByToken,
  mockAuth,
  mockDb,
} from "./firebaseMock";

const initialMockInventory = [
  { id: "base-classic", name: "Classic Hand-tossed Base", category: "base", quantity: 45, unit: "units", lowStockThreshold: 20 },
  { id: "base-thin", name: "Thin & Crispy Base", category: "base", quantity: 38, unit: "units", lowStockThreshold: 20 },
  { id: "sauce-tomato", name: "San Marzano Tomato Sauce", category: "sauce", quantity: 50, unit: "portions", lowStockThreshold: 15 },
  { id: "cheese-mozzarella", name: "Mozzarella Cheese", category: "cheese", quantity: 18, unit: "portions", lowStockThreshold: 15 },
];

const initialMockOrders = [
  {
    id: "PC-2408",
    userId: "profile-uid",
    customerName: "Loaded From Firestore",
    customerEmail: "profile@example.com",
    items: [{ pizzaId: "garden-fire", name: "Garden Fire", price: 499, quantity: 1 }],
    subtotal: 499,
    deliveryFee: 49,
    tax: 25,
    total: 573,
    paymentMethod: "razorpay",
    paymentStatus: "paid",
    status: "in_kitchen",
    createdAt: "2026-12-10T16:20:00.000Z",
    updatedAt: "2026-12-10T16:25:00.000Z",
  },
];

const initialMockCustomers = [
  {
    id: "profile-uid",
    name: "Loaded From Firestore",
    email: "profile@example.com",
    orderCount: 1,
    lifetimeValue: 573,
    status: "active",
  },
];

let productsState = seedPizzas.map((p) => ({ ...p }));
let inventoryState = initialMockInventory.map((i) => ({ ...i }));
let ordersState = initialMockOrders.map((o) => ({ ...o }));
let customersState = initialMockCustomers.map((c) => ({ ...c }));
let paymentIntents = new Map();
let orderSeq = 100;

export function resetApiMock() {
  productsState = seedPizzas.map((p) => ({ ...p }));
  inventoryState = initialMockInventory.map((i) => ({ ...i }));
  ordersState = initialMockOrders.map((o) => ({ ...o }));
  customersState = initialMockCustomers.map((c) => ({ ...c }));
  paymentIntents = new Map();
  orderSeq = 100;
}

export function getMockOrdersState() {
  return ordersState;
}

export function setMockOrderStatus(orderId, status) {
  ordersState = ordersState.map((order) =>
    order.id === orderId
      ? { ...order, status, updatedAt: new Date().toISOString() }
      : order,
  );
}

function makeError(status, message, code) {
  const err = new Error(message);
  err.status = status;
  err.code = code;
  return err;
}

export async function mockApiRequest(path, { method = "GET", body, authRequired = false } = {}) {
  let actor = null;
  if (authRequired) {
    const user = mockAuth.currentUser;
    if (!user) throw makeError(401, "Authentication is required.");
    const token = await user.getIdToken();
    actor = getMockUserByToken(token) || user;
  }

  if (path === "/products" && method === "GET") {
    return { pizzas: productsState };
  }

  if (path === "/profile" && method === "GET") {
    const existing = getMockDocument(`users/${actor.uid}`);
    if (existing) {
      return { profile: existing };
    }
    const created = {
      name: actor.displayName || "Pizza Lover",
      email: actor.email || "",
      phone: "",
      defaultAddress: null,
      rewardsPoints: 0,
      createdAt: firestoreMockModule.serverTimestamp(),
      updatedAt: firestoreMockModule.serverTimestamp(),
    };
    await firestoreMockModule.setDoc(
      firestoreMockModule.doc(mockDb, "users", actor.uid),
      created,
    );
    return { profile: created };
  }

  if (path === "/profile" && method === "PUT") {
    const existing = getMockDocument(`users/${actor.uid}`) || {};
    const defaultAddress =
      body?.defaultAddress !== undefined
        ? body.defaultAddress
        : existing.defaultAddress ?? null;
    const payload = {
      name: body?.name || existing.name || "Pizza Lover",
      email: body?.email || existing.email || actor.email || "",
      phone: body?.phone ?? existing.phone ?? "",
      defaultAddress,
      rewardsPoints: Number(existing.rewardsPoints || 0),
      updatedAt: firestoreMockModule.serverTimestamp(),
      ...(existing.createdAt ? {} : { createdAt: firestoreMockModule.serverTimestamp() }),
    };
    await firestoreMockModule.setDoc(
      firestoreMockModule.doc(mockDb, "users", actor.uid),
      payload,
      { merge: true },
    );
    return { profile: { ...existing, ...payload } };
  }

  if (path === "/orders/my" && method === "GET") {
    return {
      orders: ordersState.filter((order) => order.userId === actor.uid),
    };
  }

  if (path === "/orders" && method === "POST") {
    if (!actor.emailVerified) {
      throw makeError(403, "Please verify your email address before completing an order.", "EMAIL_NOT_VERIFIED");
    }
    const items = (body?.items || []).map((item) => {
      const found = productsState.find((p) => p.id === item.pizzaId);
      return {
        pizzaId: item.pizzaId,
        name: found?.name || "Your Custom Pizza",
        price: found?.price || 449,
        quantity: item.quantity,
      };
    });
    const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const tax = Math.round(subtotal * 0.05);
    const total = subtotal + 49 + tax;
    const now = new Date().toISOString();
    const order = {
      id: `PC-${++orderSeq}`,
      userId: actor.uid,
      customerName: body.deliveryAddress.fullName,
      customerEmail: body.deliveryAddress.email,
      items,
      deliveryAddress: body.deliveryAddress,
      subtotal,
      deliveryFee: 49,
      tax,
      total,
      paymentMethod: "cod",
      paymentStatus: "pending",
      status: "order_received",
      createdAt: now,
      updatedAt: now,
    };
    ordersState = [order, ...ordersState];
    return { order };
  }

  if (path === "/payments/razorpay/order" && method === "POST") {
    if (!actor.emailVerified) {
      throw makeError(403, "Please verify your email address before completing an order.", "EMAIL_NOT_VERIFIED");
    }
    const items = (body?.items || []).map((item) => {
      const found = productsState.find((p) => p.id === item.pizzaId);
      return {
        pizzaId: item.pizzaId,
        name: found?.name || "Your Custom Pizza",
        price: found?.price || 449,
        quantity: item.quantity,
      };
    });
    const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const tax = Math.round(subtotal * 0.05);
    const total = subtotal + 49 + tax;
    const razorpayOrderId = `order_rzp_${++orderSeq}`;
    paymentIntents.set(razorpayOrderId, {
      userId: actor.uid,
      items,
      deliveryAddress: body.deliveryAddress,
      subtotal,
      deliveryFee: 49,
      tax,
      total,
    });
    return {
      keyId: "rzp_test_mock",
      razorpayOrderId,
      amount: total * 100,
      currency: "INR",
      total,
    };
  }

  if (path === "/payments/razorpay/verify" && method === "POST") {
    const intent = paymentIntents.get(body?.razorpay_order_id);
    if (!intent) throw makeError(404, "Payment order intent was not found.");
    const now = new Date().toISOString();
    const order = {
      id: `PC-${++orderSeq}`,
      userId: actor.uid,
      customerName: intent.deliveryAddress.fullName,
      customerEmail: intent.deliveryAddress.email,
      items: intent.items,
      deliveryAddress: intent.deliveryAddress,
      subtotal: intent.subtotal,
      deliveryFee: intent.deliveryFee,
      tax: intent.tax,
      total: intent.total,
      paymentMethod: "razorpay",
      paymentStatus: "paid",
      status: "order_received",
      razorpayOrderId: body.razorpay_order_id,
      razorpayPaymentId: body.razorpay_payment_id,
      createdAt: now,
      updatedAt: now,
    };
    ordersState = [order, ...ordersState];
    return { order };
  }

  if (path.startsWith("/admin")) {
    if (!actor?.admin) {
      throw makeError(403, "Administrator privileges are required.", "ADMIN_REQUIRED");
    }

    if (path === "/admin/session" && method === "GET") {
      return { admin: true, uid: actor.uid, email: actor.email };
    }
    if (path === "/admin/orders" && method === "GET") {
      return { orders: ordersState };
    }
    if (path.startsWith("/admin/orders/") && path.endsWith("/status") && method === "PATCH") {
      const orderId = path.split("/")[3];
      setMockOrderStatus(orderId, body.status);
      const updated = ordersState.find((o) => o.id === orderId);
      return { order: updated };
    }
    if (path === "/admin/inventory" && method === "GET") {
      return { inventory: inventoryState };
    }
    if (path.startsWith("/admin/inventory/") && path !== "/admin/inventory/check-low-stock" && method === "PATCH") {
      const invId = path.split("/")[3];
      inventoryState = inventoryState.map((item) => {
        if (item.id !== invId) return item;
        const nextQuantity =
          body.quantity !== undefined
            ? Number(body.quantity)
            : Math.max(0, Number(item.quantity) + Number(body.delta || 0));
        const nextThreshold =
          body.lowStockThreshold !== undefined
            ? Number(body.lowStockThreshold)
            : item.lowStockThreshold;
        return {
          ...item,
          quantity: nextQuantity,
          lowStockThreshold: nextThreshold,
        };
      });
      return { item: inventoryState.find((i) => i.id === invId) };
    }
    if (path === "/admin/inventory/check-low-stock" && method === "POST") {
      const lowStockItems = inventoryState.filter(
        (item) => Number(item.quantity) < Number(item.lowStockThreshold),
      );
      return {
        checkedCount: inventoryState.length,
        lowStockItems,
        alertedItems: lowStockItems,
        emailSent: lowStockItems.length > 0,
      };
    }
    if (path === "/admin/products" && method === "POST") {
      const product = { ...body, id: body.id || `pizza-${++orderSeq}` };
      productsState = [...productsState, product];
      return { product };
    }
    if (path.startsWith("/admin/products/") && method === "PUT") {
      const id = path.split("/")[3];
      const product = { ...body, id };
      productsState = productsState.map((p) => (p.id === id ? product : p));
      return { product };
    }
    if (path.startsWith("/admin/products/") && method === "DELETE") {
      const id = path.split("/")[3];
      productsState = productsState.filter((p) => p.id !== id);
      return { deleted: true, id };
    }
    if (path === "/admin/customers" && method === "GET") {
      return { customers: customersState };
    }
    if (path.startsWith("/admin/customers/") && method === "PATCH") {
      const id = path.split("/")[3];
      customersState = customersState.map((c) =>
        c.id === id ? { ...c, status: body.status } : c,
      );
      return { customer: customersState.find((c) => c.id === id) };
    }
  }

  throw makeError(404, `Unhandled mock API route: ${method} ${path}`);
}
