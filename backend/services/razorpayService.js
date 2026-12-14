import crypto from "node:crypto";
import Razorpay from "razorpay";
import { createHttpError } from "../utils/httpError.js";

function normalizeEnvSecret(value) {
  let trimmed = String(value || "").trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    trimmed = trimmed.slice(1, -1).trim();
  }
  return trimmed;
}

function getRazorpayCredentials() {
  const keyId = normalizeEnvSecret(process.env.RAZORPAY_KEY_ID);
  const keySecret = normalizeEnvSecret(process.env.RAZORPAY_KEY_SECRET);
  if (!keyId || !keySecret) {
    throw createHttpError(
      503,
      "Razorpay test-mode credentials are not configured on the server.",
      "RAZORPAY_NOT_CONFIGURED",
      { expose: true },
    );
  }
  return { keyId, keySecret };
}

export function createRazorpayClient() {
  const { keyId, keySecret } = getRazorpayCredentials();
  return {
    keyId,
    client: new Razorpay({ key_id: keyId, key_secret: keySecret }),
  };
}

export async function createGatewayOrder({ amountInInr, receipt, notes = {} }) {
  const { keyId, client } = createRazorpayClient();
  const amountInPaise = Math.round(Number(amountInInr) * 100);
  if (!Number.isFinite(amountInPaise) || amountInPaise <= 0) {
    throw createHttpError(400, "Order total must be greater than zero.", "INVALID_AMOUNT");
  }

  let order;
  try {
    order = await client.orders.create({
      amount: amountInPaise,
      currency: "INR",
      receipt,
      notes,
    });
  } catch (gatewayError) {
    const statusCode = Number(gatewayError?.statusCode || gatewayError?.status || 0);
    const gatewayCode = gatewayError?.error?.code || gatewayError?.code || "GATEWAY_ERROR";
    const description =
      gatewayError?.error?.description ||
      gatewayError?.message ||
      "Payment gateway request failed.";

    console.error(
      `[razorpay] orders.create failed statusCode=${statusCode} code=${gatewayCode} description=${description}`,
    );

    if (statusCode === 401) {
      throw createHttpError(
        502,
        "Payment gateway authentication failed. Verify RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET on the server.",
        "RAZORPAY_AUTH_FAILED",
        { expose: true },
      );
    }

    if (statusCode === 400) {
      throw createHttpError(400, description, "RAZORPAY_BAD_REQUEST", { expose: true });
    }

    throw createHttpError(
      502,
      "Payment gateway could not create the order. Please try again.",
      "RAZORPAY_GATEWAY_ERROR",
      { expose: true },
    );
  }

  return {
    keyId,
    razorpayOrderId: order.id,
    amount: order.amount,
    currency: order.currency,
  };
}

export function verifyRazorpaySignature({
  razorpayOrderId,
  razorpayPaymentId,
  razorpaySignature,
}) {
  const { keySecret } = getRazorpayCredentials();
  if (!razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
    return false;
  }

  const expected = crypto
    .createHmac("sha256", keySecret)
    .update(`${razorpayOrderId}|${razorpayPaymentId}`)
    .digest("hex");

  const expectedBuffer = Buffer.from(expected, "utf8");
  const receivedBuffer = Buffer.from(String(razorpaySignature), "utf8");
  if (expectedBuffer.length !== receivedBuffer.length) {
    return false;
  }

  return crypto.timingSafeEqual(expectedBuffer, receivedBuffer);
}
