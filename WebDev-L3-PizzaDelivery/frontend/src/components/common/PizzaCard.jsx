import { useState } from "react";
import { Heart, Minus, Plus, ShoppingBag, Star, X } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { useApp } from "../../hooks/useApp";
import { useModalAccessibility } from "../../hooks/useModalAccessibility";
import Button from "./Button";

function PizzaCard({ pizza, compact = false }) {
  const { addToCart, favorites, toggleFavorite } = useApp();
  const isFavorite = favorites.includes(pizza.id);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [detailQuantity, setDetailQuantity] = useState(1);
  const modalRef = useModalAccessibility(detailsOpen, () => setDetailsOpen(false));

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      whileHover={{ y: -6 }}
      className="group overflow-hidden rounded-3xl border border-white/10 bg-[#21130c] shadow-xl shadow-black/20"
    >
      <div className={`relative overflow-hidden ${compact ? "h-44" : "h-56"}`}>
        <img
          src={pizza.image}
          alt={pizza.name}
          loading="lazy"
          className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#21130c] via-transparent to-black/20" />
        <button
          type="button"
          onClick={() => toggleFavorite(pizza.id)}
          aria-label={isFavorite ? `Remove ${pizza.name} from favorites` : `Add ${pizza.name} to favorites`}
          className="absolute right-4 top-4 rounded-full border border-white/15 bg-black/50 p-2 text-white backdrop-blur"
        >
          <Heart size={18} fill={isFavorite ? "#ff6900" : "none"} className={isFavorite ? "text-orange-500" : ""} />
        </button>
        <div className="absolute bottom-4 left-4 flex gap-2">
          {pizza.tags.slice(0, 2).map((tag) => (
            <span key={tag} className="rounded-full bg-black/65 px-3 py-1 text-xs text-gray-200 backdrop-blur">
              {tag}
            </span>
          ))}
        </div>
      </div>

      <div className="p-5">
        <div className="flex items-start justify-between gap-4">
          <h3 className="font-display text-xl font-bold text-white">{pizza.name}</h3>
          <span className="flex items-center gap-1 text-sm text-amber-300">
            <Star size={15} fill="currentColor" />
            {pizza.rating}
          </span>
        </div>
        <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-gray-400">{pizza.description}</p>
        <div className="mt-5 flex items-center justify-between gap-3">
          <span className="text-xl font-bold text-orange-400">₹{pizza.price}</span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setDetailsOpen(true)}
              className="rounded-full border border-white/15 px-3 py-2 text-xs text-gray-300 hover:border-orange-500"
            >
              Details
            </button>
            <Button type="button" onClick={() => addToCart(pizza)} className="px-4 py-2 text-sm">
              <ShoppingBag size={16} />
              Add
            </Button>
          </div>
        </div>
      </div>

      <AnimatePresence>
        {detailsOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[90] flex items-center justify-center bg-black/75 p-5 backdrop-blur-sm"
            role="dialog"
            aria-modal="true"
            aria-label={`${pizza.name} details`}
            onClick={() => setDetailsOpen(false)}
          >
            <motion.div
              ref={modalRef}
              tabIndex={-1}
              initial={{ opacity: 0, scale: 0.96, y: 18 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96 }}
              onClick={(event) => event.stopPropagation()}
              className="w-full max-w-lg overflow-hidden rounded-3xl border border-orange-500/20 bg-[#21130c]"
            >
              <div className="relative h-56">
                <img src={pizza.image} alt={pizza.name} className="h-full w-full object-cover" />
                <button
                  type="button"
                  aria-label="Close details"
                  onClick={() => setDetailsOpen(false)}
                  className="absolute right-4 top-4 rounded-full bg-black/60 p-2"
                >
                  <X size={18} />
                </button>
              </div>
              <div className="p-6">
                <div className="flex items-start justify-between gap-4">
                  <h2 className="font-display text-3xl font-bold">{pizza.name}</h2>
                  <span className="flex items-center gap-1 text-amber-300"><Star size={16} fill="currentColor" />{pizza.rating}</span>
                </div>
                <p className="mt-4 leading-relaxed text-gray-400">{pizza.description}</p>
                <div className="mt-5 flex flex-wrap gap-2">
                  {pizza.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full border border-orange-500/20 bg-orange-500/10 px-3 py-1 text-xs text-orange-300"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
                <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
                  <strong className="text-2xl text-orange-400">₹{pizza.price}</strong>
                  <div className="flex items-center gap-3">
                    <div className="flex items-center rounded-full border border-white/15">
                      <button
                        type="button"
                        aria-label={`Decrease ${pizza.name} detail quantity`}
                        onClick={() =>
                          setDetailQuantity((current) => Math.max(1, current - 1))
                        }
                        className="p-2 text-gray-300 hover:text-orange-400"
                      >
                        <Minus size={16} />
                      </button>
                      <span className="min-w-8 text-center text-sm">{detailQuantity}</span>
                      <button
                        type="button"
                        aria-label={`Increase ${pizza.name} detail quantity`}
                        onClick={() => setDetailQuantity((current) => current + 1)}
                        className="p-2 text-gray-300 hover:text-orange-400"
                      >
                        <Plus size={16} />
                      </button>
                    </div>
                    <Button
                      type="button"
                      onClick={() => {
                        for (let count = 0; count < detailQuantity; count += 1) {
                          addToCart(pizza);
                        }
                        setDetailsOpen(false);
                        setDetailQuantity(1);
                      }}
                    >
                      <ShoppingBag size={17} />
                      Add {detailQuantity > 1 ? `${detailQuantity} to cart` : "to cart"}
                    </Button>
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.article>
  );
}

export default PizzaCard;
