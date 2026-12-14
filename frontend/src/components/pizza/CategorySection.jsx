import {
  Cheese,
  Drumstick,
  Flame,
  Leaf,
  Sparkles,
  Utensils,
} from "lucide-react";
import { motion } from "framer-motion";
import { categories } from "../../data/pizzaData";
import SectionTitle from "../common/SectionTitle";

const icons = { Leaf, Drumstick, Cheese, Sparkles, Flame, Utensils };

function CategorySection() {
  return (
    <section className="bg-[#110b07] py-20" id="categories">
      <div className="section-shell">
        <SectionTitle
          eyebrow="Explore our menu"
          title="A pizza for every craving"
          description="From garden-fresh classics to bold signature creations, choose the flavour that fits your moment."
        />
        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((category, index) => {
            const Icon = icons[category.icon];
            return (
              <motion.a
                key={category.id}
                href={`/menu?category=${category.id}`}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.05 }}
                whileHover={{ y: -5 }}
                className="group flex items-center gap-4 rounded-2xl border border-white/10 bg-[#21130c] p-5 hover:border-orange-500/40"
              >
                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-orange-500/10 text-orange-500 group-hover:bg-orange-500 group-hover:text-white">
                  <Icon size={22} />
                </span>
                <span>
                  <strong className="block text-white">{category.name}</strong>
                  <span className="mt-1 block text-sm text-gray-500">{category.description}</span>
                </span>
              </motion.a>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export default CategorySection;