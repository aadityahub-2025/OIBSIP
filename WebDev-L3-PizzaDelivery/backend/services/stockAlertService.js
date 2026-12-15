import cron from "node-cron";
import { adminDb } from "../config/firebaseAdmin.js";
import { initialInventory } from "../data/catalogSeed.js";
import {
  createResendClient,
  escapeHtml,
  getEmailConfigStatus,
  sendTestAlertEmail,
  sendViaResend,
  verifyResendConnection,
} from "./emailService.js";

export { getEmailConfigStatus, sendTestAlertEmail, verifyResendConnection };

export async function loadInventoryItems() {
  const snapshot = await adminDb.collection("inventory").get();
  if (snapshot.empty) {
    return initialInventory.map((item) => ({ ...item }));
  }
  return snapshot.docs.map((docSnap) => ({ id: docSnap.id, ...docSnap.data() }));
}

export async function checkAndNotifyLowStock({ force = false, resendOverride = null } = {}) {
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

  const emailStatus = getEmailConfigStatus();
  if (!emailStatus.configured && !resendOverride) {
    return {
      checkedCount: items.length,
      lowStockItems,
      alertedItems: [],
      emailSent: false,
      reason: emailStatus.reason,
      missing: emailStatus.missing,
      invalid: emailStatus.invalid,
    };
  }

  const emailConfig = emailStatus.config;
  const resend = resendOverride || createResendClient(emailConfig.apiKey);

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
            `<li><strong>${escapeHtml(item.name)}</strong> (${escapeHtml(item.category || "ingredient")}): <strong>${escapeHtml(item.quantity)} ${escapeHtml(item.unit)}</strong> (threshold: &lt; ${escapeHtml(item.lowStockThreshold)})</li>`,
        )
        .join("")}
    </ul>
    <p>Please restock via the PizzaChamber Admin Inventory panel.</p>
  `;

  const { messageId } = await sendViaResend({
    resendClient: resend,
    from: emailConfig?.from || "PizzaChamber Alerts <onboarding@resend.dev>",
    to: emailConfig?.adminEmail || "admin@pizzachamber.local",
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
    messageId,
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
      console.error(
        `[stock-alert] Scheduled low-stock check failed code=${error?.code || "ERROR"}`,
      );
    }
  });
}
