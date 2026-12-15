import { useMemo, useState } from "react";
import { Search, SlidersHorizontal } from "lucide-react";
import { useSearchParams } from "react-router-dom";
import Navbar from "../components/layout/Navbar";
import Footer from "../components/layout/Footer";
import PizzaCard from "../components/common/PizzaCard";
import { categories } from "../data/pizzaData";
import { useApp } from "../hooks/useApp";

function Menu() {
  const { products } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();
  const [search, setSearch] = useState("");
  const [maxPrice, setMaxPrice] = useState(1200);
  const [sort, setSort] = useState("popular");
  const selectedCategory = searchParams.get("category") || "all";

  const visiblePizzas = useMemo(() => {
    const filtered = products.filter((pizza) => {
      const matchesSearch =
        pizza.name.toLowerCase().includes(search.toLowerCase()) ||
        pizza.description.toLowerCase().includes(search.toLowerCase());
      const matchesCategory = selectedCategory === "all" || pizza.category === selectedCategory;
      return matchesSearch && matchesCategory && pizza.price <= maxPrice;
    });

    return [...filtered].sort((a, b) => {
      if (sort === "price-low") return a.price - b.price;
      if (sort === "price-high") return b.price - a.price;
      if (sort === "rating") return b.rating - a.rating;
      return b.rating - a.rating;
    });
  }, [maxPrice, products, search, selectedCategory, sort]);

  const selectCategory = (category) => {
    setSearchParams(category === "all" ? {} : { category });
  };

  return (
    <div className="min-h-screen bg-[#0b0705] text-white">
      <Navbar />
      <main>
        <section className="border-b border-white/10 bg-[#110b07] py-16">
          <div className="section-shell">
            <p className="text-xs font-bold uppercase tracking-[0.28em] text-orange-500">The PizzaChamber menu</p>
            <h1 className="mt-4 font-display text-4xl font-bold sm:text-5xl">Find your perfect pizza</h1>
            <p className="mt-4 max-w-xl text-gray-400">Search, filter and sort every house favourite.</p>
          </div>
        </section>

        <section className="py-12">
          <div className="section-shell">
            <div className="glass-panel rounded-3xl p-4 sm:p-6">
              <div className="grid gap-4 lg:grid-cols-[1fr_180px_180px]">
                <label className="relative">
                  <span className="sr-only">Search pizzas</span>
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" size={18} />
                  <input
                    type="search"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Search pizzas..."
                    className="w-full rounded-full border border-white/10 bg-black/20 py-3 pl-12 pr-4 text-white outline-none focus:border-orange-500"
                  />
                </label>
                <label>
                  <span className="sr-only">Sort pizzas</span>
                  <select
                    value={sort}
                    onChange={(event) => setSort(event.target.value)}
                    className="w-full rounded-full border border-white/10 bg-[#21130c] px-4 py-3 text-white outline-none focus:border-orange-500"
                  >
                    <option value="popular">Most popular</option>
                    <option value="rating">Highest rated</option>
                    <option value="price-low">Price: low to high</option>
                    <option value="price-high">Price: high to low</option>
                  </select>
                </label>
                <label>
                  <span className="sr-only">Maximum price</span>
                  <select
                    value={maxPrice}
                    onChange={(event) => setMaxPrice(Number(event.target.value))}
                    className="w-full rounded-full border border-white/10 bg-[#21130c] px-4 py-3 text-white outline-none focus:border-orange-500"
                  >
                    <option value={1200}>Up to ₹1,200</option>
                    <option value={700}>Up to ₹700</option>
                    <option value={550}>Up to ₹550</option>
                    <option value={500}>Up to ₹500</option>
                    <option value={450}>Up to ₹450</option>
                  </select>
                </label>
              </div>

              <div className="no-scrollbar mt-5 flex gap-2 overflow-x-auto pb-1">
                <button
                  type="button"
                  onClick={() => selectCategory("all")}
                  className={`whitespace-nowrap rounded-full px-4 py-2 text-sm ${selectedCategory === "all" ? "bg-orange-600 text-white" : "border border-white/10 text-gray-400"}`}
                >
                  All pizzas
                </button>
                {categories.map((category) => (
                  <button
                    key={category.id}
                    type="button"
                    onClick={() => selectCategory(category.id)}
                    className={`whitespace-nowrap rounded-full px-4 py-2 text-sm ${selectedCategory === category.id ? "bg-orange-600 text-white" : "border border-white/10 text-gray-400"}`}
                  >
                    {category.name}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-10 flex items-center justify-between">
              <p className="text-sm text-gray-500">{visiblePizzas.length} pizzas found</p>
              <span className="flex items-center gap-2 text-xs text-gray-600"><SlidersHorizontal size={14} /> Filters apply instantly</span>
            </div>

            {visiblePizzas.length ? (
              <div className="mt-6 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {visiblePizzas.map((pizza) => <PizzaCard key={pizza.id} pizza={pizza} />)}
              </div>
            ) : (
              <div className="mt-10 rounded-3xl border border-dashed border-white/15 p-12 text-center">
                <h2 className="font-display text-2xl font-bold">No pizzas match those filters</h2>
                <p className="mt-2 text-gray-500">Try a broader search or a higher price limit.</p>
              </div>
            )}
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}

export default Menu;
