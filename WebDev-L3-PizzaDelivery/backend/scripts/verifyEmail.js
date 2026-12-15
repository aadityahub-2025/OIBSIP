import "dotenv/config";
import { sendTestAlertEmail, verifyResendConnection } from "../services/emailService.js";

async function main() {
  const sendTest = process.argv.includes("--send-test");
  const verification = await verifyResendConnection();

  if (!verification.ok) {
    console.log(JSON.stringify(verification));
    process.exit(1);
  }

  if (sendTest) {
    const testResult = await sendTestAlertEmail();
    console.log(JSON.stringify({ ...verification, ...testResult }));
    return;
  }

  console.log(JSON.stringify(verification));
}

main().catch((error) => {
  console.error("Email verification failed:", error?.code || error?.message);
  process.exit(1);
});
