import { ArrowRight } from "lucide-react";
import { useApp } from "../../hooks/useApp";
import Button from "../common/Button";
import PizzaCard from "../common/PizzaCard";
import SectionTitle from "../common/SectionTitle";

function FeaturedPizzas() {
  const { products } = useApp();

  return (
    <section className="bg-[#0b0705] py-20" id="menu">
      <div className="section-shell">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <SectionTitle
            eyebrow="Customer favourites"
            title="Featured pizzas"
            description="House favourites, crafted with premium ingredients and baked for maximum flavour."
            align="left"
          />
          <Button to="/menu" variant="secondary" className="self-start md:self-auto">
            View full menu
            <ArrowRight size={17} />
          </Button>
        </div>
        <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {products.slice(0, 3).map((pizza) => (
            <PizzaCard key={pizza.id} pizza={pizza} />
          ))}
        </div>
      </div>
    </section>
  );
}

export default FeaturedPizzas;