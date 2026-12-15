import crypto from "node:crypto";
import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { initialInventory, pizzas as seedPizzas } from "../data/catalogSeed.js";

const mockStore = new Map();
const mockTokens = new Map();
let sentEmails = [];
let lastResendApiKey = null;
let resendDomainsResponse = {
  data: { data: [{ name: "mock.local", status: "verified" }] },
  error: null,
};
let resendSendError = null;
let razorpayOrderCounter = 0;
let razorpayOrderError = null;

function clone(value) {
  return value === undefined ? undefined : JSON.parse(JSON.stringify(value));
}

function makeDocRef(collectionName, id) {
  const path = `${collectionName}/${id}`;
  return {
    id,
    path,
    get: async () => {
      const data = mockStore.get(path);
      return {
        id,
        exists: data !== undefined,
        data: () => clone(data),
      };
    },
    set: async (data, options) => {
      const existing = options?.merge ? clone(mockStore.get(path)) || {} : {};
      const merged = applyIncrements(existing, data);
      mockStore.set(path, merged);
    },
    update: async (data) => {
      const existing = clone(mockStore.get(path));
      if (!existing) throw new Error(`Document missing: ${path}`);
      mockStore.set(path, applyIncrements(existing, data));
    },
    delete: async () => {
      mockStore.delete(path);
    },
  };
}

function applyIncrements(existing, data) {
  const result = { ...existing };
  for (const [key, value] of Object.entries(data)) {
    if (value && typeof value === "object" && value.__increment !== undefined) {
      result[key] = Number(result[key] || 0) + value.__increment;
    } else if (value && typeof value === "object" && value.__serverTimestamp) {
      result[key] = "2026-12-14T14:00:00.000Z";
    } else {
      result[key] = clone(value);
    }
  }
  return result;
}

const mockAdminDb = {
  collection: (name) => ({
    doc: (id) => makeDocRef(name, id),
    get: async () => {
      const prefix = `${name}/`;
      const docs = [];
      for (const [path, data] of mockStore.entries()) {
        if (path.startsWith(prefix)) {
          const id = path.slice(prefix.length);
          docs.push({ id, data: () => clone(data) });
        }
      }
      return { empty: docs.length === 0, docs };
    },
    where: (field, _op, value) => ({
      get: async () => {
        const prefix = `${name}/`;
        const docs = [];
        for (const [path, data] of mockStore.entries()) {
          if (path.startsWith(prefix) && data[field] === value) {
            const id = path.slice(prefix.length);
            docs.push({ id, data: () => clone(data) });
          }
        }
        return { empty: docs.length === 0, docs };
      },
    }),
  }),
  runTransaction: async (fn) => {
    const stagedWrites = [];
    const transaction = {
      get: async (ref) => ref.get(),
      set: (ref, data, options) => stagedWrites.push({ type: "set", ref, data, options }),
      update: (ref, data) => stagedWrites.push({ type: "update", ref, data }),
    };
    const result = await fn(transaction);
    for (const op of stagedWrites) {
      if (op.type === "set") await op.ref.set(op.data, op.options);
      if (op.type === "update") await op.ref.update(op.data);
    }
    return result;
  },
};

vi.mock("../config/firebaseAdmin.js", () => ({
  adminAuth: {
    verifyIdToken: async (token) => {
      const user = mockTokens.get(token);
      if (!user) throw new Error("Invalid token");
      return user;
    },
  },
  adminDb: mockAdminDb,
  adminStorage: {},
  FieldValue: {
    increment: (n) => ({ __increment: n }),
    serverTimestamp: () => ({ __serverTimestamp: true }),
  },
  Timestamp: {},
}));

vi.mock("razorpay", () => ({
  default: class MockRazorpay {
    constructor() {
      this.orders = {
        create: async ({ amount, currency, receipt, notes }) => {
          if (razorpayOrderError) throw razorpayOrderError;
          return {
            id: `order_mock_${++razorpayOrderCounter}`,
            amount,
            currency,
            receipt,
            notes,
          };
        },
      };
    }
  },
}));

vi.mock("resend", () => ({
  Resend: class MockResend {
    constructor(apiKey) {
      lastResendApiKey = apiKey;
      this.domains = {
        list: async () => resendDomainsResponse,
      };
      this.emails = {
        send: async (mail) => {
          if (resendSendError) {
            return { data: null, error: resendSendError };
          }
          sentEmails.push(mail);
          return { data: { id: `email_mock_${sentEmails.length}` }, error: null };
        },
      };
    }
  },
}));

const { createApp } = await import("../app.js");
const { checkAndNotifyLowStock, verifyResendConnection } = await import(
  "../services/stockAlertService.js"
);

function seedFirestoreDefaults() {
  for (const pizza of seedPizzas) {
    const { id, ...data } = pizza;
    mockStore.set(`pizzas/${id}`, clone(data));
  }
  for (const item of initialInventory) {
    const { id, ...data } = item;
    mockStore.set(`inventory/${id}`, clone(data));
  }
}

describe("PizzaChamber Backend API", () => {
  const app = createApp();

  beforeEach(() => {
    mockStore.clear();
    mockTokens.clear();
    sentEmails.length = 0;
    lastResendApiKey = null;
    resendDomainsResponse = {
      data: { data: [{ name: "mock.local", status: "verified" }] },
      error: null,
    };
    resendSendError = null;
    razorpayOrderCounter = 0;
    razorpayOrderError = null;

    process.env.RAZORPAY_KEY_ID = "rzp_test_mock_key";
    process.env.RAZORPAY_KEY_SECRET = "mock_razorpay_secret_123";
    process.env.RESEND_API_KEY = "re_test_mock_key";
    process.env.RESEND_FROM_EMAIL = "PizzaChamber Alerts <alerts@mock.local>";
    process.env.ADMIN_ALERT_EMAIL = "admin@mock.local";
    process.env.LOW_STOCK_ALERT_COOLDOWN_MINUTES = "360";

    seedFirestoreDefaults();

    mockTokens.set("verified-user-token", {
      uid: "user-1",
      email: "user@example.com",
      email_verified: true,
      admin: false,
      name: "Verified User",
    });
    mockTokens.set("unverified-user-token", {
      uid: "user-2",
      email: "unverified@example.com",
      email_verified: false,
      admin: false,
      name: "Unverified User",
    });
    mockTokens.set("admin-token", {
      uid: "admin-1",
      email: "admin@example.com",
      email_verified: true,
      admin: true,
      name: "Admin User",
    });
  });

  it("serves health check, CORS loopback and trailing-slash normalized origins, and public catalog", async () => {
    const previousFrontendUrl = process.env.FRONTEND_URL;
    process.env.FRONTEND_URL = "https://pizzachamber.netlify.app/";
    const prodApp = createApp();
    const trailingSlashCheck = await request(prodApp)
      .get("/api/health")
      .set("Origin", "https://pizzachamber.netlify.app");
    expect(trailingSlashCheck.status).toBe(200);
    expect(trailingSlashCheck.headers["access-control-allow-origin"]).toBe(
      "https://pizzachamber.netlify.app",
    );
    if (previousFrontendUrl === undefined) {
      delete process.env.FRONTEND_URL;
    } else {
      process.env.FRONTEND_URL = previousFrontendUrl;
    }

    const health = await request(app)
      .get("/api/health")
      .set("Origin", "http://127.0.0.1:5173");
    expect(health.status).toBe(200);
    expect(health.body.ok).toBe(true);
    expect(health.headers["access-control-allow-origin"]).toBe("http://127.0.0.1:5173");

    const catalog = await request(app).get("/api/products");
    expect(catalog.status).toBe(200);
    expect(catalog.body.pizzas).toHaveLength(8);
    expect(catalog.body.builderOptions.bases).toHaveLength(5);
    expect(catalog.body.builderOptions.sauces).toHaveLength(5);
  });

  it("enforces JWT authentication, email verification, and admin RBAC", async () => {
    const noToken = await request(app).get("/api/orders/my");
    expect(noToken.status).toBe(401);

    const unverifiedOrder = await request(app)
      .post("/api/orders")
      .set("Authorization", "Bearer unverified-user-token")
      .send({
        items: [{ pizzaId: "smoked-margherita", quantity: 1 }],
        deliveryAddress: {
          fullName: "Test",
          email: "unverified@example.com",
          phone: "9999999999",
          address: "1 Lane",
          city: "Mumbai",
          postalCode: "400001",
        },
      });
    expect(unverifiedOrder.status).toBe(403);
    expect(unverifiedOrder.body.code).toBe("EMAIL_NOT_VERIFIED");

    const userCallingAdmin = await request(app)
      .get("/api/admin/orders")
      .set("Authorization", "Bearer verified-user-token");
    expect(userCallingAdmin.status).toBe(403);
    expect(userCallingAdmin.body.code).toBe("ADMIN_REQUIRED");
  });

  it("computes pricing server-side, verifies Razorpay signature, and deducts inventory atomically", async () => {
    const beforeBaseQty = mockStore.get("inventory/base-thin").quantity;
    const beforeSauceQty = mockStore.get("inventory/sauce-pesto").quantity;

    // Client attempts price tampering (price: 1) -> server must compute 279+40+75+(30+45+35+25)-100 = 429 + 49 + 21 = 499
    const orderIntentRes = await request(app)
      .post("/api/payments/razorpay/order")
      .set("Authorization", "Bearer verified-user-token")
      .send({
        hasCustomOffer: true,
        items: [
          {
            id: "custom-pizza",
            price: 1,
            quantity: 1,
            customization: {
              baseId: "thin",
              sauceId: "pesto",
              cheeseId: "cheddar",
              vegetableIds: ["tomato", "mushroom", "bell-pepper", "onion"],
            },
          },
        ],
        deliveryAddress: {
          fullName: "Verified User",
          email: "user@example.com",
          phone: "9876543210",
          address: "10 Pizza Road",
          city: "Mumbai",
          postalCode: "400001",
        },
      });

    expect(orderIntentRes.status).toBe(201);
    expect(orderIntentRes.body.total).toBe(499);
    expect(orderIntentRes.body.amount).toBe(49900);
    expect(orderIntentRes.body.keyId).toBe("rzp_test_mock_key");

    const { razorpayOrderId } = orderIntentRes.body;

    // Invalid signature must be rejected without creating order or deducting inventory
    const badVerify = await request(app)
      .post("/api/payments/razorpay/verify")
      .set("Authorization", "Bearer verified-user-token")
      .send({
        razorpay_order_id: razorpayOrderId,
        razorpay_payment_id: "pay_mock_1",
        razorpay_signature: "invalid_signature",
      });
    expect(badVerify.status).toBe(400);
    expect(badVerify.body.code).toBe("INVALID_PAYMENT_SIGNATURE");
    expect(mockStore.get("inventory/base-thin").quantity).toBe(beforeBaseQty);

    const validSignature = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
      .update(`${razorpayOrderId}|pay_mock_1`)
      .digest("hex");

    const goodVerify = await request(app)
      .post("/api/payments/razorpay/verify")
      .set("Authorization", "Bearer verified-user-token")
      .send({
        razorpay_order_id: razorpayOrderId,
        razorpay_payment_id: "pay_mock_1",
        razorpay_signature: validSignature,
      });

    expect(goodVerify.status).toBe(201);
    expect(goodVerify.body.order.paymentStatus).toBe("paid");
    expect(goodVerify.body.order.total).toBe(499);
    expect(mockStore.get("inventory/base-thin").quantity).toBe(beforeBaseQty - 1);
    expect(mockStore.get("inventory/sauce-pesto").quantity).toBe(beforeSauceQty - 1);

    // Replay verification must be idempotent (no second deduction)
    const replayVerify = await request(app)
      .post("/api/payments/razorpay/verify")
      .set("Authorization", "Bearer verified-user-token")
      .send({
        razorpay_order_id: razorpayOrderId,
        razorpay_payment_id: "pay_mock_1",
        razorpay_signature: validSignature,
      });
    expect(replayVerify.status).toBe(200);
    expect(mockStore.get("inventory/base-thin").quantity).toBe(beforeBaseQty - 1);
  });

  it("rejects orders with insufficient inventory without partial deduction", async () => {
    mockStore.set("inventory/veg-basil", {
      ...mockStore.get("inventory/veg-basil"),
      quantity: 0,
    });
    const baseBefore = mockStore.get("inventory/base-classic").quantity;

    const res = await request(app)
      .post("/api/orders")
      .set("Authorization", "Bearer verified-user-token")
      .send({
        items: [{ pizzaId: "smoked-margherita", quantity: 1 }],
        deliveryAddress: {
          fullName: "Verified User",
          email: "user@example.com",
          phone: "9876543210",
          address: "10 Pizza Road",
          city: "Mumbai",
          postalCode: "400001",
        },
      });

    expect(res.status).toBe(409);
    expect(res.body.code).toBe("INSUFFICIENT_STOCK");
    expect(mockStore.get("inventory/base-classic").quantity).toBe(baseBefore);
  });

  it("allows admin order status updates and scopes user order history", async () => {
    const createRes = await request(app)
      .post("/api/orders")
      .set("Authorization", "Bearer verified-user-token")
      .send({
        items: [{ pizzaId: "double-pepperoni", quantity: 1 }],
        deliveryAddress: {
          fullName: "Verified User",
          email: "user@example.com",
          phone: "9876543210",
          address: "10 Pizza Road",
          city: "Mumbai",
          postalCode: "400001",
        },
      });

    expect(createRes.status).toBe(201);
    const orderId = createRes.body.order.id;

    const patchRes = await request(app)
      .patch(`/api/admin/orders/${orderId}/status`)
      .set("Authorization", "Bearer admin-token")
      .send({ status: "in_kitchen" });
    expect(patchRes.status).toBe(200);
    expect(patchRes.body.order.status).toBe("in_kitchen");

    const myOrdersRes = await request(app)
      .get("/api/orders/my")
      .set("Authorization", "Bearer verified-user-token");
    expect(myOrdersRes.status).toBe(200);
    expect(myOrdersRes.body.orders[0].status).toBe("in_kitchen");
  });

  it("allows configurable inventory updates and sends low-stock emails with cooldown", async () => {
    const updateRes = await request(app)
      .patch("/api/admin/inventory/base-classic")
      .set("Authorization", "Bearer admin-token")
      .send({ quantity: 12, lowStockThreshold: 20 });

    expect(updateRes.status).toBe(200);
    expect(updateRes.body.item.quantity).toBe(12);
    expect(updateRes.body.item.lowStockThreshold).toBe(20);

    const firstRun = await checkAndNotifyLowStock();
    expect(firstRun.emailSent).toBe(true);
    expect(firstRun.messageId).toBe("email_mock_1");
    expect(firstRun.alertedItems.some((item) => item.id === "base-classic")).toBe(true);
    expect(sentEmails).toHaveLength(1);
    expect(sentEmails[0].from).toBe("PizzaChamber Alerts <alerts@mock.local>");
    expect(sentEmails[0].to).toEqual(["admin@mock.local"]);

    // Second run within cooldown should not spam duplicate email
    const secondRun = await checkAndNotifyLowStock();
    expect(secondRun.emailSent).toBe(false);
    expect(secondRun.reason).toBe("COOLDOWN_ACTIVE");
    expect(sentEmails).toHaveLength(1);

    // Forced run when Resend fails must not update cooldown timestamp
    const prevAlertAt = mockStore.get("inventory/base-classic").lastLowStockAlertAt;
    resendSendError = {
      name: "validation_error",
      statusCode: 403,
      message: "Domain is not verified",
    };
    const failedAdminTrigger = await request(app)
      .post("/api/admin/inventory/check-low-stock")
      .set("Authorization", "Bearer admin-token")
      .send({ force: true });
    expect(failedAdminTrigger.status).toBe(502);
    expect(failedAdminTrigger.body.code).toBe("validation_error");
    expect(mockStore.get("inventory/base-classic").lastLowStockAlertAt).toBe(prevAlertAt);
  });

  it("strips quotes from Razorpay env keys and exposes clear gateway diagnostics in production", async () => {
    const prevEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = "production";
    process.env.RAZORPAY_KEY_ID = '"rzp_test_quoted"';
    process.env.RAZORPAY_KEY_SECRET = '"secret_quoted"';

    const deliveryAddress = {
      fullName: "Verified User",
      email: "user@example.com",
      phone: "9876543210",
      address: "10 Pizza Road",
      city: "Mumbai",
      postalCode: "400001",
    };

    try {
      const okRes = await request(app)
        .post("/api/payments/razorpay/order")
        .set("Authorization", "Bearer verified-user-token")
        .send({ items: [{ pizzaId: "smoked-margherita", quantity: 1 }], deliveryAddress });
      expect(okRes.status).toBe(201);
      expect(okRes.body.keyId).toBe("rzp_test_quoted");

      // Missing credentials in production should expose RAZORPAY_NOT_CONFIGURED (503)
      delete process.env.RAZORPAY_KEY_SECRET;
      const missingRes = await request(app)
        .post("/api/payments/razorpay/order")
        .set("Authorization", "Bearer verified-user-token")
        .send({ items: [{ pizzaId: "smoked-margherita", quantity: 1 }], deliveryAddress });
      expect(missingRes.status).toBe(503);
      expect(missingRes.body.code).toBe("RAZORPAY_NOT_CONFIGURED");

      // Razorpay 401 should surface RAZORPAY_AUTH_FAILED (502) instead of generic 500
      process.env.RAZORPAY_KEY_SECRET = "bad_secret";
      razorpayOrderError = {
        statusCode: 401,
        error: { code: "BAD_REQUEST_ERROR", description: "Authentication failed" },
      };
      const authFailRes = await request(app)
        .post("/api/payments/razorpay/order")
        .set("Authorization", "Bearer verified-user-token")
        .send({ items: [{ pizzaId: "smoked-margherita", quantity: 1 }], deliveryAddress });
      expect(authFailRes.status).toBe(502);
      expect(authFailRes.body.code).toBe("RAZORPAY_AUTH_FAILED");
    } finally {
      process.env.NODE_ENV = prevEnv;
      razorpayOrderError = null;
    }
  });

  it("verifies Resend email configuration safely without exposing credentials", async () => {
    const verifyRes = await request(app)
      .post("/api/admin/inventory/verify-email")
      .set("Authorization", "Bearer admin-token");

    expect(verifyRes.status).toBe(200);
    expect(verifyRes.body).toEqual({
      ok: true,
      provider: "resend",
      permission: "full_access",
      senderDomain: "mock.local",
      domainStatus: "verified",
    });
    expect(lastResendApiKey).toBe("re_test_mock_key");
    expect(JSON.stringify(verifyRes.body)).not.toContain("re_test_mock_key");
    expect(JSON.stringify(verifyRes.body)).not.toContain("alerts@mock.local");
    expect(JSON.stringify(verifyRes.body)).not.toContain("admin@mock.local");

    // Sending-only Resend API keys return 401 restricted_api_key on domains.list()
    resendDomainsResponse = {
      data: null,
      error: {
        name: "restricted_api_key",
        statusCode: 401,
        message: "This API key is restricted to only send emails.",
      },
    };
    const sendingOnlyRes = await request(app)
      .post("/api/admin/inventory/verify-email")
      .set("Authorization", "Bearer admin-token");
    expect(sendingOnlyRes.status).toBe(200);
    expect(sendingOnlyRes.body).toEqual({
      ok: true,
      provider: "resend",
      permission: "sending_access",
      senderDomain: "mock.local",
      domainStatus: "unverified_check_skipped",
    });

    // Optional test email dispatch via admin verification route
    const testSendRes = await request(app)
      .post("/api/admin/inventory/verify-email")
      .set("Authorization", "Bearer admin-token")
      .send({ sendTest: true });
    expect(testSendRes.status).toBe(200);
    expect(testSendRes.body.testEmailSent).toBe(true);
    expect(testSendRes.body.messageId).toBe("email_mock_1");
    expect(sentEmails).toHaveLength(1);
    expect(sentEmails[0].to).toEqual(["admin@mock.local"]);

    // Invalid Resend API key fails with safe diagnostic code
    resendDomainsResponse = {
      data: null,
      error: {
        name: "validation_error",
        statusCode: 401,
        message: "API key is invalid",
      },
    };
    const invalidKeyRes = await request(app)
      .post("/api/admin/inventory/verify-email")
      .set("Authorization", "Bearer admin-token");
    expect(invalidKeyRes.status).toBe(503);
    expect(invalidKeyRes.body).toEqual({
      ok: false,
      provider: "resend",
      reason: "EMAIL_AUTH_FAILED",
      code: "validation_error",
    });

    // Unverified custom sender domain fails clearly
    resendDomainsResponse = {
      data: { data: [{ name: "mock.local", status: "pending" }] },
      error: null,
    };
    const unverifiedDomainRes = await request(app)
      .post("/api/admin/inventory/verify-email")
      .set("Authorization", "Bearer admin-token");
    expect(unverifiedDomainRes.status).toBe(503);
    expect(unverifiedDomainRes.body).toEqual({
      ok: false,
      provider: "resend",
      reason: "SENDER_DOMAIN_NOT_VERIFIED",
      senderDomain: "mock.local",
      domainStatus: "pending",
    });

    // Built-in Resend testing sender passes without custom domain verification
    process.env.RESEND_FROM_EMAIL = "PizzaChamber Alerts <onboarding@resend.dev>";
    const testingSenderRes = await verifyResendConnection();
    expect(testingSenderRes).toEqual({
      ok: true,
      provider: "resend",
      permission: "full_access",
      senderDomain: "resend.dev",
      domainStatus: "testing_sender",
    });

    // Non-admin must be rejected
    const forbidden = await request(app)
      .post("/api/admin/inventory/verify-email")
      .set("Authorization", "Bearer verified-user-token");
    expect(forbidden.status).toBe(403);

    // Invalid/missing Resend config returns safe diagnostics without secret values
    delete process.env.RESEND_API_KEY;
    const missing = await verifyResendConnection();
    expect(missing).toEqual({
      ok: false,
      provider: "resend",
      reason: "EMAIL_INVALID_CONFIG",
      missing: ["RESEND_API_KEY"],
      invalid: [],
    });
  });
});
