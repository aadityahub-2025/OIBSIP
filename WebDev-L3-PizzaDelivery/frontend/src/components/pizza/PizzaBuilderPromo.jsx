import { ArrowRight, CheckCircle2 } from "lucide-react";
import { motion } from "framer-motion";
import Button from "../common/Button";

function PizzaBuilderPromo() {
  return (
    <section className="bg-[#110b07] py-20" id="builder">
      <div className="section-shell grid items-center gap-12 lg:grid-cols-2">
        <motion.div
          initial={{ opacity: 0, x: -30 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true }}
        >
          <p className="mb-3 text-xs font-bold uppercase tracking-[0.28em] text-orange-500">
            Your pizza, your rules
          </p>
          <h2 className="font-display text-4xl font-bold leading-tight md:text-5xl">
            Build a pizza that&apos;s <span className="text-orange-500">uniquely yours</span>
          </h2>
          <p className="mt-5 max-w-xl leading-relaxed text-gray-400">
            Choose your base, sauce, cheese and vegetables. See every change in a live 3D preview and know your exact price before adding it to the cart.
          </p>
          <ul className="mt-7 grid gap-3 text-sm text-gray-300 sm:grid-cols-2">
            {["5 handcrafted bases", "5 signature sauces", "4 cheese options", "8 fresh vegetables"].map((item) => (
              <li key={item} className="flex items-center gap-2">
                <CheckCircle2 size={17} className="text-orange-500" />
                {item}
              </li>
            ))}
          </ul>
          <Button to="/build-pizza" className="mt-8">
            Start building
            <ArrowRight size={17} />
          </Button>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.94 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true }}
          className="relative overflow-hidden rounded-[2rem] border border-orange-500/20 bg-[#21130c] p-8"
        >
          <div className="absolute -right-20 -top-20 h-64 w-64 rounded-full bg-orange-500/15 blur-3xl" />
          <div className="relative mx-auto aspect-square max-w-sm rounded-full border-[22px] border-amber-700 bg-[#d66b22] shadow-[0_30px_80px_rgba(249,115,22,0.25)]">
            <div className="absolute inset-[14%] rounded-full bg-[#efc870] shadow-inner" />
            <div className="absolute left-[23%] top-[27%] h-12 w-12 rounded-full bg-red-700" />
            <div className="absolute right-[24%] top-[22%] h-10 w-10 rounded-full bg-red-700" />
            <div className="absolute bottom-[24%] left-[34%] h-11 w-11 rounded-full bg-red-700" />
            <div className="absolute bottom-[28%] right-[20%] h-9 w-9 rounded-full bg-green-700" />
            <div className="absolute left-[22%] bottom-[20%] h-8 w-8 rounded-full bg-green-700" />
          </div>
        </motion.div>
      </div>
    </section>
  );
}

export default PizzaBuilderPromo;