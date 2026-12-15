import { Resend } from "resend";
import { createHttpError } from "../utils/httpError.js";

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

export function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function extractAddressEmail(value) {
  const trimmed = String(value || "").trim();
  const bracketMatch = trimmed.match(/<([^<>]+)>$/);
  return (bracketMatch ? bracketMatch[1] : trimmed).trim();
}

function extractEmailDomain(value) {
  const email = extractAddressEmail(value);
  const atIndex = email.lastIndexOf("@");
  return atIndex >= 0 ? email.slice(atIndex + 1).toLowerCase() : "";
}

function isValidAddressField(value) {
  if (!value) return false;
  return EMAIL_PATTERN.test(extractAddressEmail(value));
}

export function getEmailConfigStatus() {
  const apiKey = normalizeEnvValue(process.env.RESEND_API_KEY);
  const from = normalizeEnvValue(process.env.RESEND_FROM_EMAIL);
  const adminEmail = normalizeEnvValue(process.env.ADMIN_ALERT_EMAIL);

  const missing = [];
  if (!apiKey) missing.push("RESEND_API_KEY");
  if (!from) missing.push("RESEND_FROM_EMAIL");
  if (!adminEmail) missing.push("ADMIN_ALERT_EMAIL");

  const anyCredentialPresent = Boolean(apiKey || from || adminEmail);
  if (missing.length > 0) {
    return {
      configured: false,
      reason: anyCredentialPresent ? "EMAIL_INVALID_CONFIG" : "EMAIL_NOT_CONFIGURED",
      missing,
      invalid: [],
    };
  }

  const invalid = [];
  if (/\s/.test(apiKey)) invalid.push("RESEND_API_KEY");
  if (!isValidAddressField(from)) invalid.push("RESEND_FROM_EMAIL");
  if (!EMAIL_PATTERN.test(adminEmail)) invalid.push("ADMIN_ALERT_EMAIL");

  if (invalid.length > 0) {
    return {
      configured: false,
      reason: "EMAIL_INVALID_CONFIG",
      missing: [],
      invalid,
    };
  }

  return {
    configured: true,
    config: {
      apiKey,
      from,
      adminEmail,
    },
  };
}

export function createResendClient(apiKey) {
  return new Resend(apiKey);
}

export async function sendViaResend({ resendClient, from, to, subject, text, html }) {
  const { data, error } = await resendClient.emails.send({
    from,
    to: [to],
    subject,
    text,
    html,
  });

  if (error) {
    const code = error.name || "RESEND_SEND_ERROR";
    const statusCode = error.statusCode ?? "unknown";
    console.error(`[email] Resend delivery failed status=${statusCode} code=${code}`);
    throw createHttpError(
      502,
      error.message || "Resend email delivery failed.",
      code,
      { expose: true },
    );
  }

  return { messageId: data?.id || null };
}

/**
 * Verifies the configured Resend API connection over HTTPS without exposing credentials or sending an email.
 */
export async function verifyResendConnection({ resendOverride = null } = {}) {
  const status = getEmailConfigStatus();
  if (!status.configured && !resendOverride) {
    return {
      ok: false,
      provider: "resend",
      reason: status.reason,
      missing: status.missing,
      invalid: status.invalid,
    };
  }

  const emailConfig = status.config;
  const resend = resendOverride || createResendClient(emailConfig.apiKey);
  const senderDomain = emailConfig?.from ? extractEmailDomain(emailConfig.from) : "";

  try {
    const { data, error } = await resend.domains.list();

    if (error) {
      // A 401 restricted_api_key response means Resend authenticated an active sending-only key.
      if (error.name === "restricted_api_key" && error.statusCode === 401) {
        return {
          ok: true,
          provider: "resend",
          permission: "sending_access",
          senderDomain: senderDomain || null,
          domainStatus:
            senderDomain === "resend.dev" ? "testing_sender" : "unverified_check_skipped",
        };
      }

      const code = error.name || "RESEND_VERIFY_ERROR";
      console.error(
        `[email] Resend verification failed status=${error.statusCode ?? "unknown"} code=${code}`,
      );
      const isAuthFailure =
        error.statusCode === 401 ||
        error.statusCode === 403 ||
        error.name === "validation_error" ||
        error.name === "invalid_api_key" ||
        error.name === "missing_api_key";

      return {
        ok: false,
        provider: "resend",
        reason: isAuthFailure ? "EMAIL_AUTH_FAILED" : "EMAIL_CONNECTION_FAILED",
        code,
      };
    }

    if (senderDomain === "resend.dev") {
      return {
        ok: true,
        provider: "resend",
        permission: "full_access",
        senderDomain,
        domainStatus: "testing_sender",
      };
    }

    const domains = Array.isArray(data?.data) ? data.data : [];
    const matchingDomain = domains.find(
      (domain) => String(domain?.name || "").toLowerCase() === senderDomain,
    );
    const domainStatus = matchingDomain?.status || "not_found";

    if (senderDomain && domainStatus !== "verified") {
      return {
        ok: false,
        provider: "resend",
        reason: "SENDER_DOMAIN_NOT_VERIFIED",
        senderDomain,
        domainStatus,
      };
    }

    return {
      ok: true,
      provider: "resend",
      permission: "full_access",
      senderDomain: senderDomain || null,
      domainStatus: senderDomain ? "verified" : "unknown",
    };
  } catch (error) {
    console.error(
      `[email] Resend verification failed code=${error?.code || "RESEND_REQUEST_ERROR"}`,
    );
    return {
      ok: false,
      provider: "resend",
      reason: "EMAIL_CONNECTION_FAILED",
      code: error?.code || "RESEND_REQUEST_ERROR",
    };
  }
}

export async function sendTestAlertEmail({ resendOverride = null } = {}) {
  const status = getEmailConfigStatus();
  if (!status.configured && !resendOverride) {
    return {
      ok: false,
      provider: "resend",
      reason: status.reason,
      missing: status.missing,
      invalid: status.invalid,
    };
  }

  const emailConfig = status.config;
  const resend = resendOverride || createResendClient(emailConfig.apiKey);
  const sentAt = new Date().toISOString();

  const { messageId } = await sendViaResend({
    resendClient: resend,
    from: emailConfig?.from || "PizzaChamber Alerts <onboarding@resend.dev>",
    to: emailConfig?.adminEmail || "admin@pizzachamber.local",
    subject: "[PizzaChamber] Test Email Alert",
    text: `This is a test alert from PizzaChamber confirming Resend email delivery at ${sentAt}.`,
    html: `
      <h2>PizzaChamber Test Email Alert</h2>
      <p>Your Resend email configuration is working over HTTPS.</p>
      <p><strong>Timestamp:</strong> ${escapeHtml(sentAt)}</p>
    `,
  });

  return {
    ok: true,
    provider: "resend",
    messageId,
    sentAt,
  };
}
