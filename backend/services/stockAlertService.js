import cron from "node-cron";
import nodemailer from "nodemailer";
import { adminDb } from "../config/firebaseAdmin.js";
import { initialInventory } from "../data/catalogSeed.js";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function normalizeEnvValue(value) {
  let trimmed = String(value || "").trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    trimmed = trimmed.slice(1, -1).trim();
  }
  return trimmed;
}

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function isValidAddressField(value) {
  if (!value) return false;
  const bracketMatch = value.match(/<([^<>]+)>$/);
  const target = bracketMatch ? bracketMatch[1].trim() : value;
  return EMAIL_PATTERN.test(target);
}

export function getSmtpStatus() {
  const host = normalizeEnvValue(process.env.SMTP_HOST);
  const rawPort = normalizeEnvValue(process.env.SMTP_PORT || "587");
  const port = Number(rawPort);
  const secureEnv = normalizeEnvValue(process.env.SMTP_SECURE);
  const user = normalizeEnvValue(process.env.SMTP_USER);
  const pass = normalizeEnvValue(process.env.SMTP_PASS);
  const from = normalizeEnvValue(process.env.SMTP_FROM) || user;
  const adminEmail = normalizeEnvValue(process.env.ADMIN_ALERT_EMAIL);

  const missing = [];
  if (!host) missing.push("SMTP_HOST");
  if (!user) missing.push("SMTP_USER");
  if (!pass) missing.push("SMTP_PASS");
  if (!adminEmail) missing.push("ADMIN_ALERT_EMAIL");

  const anyCredentialPresent = Boolean(user || pass || adminEmail);
  if (missing.length > 0) {
    return {
      configured: false,
      reason: anyCredentialPresent ? "SMTP_INVALID_CONFIG" : "SMTP_NOT_CONFIGURED",
      missing,
      invalid: [],
    };
  }

  const invalid = [];
  if (!Number.isInteger(port) || port < 1 || port > 65535) invalid.push("SMTP_PORT");
  if (!isValidAddressField(user)) invalid.push("SMTP_USER");
  if (!isValidAddressField(from)) invalid.push("SMTP_FROM");
  if (!EMAIL_PATTERN.test(adminEmail)) invalid.push("ADMIN_ALERT_EMAIL");

  if (invalid.length > 0) {
    return {
      configured: false,
      reason: "SMTP_INVALID_CONFIG",
      missing: [],
      invalid,
    };
  }

  const secure = secureEnv ? secureEnv === "true" : port === 465;

  return {
    configured: true,
    config: {
      host,
      port,
      secure,
      requireTLS: !secure && port === 587,
      auth: { user, pass },
      from,
      adminEmail,
    },
  };
}

function createSmtpTransporter(smtpConfig) {
  return nodemailer.createTransport({
    host: smtpConfig.host,
    port: smtpConfig.port,
    secure: smtpConfig.secure,
    requireTLS: smtpConfig.requireTLS,
    auth: smtpConfig.auth,
  });
}

/**
 * Verifies the configured SMTP connection without exposing credentials or sending an email.
 */
export async function verifySmtpConnection({ transporterOverride = null } = {}) {
  const status = getSmtpStatus();
  if (!status.configured && !transporterOverride) {
    return {
      ok: false,
      reason: status.reason,
      missing: status.missing,
      invalid: status.invalid,
    };
  }

  const smtp = status.config;
  const transporter = transporterOverride || createSmtpTransporter(smtp);

  try {
    await transporter.verify();
    return {
      ok: true,
      host: smtp?.host || "custom-transport",
      port: smtp?.port || 587,
      secure: Boolean(smtp?.secure),
    };
  } catch (error) {
    console.error(`[smtp] Verification failed code=${error?.code || "SMTP_VERIFY_ERROR"}`);
    return {
      ok: false,
      reason: "SMTP_CONNECTION_FAILED",
      code: error?.code || "SMTP_VERIFY_ERROR",
      host: smtp?.host || "custom-transport",
      port: smtp?.port || 587,
    };
  }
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

  const smtpStatus = getSmtpStatus();
  if (!smtpStatus.configured && !transporterOverride) {
    return {
      checkedCount: items.length,
      lowStockItems,
      alertedItems: [],
      emailSent: false,
      reason: smtpStatus.reason,
      missing: smtpStatus.missing,
      invalid: smtpStatus.invalid,
    };
  }

  const smtp = smtpStatus.config;
  const transporter = transporterOverride || createSmtpTransporter(smtp);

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
      console.error(
        `[stock-alert] Scheduled low-stock check failed code=${error?.code || "ERROR"}`,
      );
    }
  });
}
