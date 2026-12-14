import cron from "node-cron";
import nodemailer from "nodemailer";
import { adminDb } from "../config/firebaseAdmin.js";
import { initialInventory } from "../data/catalogSeed.js";

function getSmtpConfig() {
  const host = process.env.SMTP_HOST?.trim();
  const port = Number(process.env.SMTP_PORT || 587);
  const user = process.env.SMTP_USER?.trim();
  const pass = process.env.SMTP_PASS?.trim();
  const from = process.env.SMTP_FROM?.trim() || user;
  const adminEmail = process.env.ADMIN_ALERT_EMAIL?.trim();

  if (!host || !user || !pass || !adminEmail) {
    return null;
  }

  return {
    host,
    port,
    secure: process.env.SMTP_SECURE === "true",
    auth: { user, pass },
    from,
    adminEmail,
  };
}

export async function loadInventoryItems() {
  const snapshot = await adminDb.collection("inventory").get();
  if (snapshot.empty) {
    return initialInventory.map((item) => ({ ...item }));
  }
  return snapshot.docs.map((docSnap) => ({ id: docSnap.id, ...docSnap.data() }));
}

export async function checkAndNotifyLowStock({ force = false, transporterOverride = null } = {}) {
  const items = await loadInventoryItems();
  const lowStockItems = items.filter(
    (item) => Number(item.quantity) < Number(item.lowStockThreshold ?? 20),
  );

  if (lowStockItems.length === 0) {
    return {
      checkedCount: items.length,
      lowStockItems: [],
      alertedItems: [],
      emailSent: false,
      reason: "ALL_STOCK_OK",
    };
  }

  const cooldownMinutes = Number(process.env.LOW_STOCK_ALERT_COOLDOWN_MINUTES || 360);
  const cooldownMs = Math.max(0, cooldownMinutes) * 60 * 1000;
  const now = Date.now();

  const itemsNeedingAlert = force
    ? lowStockItems
    : lowStockItems.filter((item) => {
        if (!item.lastLowStockAlertAt) return true;
        const lastAlertTime = new Date(item.lastLowStockAlertAt).getTime();
        return Number.isNaN(lastAlertTime) || now - lastAlertTime >= cooldownMs;
      });

  if (itemsNeedingAlert.length === 0) {
    return {
      checkedCount: items.length,
      lowStockItems,
      alertedItems: [],
      emailSent: false,
      reason: "COOLDOWN_ACTIVE",
    };
  }

  const smtp = getSmtpConfig();
  if (!smtp && !transporterOverride) {
    return {
      checkedCount: items.length,
      lowStockItems,
      alertedItems: [],
      emailSent: false,
      reason: "SMTP_NOT_CONFIGURED",
    };
  }

  const transporter =
    transporterOverride ||
    nodemailer.createTransport({
      host: smtp.host,
      port: smtp.port,
      secure: smtp.secure,
      auth: smtp.auth,
    });

  const subject = `[PizzaChamber] Low Stock Alert (${itemsNeedingAlert.length} item${itemsNeedingAlert.length === 1 ? "" : "s"})`;
  const lines = itemsNeedingAlert.map(
    (item) =>
      `- ${item.name} (${item.category || "ingredient"}): ${item.quantity} ${item.unit} remaining (threshold: < ${item.lowStockThreshold})`,
  );
  const text = `The following PizzaChamber inventory items have fallen below their configured threshold:\n\n${lines.join("\n")}\n\nPlease restock via the Admin Inventory panel.`;
  const html = `
    <h2>PizzaChamber Low-Stock Alert</h2>
    <p>The following inventory items are below their configured threshold:</p>
    <ul>
      ${itemsNeedingAlert
        .map(
          (item) =>
            `<li><strong>${item.name}</strong> (${item.category || "ingredient"}): <strong>${item.quantity} ${item.unit}</strong> (threshold: &lt; ${item.lowStockThreshold})</li>`,
        )
        .join("")}
    </ul>
    <p>Please restock via the PizzaChamber Admin Inventory panel.</p>
  `;

  await transporter.sendMail({
    from: smtp?.from || "alerts@pizzachamber.local",
    to: smtp?.adminEmail || "admin@pizzachamber.local",
    subject,
    text,
    html,
  });

  const sentAtIso = new Date(now).toISOString();
  await Promise.all(
    itemsNeedingAlert.map((item) =>
      adminDb
        .collection("inventory")
        .doc(item.id)
        .set({ lastLowStockAlertAt: sentAtIso }, { merge: true }),
    ),
  );

  return {
    checkedCount: items.length,
    lowStockItems,
    alertedItems: itemsNeedingAlert,
    emailSent: true,
    sentAt: sentAtIso,
  };
}

export function startLowStockScheduler() {
  const expression = process.env.LOW_STOCK_CRON?.trim() || "*/15 * * * *";
  if (!cron.validate(expression)) {
    throw new Error(`Invalid LOW_STOCK_CRON expression: ${expression}`);
  }

  return cron.schedule(expression, async () => {
    try {
      const result = await checkAndNotifyLowStock();
      if (result.emailSent) {
        console.info(
          `[stock-alert] Sent low-stock email for ${result.alertedItems.length} item(s).`,
        );
      }
    } catch (error) {
      console.error("[stock-alert] Scheduled low-stock check failed:", error.message);
    }
  });
}
