import "dotenv/config";
import { verifySmtpConnection } from "../services/stockAlertService.js";

async function main() {
  const result = await verifySmtpConnection();
  console.log(JSON.stringify(result));
  if (!result.ok) {
    process.exit(1);
  }
}

main().catch((error) => {
  console.error("SMTP verification failed:", error?.code || error?.message);
  process.exit(1);
});
