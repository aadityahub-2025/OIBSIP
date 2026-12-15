import "dotenv/config";
import { adminDb } from "../config/firebaseAdmin.js";
import {
  categories,
  initialInventory,
  offers,
  pizzas,
} from "../data/catalogSeed.js";

async function seedCollection(name, records) {
  const batch = adminDb.batch();
  const now = new Date().toISOString();

  for (const record of records) {
    const { id, ...data } = record;
    const docRef = adminDb.collection(name).doc(id);
    batch.set(docRef, { ...data, updatedAt: now }, { merge: true });
  }

  await batch.commit();
  console.info(`Seeded ${records.length} documents in "${name}".`);
}

async function main() {
  await seedCollection("categories", categories);
  await seedCollection("pizzas", pizzas);
  await seedCollection("offers", offers);
  await seedCollection("inventory", initialInventory);
  console.info("Firestore catalog and inventory seed complete.");
}

main().catch((error) => {
  console.error("Failed to seed Firestore:", error);
  process.exit(1);
});
