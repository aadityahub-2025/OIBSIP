import { Router } from "express";
import { adminDb } from "../config/firebaseAdmin.js";
import { requireAuth, requireVerifiedEmail } from "../middleware/auth.js";
import { createConfirmedOrder, serializeOrder } from "../services/orderService.js";

const router = Router();

router.use(requireAuth);

router.post("/", requireVerifiedEmail, async (req, res, next) => {
  try {
    const { items, deliveryAddress, hasCustomOffer = false } = req.body || {};
    const { order } = await createConfirmedOrder({
      user: req.user,
      items,
      deliveryAddress,
      hasCustomOffer: Boolean(hasCustomOffer),
      paymentMethod: "cod",
      paymentStatus: "pending",
    });

    return res.status(201).json({ order });
  } catch (error) {
    return next(error);
  }
});

router.get("/my", async (req, res, next) => {
  try {
    const snapshot = await adminDb
      .collection("orders")
      .where("userId", "==", req.user.uid)
      .get();

    const orders = snapshot.docs
      .map((docSnap) => serializeOrder(docSnap.id, docSnap.data()))
      .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));

    return res.json({ orders });
  } catch (error) {
    return next(error);
  }
});

router.get("/:id", async (req, res, next) => {
  try {
    const docSnap = await adminDb.collection("orders").doc(req.params.id).get();
    if (!docSnap.exists) {
      return res.status(404).json({ error: "Order not found." });
    }

    const data = docSnap.data();
    if (data.userId !== req.user.uid && !req.user.admin) {
      return res.status(403).json({ error: "You do not have permission to view this order." });
    }

    return res.json({ order: serializeOrder(docSnap.id, data) });
  } catch (error) {
    return next(error);
  }
});

export default router;
