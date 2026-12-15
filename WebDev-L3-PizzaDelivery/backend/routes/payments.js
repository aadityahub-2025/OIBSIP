import { Router } from "express";
import { adminDb } from "../config/firebaseAdmin.js";
import { requireAuth, requireVerifiedEmail } from "../middleware/auth.js";
import {
  checkInventoryAvailability,
  createConfirmedOrder,
  loadCatalogPizzas,
  validateDeliveryAddress,
} from "../services/orderService.js";
import { resolveOrderPricing } from "../services/pricingService.js";
import { createGatewayOrder, verifyRazorpaySignature } from "../services/razorpayService.js";

const router = Router();

router.use(requireAuth, requireVerifiedEmail);

router.post("/razorpay/order", async (req, res, next) => {
  try {
    const { items, deliveryAddress, hasCustomOffer = false } = req.body || {};
    const normalizedAddress = validateDeliveryAddress(deliveryAddress);
    const catalogPizzas = await loadCatalogPizzas();
    const pricing = resolveOrderPricing({
      items,
      hasCustomOffer: Boolean(hasCustomOffer),
      catalogPizzas,
    });

    await checkInventoryAvailability(pricing.inventoryRequirements);

    const receipt = `pc_${req.user.uid.slice(0, 8)}_${Date.now().toString().slice(-8)}`;
    const gatewayOrder = await createGatewayOrder({
      amountInInr: pricing.total,
      receipt,
      notes: {
        userId: req.user.uid,
        customerEmail: normalizedAddress.email,
      },
    });

    await adminDb
      .collection("paymentIntents")
      .doc(gatewayOrder.razorpayOrderId)
      .set({
        userId: req.user.uid,
        items: pricing.normalizedItems,
        hasCustomOffer: Boolean(hasCustomOffer),
        deliveryAddress: normalizedAddress,
        total: pricing.total,
        amount: gatewayOrder.amount,
        currency: gatewayOrder.currency,
        status: "created",
        createdAt: new Date().toISOString(),
      });

    return res.status(201).json({
      ...gatewayOrder,
      total: pricing.total,
    });
  } catch (error) {
    return next(error);
  }
});

router.post("/razorpay/verify", async (req, res, next) => {
  try {
    const {
      razorpay_order_id: razorpayOrderId,
      razorpay_payment_id: razorpayPaymentId,
      razorpay_signature: razorpaySignature,
    } = req.body || {};

    if (!razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
      return res.status(400).json({ error: "Missing Razorpay payment verification fields." });
    }

    const isValidSignature = verifyRazorpaySignature({
      razorpayOrderId,
      razorpayPaymentId,
      razorpaySignature,
    });

    if (!isValidSignature) {
      return res.status(400).json({
        error: "Invalid Razorpay payment signature.",
        code: "INVALID_PAYMENT_SIGNATURE",
      });
    }

    const intentSnap = await adminDb
      .collection("paymentIntents")
      .doc(razorpayOrderId)
      .get();

    if (!intentSnap.exists) {
      return res.status(404).json({ error: "Payment order intent was not found." });
    }

    const intent = intentSnap.data();
    if (intent.userId !== req.user.uid) {
      return res.status(403).json({ error: "Payment order does not belong to the signed-in user." });
    }

    const { alreadyConfirmed, order } = await createConfirmedOrder({
      user: req.user,
      items: intent.items,
      deliveryAddress: intent.deliveryAddress,
      hasCustomOffer: Boolean(intent.hasCustomOffer),
      paymentMethod: "razorpay",
      paymentStatus: "paid",
      razorpayOrderId,
      razorpayPaymentId,
    });

    return res.status(alreadyConfirmed ? 200 : 201).json({ order });
  } catch (error) {
    return next(error);
  }
});

export default router;
