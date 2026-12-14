import { Router } from "express";
import { adminDb } from "../config/firebaseAdmin.js";
import {
  builderOptions,
  categories,
  offers,
  pizzas as seedPizzas,
} from "../data/catalogSeed.js";

const router = Router();

async function getCatalogCollection(name, fallback) {
  const snapshot = await adminDb.collection(name).get();
  if (snapshot.empty) return fallback;
  return snapshot.docs.map((docSnap) => ({ id: docSnap.id, ...docSnap.data() }));
}

router.get("/", async (req, res, next) => {
  try {
    const [pizzas, loadedCategories, loadedOffers] = await Promise.all([
      getCatalogCollection("pizzas", seedPizzas),
      getCatalogCollection("categories", categories),
      getCatalogCollection("offers", offers),
    ]);

    const categoryFilter = req.query.category;
    const searchFilter = typeof req.query.search === "string"
      ? req.query.search.trim().toLowerCase()
      : "";

    const filteredPizzas = pizzas.filter((pizza) => {
      const matchesCategory = !categoryFilter || categoryFilter === "all" || pizza.category === categoryFilter;
      const matchesSearch =
        !searchFilter ||
        pizza.name?.toLowerCase().includes(searchFilter) ||
        pizza.description?.toLowerCase().includes(searchFilter);
      return matchesCategory && matchesSearch;
    });

    res.json({
      pizzas: filteredPizzas,
      categories: loadedCategories,
      offers: loadedOffers,
      builderOptions,
    });
  } catch (error) {
    next(error);
  }
});

router.get("/builder-options", (_req, res) => {
  res.json(builderOptions);
});

router.get("/:id", async (req, res, next) => {
  try {
    const docSnap = await adminDb.collection("pizzas").doc(req.params.id).get();
    const pizza = docSnap.exists
      ? { id: docSnap.id, ...docSnap.data() }
      : seedPizzas.find((item) => item.id === req.params.id);

    if (!pizza) {
      return res.status(404).json({ error: "Pizza not found." });
    }

    return res.json({ pizza });
  } catch (error) {
    return next(error);
  }
});

export default router;
