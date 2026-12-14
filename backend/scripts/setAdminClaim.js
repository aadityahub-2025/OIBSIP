import "dotenv/config";
import { adminAuth } from "../config/firebaseAdmin.js";

async function main() {
  const email = process.argv[2]?.trim();
  const revokeFlag = process.argv.includes("--revoke");

  if (!email) {
    console.error("Usage: node scripts/setAdminClaim.js <user-email> [--revoke]");
    process.exit(1);
  }

  const userRecord = await adminAuth.getUserByEmail(email);
  const nextClaims = {
    ...(userRecord.customClaims || {}),
    admin: !revokeFlag,
  };

  await adminAuth.setCustomUserClaims(userRecord.uid, nextClaims);
  console.info(
    `Updated admin claim for ${email} (uid=${userRecord.uid}): admin=${nextClaims.admin}`,
  );
}

main().catch((error) => {
  console.error("Failed to update admin claim:", error);
  process.exit(1);
});
