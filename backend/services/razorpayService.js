import crypto from "node:crypto";
import Razorpay from "razorpay";
import { createHttpError } from "../utils/httpError.js";

function getRazorpayCredentials() {
  const keyId = process.env.RAZORPAY_KEY_ID?.trim();
  const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim();
  if (!keyId || !keySecret) {
    throw createHttpError(
      503,
      "Razorpay test-mode credentials are not configured on the server.",
      "RAZORPAY_NOT_CONFIGURED",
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

  const order = await client.orders.create({
    amount: amountInPaise,
    currency: "INR",
    receipt,
    notes,
  });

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
