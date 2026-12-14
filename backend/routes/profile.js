import { Router } from "express";
import { adminDb, FieldValue } from "../config/firebaseAdmin.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();

router.use(requireAuth);

router.get("/", async (req, res, next) => {
  try {
    const userRef = adminDb.collection("users").doc(req.user.uid);
    const snapshot = await userRef.get();

    if (!snapshot.exists) {
      const now = FieldValue.serverTimestamp();
      const initialProfile = {
        name: req.user.name || "Pizza Lover",
        email: req.user.email || "",
        phone: "",
        defaultAddress: null,
        rewardsPoints: 0,
        createdAt: now,
        updatedAt: now,
      };
      await userRef.set(initialProfile);
      return res.json({
        profile: {
          name: initialProfile.name,
          email: initialProfile.email,
          phone: initialProfile.phone,
          defaultAddress: null,
          rewardsPoints: 0,
        },
      });
    }

    const data = snapshot.data();
    return res.json({
      profile: {
        name: data.name || "Pizza Lover",
        email: data.email || req.user.email || "",
        phone: data.phone || "",
        defaultAddress: data.defaultAddress || null,
        rewardsPoints: Number(data.rewardsPoints || 0),
      },
    });
  } catch (error) {
    return next(error);
  }
});

router.put("/", async (req, res, next) => {
  try {
    const name = typeof req.body?.name === "string" ? req.body.name.trim() : "";
    const email = typeof req.body?.email === "string" ? req.body.email.trim() : req.user.email;
    const phone = typeof req.body?.phone === "string" ? req.body.phone.trim() : "";

    if (!name || name.length < 2) {
      return res.status(400).json({ error: "Name must be at least 2 characters." });
    }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: "A valid email address is required." });
    }

    let defaultAddress = null;
    if (req.body?.defaultAddress && typeof req.body.defaultAddress === "object") {
      defaultAddress = {
        line1: String(req.body.defaultAddress.line1 || "").trim(),
        line2: req.body.defaultAddress.line2 ? String(req.body.defaultAddress.line2).trim() : null,
        city: String(req.body.defaultAddress.city || "").trim(),
        postalCode: String(req.body.defaultAddress.postalCode || "").trim(),
        instructions: req.body.defaultAddress.instructions
          ? String(req.body.defaultAddress.instructions).trim()
          : null,
      };
    } else if (typeof req.body?.address === "string") {
      defaultAddress = {
        line1: req.body.address.trim(),
        line2: null,
        city: "",
        postalCode: "",
        instructions: null,
      };
    }

    const userRef = adminDb.collection("users").doc(req.user.uid);
    const existingSnap = await userRef.get();
    const existingData = existingSnap.exists ? existingSnap.data() : {};

    const payload = {
      name,
      email,
      phone,
      defaultAddress,
      rewardsPoints: Number(existingData.rewardsPoints || 0),
      updatedAt: FieldValue.serverTimestamp(),
      ...(existingSnap.exists ? {} : { createdAt: FieldValue.serverTimestamp() }),
    };

    await userRef.set(payload, { merge: true });

    return res.json({
      profile: {
        name,
        email,
        phone,
        defaultAddress,
        rewardsPoints: payload.rewardsPoints,
      },
    });
  } catch (error) {
    return next(error);
  }
});

export default router;
