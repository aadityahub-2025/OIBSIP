import { builderOptions, pizzas as seedPizzas } from "../data/catalogSeed.js";
import { createHttpError } from "../utils/httpError.js";

const DELIVERY_FEE = 49;
const TAX_RATE = 0.05;
const CUSTOM_OFFER_DISCOUNT = 100;
const CUSTOM_OFFER_MIN_TOPPINGS = 4;

const findOption = (list, idOrName) => {
  if (!idOrName) return null;
  return list.find((entry) => entry.id === idOrName || entry.name === idOrName) || null;
};

const addRequirement = (map, inventoryId, qty) => {
  if (!inventoryId || qty <= 0) return;
  map[inventoryId] = (map[inventoryId] || 0) + qty;
};

/**
 * Resolves cart items against canonical catalog and builder option prices,
 * computing authoritative order totals and per-ingredient inventory requirements.
 */
export function resolveOrderPricing({ items, hasCustomOffer = false, catalogPizzas = seedPizzas }) {
  if (!Array.isArray(items) || items.length === 0) {
    throw createHttpError(400, "At least one pizza item is required.", "EMPTY_CART");
  }

  const pizzaMap = new Map(catalogPizzas.map((pizza) => [pizza.id, pizza]));
  const inventoryRequirements = {};

  const normalizedItems = items.map((item) => {
    const quantity = Number(item?.quantity);
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 50) {
      throw createHttpError(400, "Item quantity must be an integer between 1 and 50.", "INVALID_QUANTITY");
    }

    if (item?.customization) {
      const custom = item.customization;
      const base = findOption(builderOptions.bases, custom.baseId || custom.base);
      const sauce = findOption(builderOptions.sauces, custom.sauceId || custom.sauce);
      const cheese = findOption(builderOptions.cheeses, custom.cheeseId || custom.cheese);

      if (!base || !sauce || !cheese) {
        throw createHttpError(400, "Custom pizza must include a valid base, sauce, and cheese.", "INVALID_CUSTOMIZATION");
      }

      const rawVegetables = Array.isArray(custom.vegetableIds)
        ? custom.vegetableIds
        : Array.isArray(custom.vegetables)
          ? custom.vegetables
          : [];

      const uniqueVeggies = [];
      const seenVegIds = new Set();
      for (const vegInput of rawVegetables) {
        const veg = findOption(builderOptions.vegetables, vegInput);
        if (!veg) {
          throw createHttpError(400, `Unknown vegetable option: ${vegInput}`, "INVALID_CUSTOMIZATION");
        }
        if (!seenVegIds.has(veg.id)) {
          seenVegIds.add(veg.id);
          uniqueVeggies.push(veg);
        }
      }

      const rawUnitPrice =
        base.price +
        sauce.price +
        cheese.price +
        uniqueVeggies.reduce((sum, veg) => sum + veg.price, 0);

      const applyDiscount = Boolean(hasCustomOffer || item.hasCustomOffer) &&
        uniqueVeggies.length >= CUSTOM_OFFER_MIN_TOPPINGS;
      const unitPrice = Math.max(0, rawUnitPrice - (applyDiscount ? CUSTOM_OFFER_DISCOUNT : 0));

      addRequirement(inventoryRequirements, base.inventoryId, quantity);
      addRequirement(inventoryRequirements, sauce.inventoryId, quantity);
      addRequirement(inventoryRequirements, cheese.inventoryId, quantity);
      for (const veg of uniqueVeggies) {
        addRequirement(inventoryRequirements, veg.inventoryId, quantity);
      }

      const customId = [
        base.id,
        sauce.id,
        cheese.id,
        uniqueVeggies.map((v) => v.id).sort().join("-") || "plain",
      ].join("__");

      return {
        pizzaId: item.pizzaId || item.id || `custom-${customId}`,
        name: "Your Custom Pizza",
        price: unitPrice,
        quantity,
        customization: {
          baseId: base.id,
          base: base.name,
          sauceId: sauce.id,
          sauce: sauce.name,
          cheeseId: cheese.id,
          cheese: cheese.name,
          vegetableIds: uniqueVeggies.map((v) => v.id),
          vegetables: uniqueVeggies.map((v) => v.name),
        },
      };
    }

    const pizzaId = item?.pizzaId || item?.id;
    const pizza = pizzaMap.get(pizzaId);
    if (!pizza || pizza.isAvailable === false) {
      throw createHttpError(400, `Pizza "${pizzaId}" is unavailable or does not exist.`, "INVALID_PIZZA");
    }

    const recipe = pizza.ingredients || {
      "base-classic": 1,
      "sauce-tomato": 1,
      "cheese-mozzarella": 1,
    };

    for (const [inventoryId, count] of Object.entries(recipe)) {
      addRequirement(inventoryRequirements, inventoryId, Number(count) * quantity);
    }

    return {
      pizzaId: pizza.id,
      name: pizza.name,
      price: Number(pizza.price),
      quantity,
      customization: null,
    };
  });

  const subtotal = normalizedItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const deliveryFee = DELIVERY_FEE;
  const tax = Math.round(subtotal * TAX_RATE);
  const total = subtotal + deliveryFee + tax;

  return {
    normalizedItems,
    subtotal,
    deliveryFee,
    tax,
    total,
    inventoryRequirements,
  };
}
