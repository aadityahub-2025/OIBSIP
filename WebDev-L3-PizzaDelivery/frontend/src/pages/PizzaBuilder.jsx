import { lazy, Suspense, useMemo, useState } from "react";
import { Check, ChevronLeft, ChevronRight, ShoppingBag } from "lucide-react";
import { motion } from "framer-motion";
import { useSearchParams } from "react-router-dom";
import Navbar from "../components/layout/Navbar";
import Footer from "../components/layout/Footer";
import Button from "../components/common/Button";
import { builderOptions } from "../data/pizzaData";
import { useApp } from "../hooks/useApp";

const PizzaScene = lazy(() => import("../components/pizza/PizzaScene"));

const steps = ["Base", "Sauce", "Cheese", "Vegetables", "Review"];

function PizzaBuilder() {
  const { addToCart } = useApp();
  const [searchParams] = useSearchParams();
  const hasCustomOffer = searchParams.get("offer") === "custom";
  const [step, setStep] = useState(0);
  const [base, setBase] = useState(builderOptions.bases[0]);
  const [sauce, setSauce] = useState(builderOptions.sauces[0]);
  const [cheese, setCheese] = useState(builderOptions.cheeses[0]);
  const [vegetables, setVegetables] = useState([]);

  const total = useMemo(
    () =>
      base.price +
      sauce.price +
      cheese.price +
      vegetables.reduce((sum, id) => {
        const option = builderOptions.vegetables.find((item) => item.id === id);
        return sum + (option?.price || 0);
      }, 0),
    [base, cheese, sauce, vegetables],
  );
  const offerDiscount = hasCustomOffer && vegetables.length >= 4 ? 100 : 0;
  const finalTotal = Math.max(0, total - offerDiscount);

  const toggleVegetable = (id) => {
    setVegetables((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
    );
  };

  const options = step === 0 ? builderOptions.bases : step === 1 ? builderOptions.sauces : step === 2 ? builderOptions.cheeses : [];

  const selected = step === 0 ? base : step === 1 ? sauce : step === 2 ? cheese : null;
  const selectOption = step === 0 ? setBase : step === 1 ? setSauce : setCheese;

  const customId = [
    base.id,
    sauce.id,
    cheese.id,
    [...vegetables].sort().join("-") || "plain",
  ].join("__");

  const addCustomPizza = () => {
    addToCart({
      id: `custom-${customId}`,
      name: "Your Custom Pizza",
      description: `${base.name}, ${sauce.name}, ${cheese.name}${vegetables.length ? `, ${vegetables.join(", ")}` : ""}`,
      price: finalTotal,
      hasCustomOffer: hasCustomOffer && vegetables.length >= 4,
      image:
        "https://images.unsplash.com/photo-1574071318508-1cdbab80d002?auto=format&fit=crop&w=900&q=85",
      quantity: 1,
      customization: {
        baseId: base.id,
        base: base.name,
        sauceId: sauce.id,
        sauce: sauce.name,
        cheeseId: cheese.id,
        cheese: cheese.name,
        vegetableIds: [...vegetables],
        vegetables: vegetables.map(
          (id) => builderOptions.vegetables.find((item) => item.id === id)?.name || id,
        ),
      },
    });
  };

  const resetBuilder = () => {
    setStep(0);
    setBase(builderOptions.bases[0]);
    setSauce(builderOptions.sauces[0]);
    setCheese(builderOptions.cheeses[0]);
    setVegetables([]);
  };

  return (
    <div className="min-h-screen bg-[#0b0705] text-white">
      <Navbar />
      <main className="py-12">
        <div className="section-shell">
          <div className="mb-8">
            <p className="text-xs font-bold uppercase tracking-[0.28em] text-orange-500">Pizza builder</p>
            <h1 className="mt-3 font-display text-4xl font-bold sm:text-5xl">Create your masterpiece</h1>
            {hasCustomOffer && (
              <p className="mt-3 inline-flex rounded-full border border-orange-500/30 bg-orange-500/10 px-4 py-2 text-sm text-orange-300">
                Custom offer applied: save ₹100 when you add four or more toppings.
              </p>
            )}
          </div>

          <div className="no-scrollbar mb-8 flex gap-2 overflow-x-auto">
            {steps.map((label, index) => (
              <button
                key={label}
                type="button"
                onClick={() => setStep(index)}
                className={`flex min-w-max items-center gap-2 rounded-full px-4 py-2 text-sm ${
                  index === step
                    ? "bg-orange-600 text-white"
                    : index < step
                      ? "border border-orange-500/30 text-orange-400"
                      : "border border-white/10 text-gray-500"
                }`}
              >
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-black/20 text-xs">
                  {index < step ? <Check size={12} /> : index + 1}
                </span>
                {label}
              </button>
            ))}
          </div>

          <div className="grid gap-8 lg:grid-cols-[1.05fr_0.95fr]">
            <div>
              <Suspense
                fallback={
                  <div
                    className="h-[320px] animate-pulse rounded-3xl bg-[#21130c] sm:h-[420px]"
                    role="status"
                    aria-label="Loading pizza preview"
                  />
                }
              >
                <PizzaScene vegetables={vegetables} cheese={cheese.id} />
              </Suspense>
              <p className="mt-3 text-center text-xs text-gray-600">Interactive 3D preview · drag to explore</p>
            </div>

            <motion.section
              key={step}
              initial={{ opacity: 0, x: 18 }}
              animate={{ opacity: 1, x: 0 }}
              className="glass-panel rounded-3xl p-5 sm:p-7"
            >
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs uppercase tracking-[0.2em] text-orange-500">Step {step + 1} of 5</p>
                  <h2 className="mt-2 font-display text-2xl font-bold">{steps[step]}</h2>
                </div>
                <span className="text-xl font-bold text-orange-400">₹{finalTotal}</span>
              </div>

              {step < 3 && (
                <div className="mt-6 grid gap-3">
                  {options.map((option) => (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => selectOption(option)}
                      className={`flex items-center justify-between rounded-2xl border p-4 text-left ${
                        selected.id === option.id
                          ? "border-orange-500 bg-orange-500/10"
                          : "border-white/10 bg-black/10 hover:border-white/25"
                      }`}
                    >
                      <span>
                        <strong className="block text-sm">{option.name}</strong>
                        <span className="mt-1 block text-xs text-gray-500">+₹{option.price}</span>
                      </span>
                      {selected.id === option.id && <Check size={18} className="text-orange-500" />}
                    </button>
                  ))}
                </div>
              )}

              {step === 3 && (
                <div className="mt-6 grid gap-3 sm:grid-cols-2">
                  {builderOptions.vegetables.map((option) => (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => toggleVegetable(option.id)}
                      className={`flex items-center justify-between rounded-2xl border p-4 text-left ${
                        vegetables.includes(option.id)
                          ? "border-orange-500 bg-orange-500/10"
                          : "border-white/10 bg-black/10"
                      }`}
                    >
                      <span>
                        <strong className="block text-sm">{option.name}</strong>
                        <span className="mt-1 block text-xs text-gray-500">+₹{option.price}</span>
                      </span>
                      {vegetables.includes(option.id) && <Check size={18} className="text-orange-500" />}
                    </button>
                  ))}
                </div>
              )}

              {step === 4 && (
                <div className="mt-6 space-y-4 text-sm">
                  {[
                    ["Base", base.name],
                    ["Sauce", sauce.name],
                    ["Cheese", cheese.name],
                    [
                      "Vegetables",
                      vegetables.length
                        ? vegetables
                            .map(
                              (id) =>
                                builderOptions.vegetables.find((item) => item.id === id)?.name ||
                                id,
                            )
                            .join(", ")
                        : "None",
                    ],
                  ].map(([label, value]) => (
                    <div key={label} className="flex justify-between gap-5 border-b border-white/10 pb-3">
                      <span className="text-gray-500">{label}</span>
                      <strong className="text-right text-gray-200">{value}</strong>
                    </div>
                  ))}
                  <div className="flex justify-between text-lg">
                    <span>Total</span>
                    <strong className="text-orange-400">₹{finalTotal}</strong>
                  </div>
                  {offerDiscount > 0 && (
                    <div className="flex justify-between text-sm text-green-400">
                      <span>Custom offer discount</span>
                      <strong>-₹{offerDiscount}</strong>
                    </div>
                  )}
                  <Button type="button" onClick={addCustomPizza} className="w-full">
                    <ShoppingBag size={18} />
                    Add custom pizza
                  </Button>
                  <Button type="button" variant="secondary" onClick={resetBuilder} className="w-full">
                    Start over
                  </Button>
                </div>
              )}

              <div className="mt-8 flex justify-between">
                <Button
                  type="button"
                  variant="secondary"
                  disabled={step === 0}
                  onClick={() => setStep((current) => Math.max(0, current - 1))}
                  className="disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronLeft size={17} />
                  Back
                </Button>
                {step < 4 && (
                  <Button type="button" onClick={() => setStep((current) => current + 1)}>
                    Continue
                    <ChevronRight size={17} />
                  </Button>
                )}
              </div>
            </motion.section>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}

export default PizzaBuilder;
