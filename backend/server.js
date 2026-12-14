import "dotenv/config";
import { createApp } from "./app.js";
import { startLowStockScheduler } from "./services/stockAlertService.js";

const port = Number(process.env.PORT || 5000);
const app = createApp();

startLowStockScheduler();

app.listen(port, () => {
  console.info(`PizzaChamber backend listening on http://localhost:${port}`);
});
