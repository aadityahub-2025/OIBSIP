import { adminAuth } from "../config/firebaseAdmin.js";

export async function requireAuth(req, res, next) {
  const header = req.headers.authorization || "";
  if (!header.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Authorization token is required." });
  }

  const token = header.slice(7).trim();
  if (!token) {
    return res.status(401).json({ error: "Authorization token is required." });
  }

  try {
    const decoded = await adminAuth.verifyIdToken(token);
    req.user = {
      uid: decoded.uid,
      email: decoded.email || "",
      emailVerified: Boolean(decoded.email_verified),
      admin: decoded.admin === true,
      name: decoded.name || "",
    };
    return next();
  } catch {
    return res.status(401).json({ error: "Invalid or expired authentication token." });
  }
}

export function requireVerifiedEmail(req, res, next) {
  if (!req.user?.emailVerified) {
    return res.status(403).json({
      error: "Please verify your email address before completing an order.",
      code: "EMAIL_NOT_VERIFIED",
    });
  }
  return next();
}

export function requireAdmin(req, res, next) {
  if (!req.user?.admin) {
    return res.status(403).json({
      error: "Administrator privileges are required.",
      code: "ADMIN_REQUIRED",
    });
  }
  return next();
}
