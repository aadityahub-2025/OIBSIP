import "dotenv/config";
import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { FieldValue, getFirestore, Timestamp } from "firebase-admin/firestore";
import { getStorage } from "firebase-admin/storage";

const requiredConfig = {
  projectId: process.env.FIREBASE_PROJECT_ID,
  clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
  privateKey: process.env.FIREBASE_PRIVATE_KEY,
};

const missingConfig = Object.entries(requiredConfig)
  .filter(([, value]) => !value)
  .map(([key]) => key);

if (missingConfig.length > 0) {
  throw new Error(
    `Missing Firebase Admin environment variables: ${missingConfig
      .map((key) => `FIREBASE_${key.replace(/[A-Z]/g, (letter) => `_${letter}`).toUpperCase()}`)
      .join(", ")}`,
  );
}

const app =
  getApps()[0] ??
  initializeApp({
    credential: cert({
      projectId: requiredConfig.projectId,
      clientEmail: requiredConfig.clientEmail,
      privateKey: requiredConfig.privateKey.replace(/\\n/g, "\n"),
    }),
    projectId: requiredConfig.projectId,
    storageBucket: `${requiredConfig.projectId}.firebasestorage.app`,
  });

export const adminAuth = getAuth(app);
export const adminDb = getFirestore(app);
export const adminStorage = getStorage(app);
export { FieldValue, Timestamp };
export default app;
