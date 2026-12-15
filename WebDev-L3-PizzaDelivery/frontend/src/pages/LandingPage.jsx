
import { lazy, Suspense, useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Award, Clock3, Leaf, ShieldCheck, Star } from "lucide-react";
import Navbar from "../components/layout/Navbar";
import Footer from "../components/layout/Footer";
import CategorySection from "../components/pizza/CategorySection";
import FeaturedPizzas from "../components/pizza/FeaturedPizzas";
import PizzaBuilderPromo from "../components/pizza/PizzaBuilderPromo";
import Button from "../components/common/Button";
import SectionTitle from "../components/common/SectionTitle";
import { offers } from "../data/pizzaData";

const Hero3D = lazy(() => import("../components/pizza/Hero3D"));

const reasons = [
  { icon: Leaf, title: "Fresh ingredients", text: "Prepared daily with carefully sourced produce." },
  { icon: Clock3, title: "Fast delivery", text: "Hot, fresh and on time with live updates." },
  { icon: Award, title: "Made your way", text: "A flexible builder for every taste and diet." },
  { icon: ShieldCheck, title: "Quality guaranteed", text: "Every pizza is checked before it leaves our kitchen." },
];

const testimonials = [
  { quote: "The crust has the perfect chew and the toppings taste incredibly fresh.", name: "Maya R.", role: "Verified customer" },
  { quote: "The builder makes it easy to create exactly what we want for family night.", name: "Arjun K.", role: "PizzaChamber regular" },
  { quote: "Premium presentation, quick delivery and a genuinely memorable pizza.", name: "Sara D.", role: "Verified customer" },
];

function LandingPage() {
  const [email, setEmail] = useState("");
  const [newsletterStatus, setNewsletterStatus] = useState("idle");
  const [newsletterError, setNewsletterError] = useState("");
  const [newsletterSubscriptions, setNewsletterSubscriptions] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("pizzachamber-newsletter") || "[]");
    } catch {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem(
      "pizzachamber-newsletter",
      JSON.stringify(newsletterSubscriptions),
    );
  }, [newsletterSubscriptions]);

  return (
    <div className="min-h-screen bg-[#0b0705] text-white">
      <Navbar transparent />
      <Suspense
        fallback={
          <div className="min-h-[calc(100vh-76px)] bg-[url('/images/hero-pizza.png')] bg-cover bg-center" />
        }
      >
        <Hero3D />
      </Suspense>
      <CategorySection />
      <FeaturedPizzas />

      <section className="bg-[#110b07] py-20">
        <div className="section-shell">
          <SectionTitle eyebrow="Special offers" title="More flavour, better value" description="Limited-time meal deals crafted for your next pizza night." />
          <div className="mt-12 grid gap-6 md:grid-cols-2">
            {offers.map((offer, index) => (
              <motion.article
                key={offer.id}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
                className={`relative overflow-hidden rounded-3xl bg-gradient-to-br ${offer.accent} p-8`}
              >
                <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-bold tracking-wider">{offer.discount}</span>
                <h3 className="mt-6 font-display text-3xl font-bold">{offer.title}</h3>
                <p className="mt-3 max-w-sm text-gray-200">{offer.description}</p>
                <Button to={offer.to} variant="secondary" className="mt-7">
                  {offer.id === "custom" ? "Build with offer" : "Explore combo"}
                </Button>
              </motion.article>
            ))}
          </div>
        </div>
      </section>

      <PizzaBuilderPromo />

      <section className="bg-[#0b0705] py-20" id="about">
        <div className="section-shell">
          <SectionTitle eyebrow="Why PizzaChamber" title="Crafted with care, delivered with pride" description="The details matter—from the dough we shape to the way we bring your order to your door." />
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {reasons.map(({ icon: Icon, title, text }) => (
              <article key={title} className="rounded-2xl border border-white/10 bg-[#21130c] p-6">
                <Icon className="text-orange-500" size={28} />
                <h3 className="mt-5 font-semibold text-white">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-gray-500">{text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-[#110b07] py-20">
        <div className="section-shell">
          <SectionTitle eyebrow="Loved by pizza people" title="What our customers say" />
          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {testimonials.map((testimonial) => (
              <article key={testimonial.name} className="rounded-3xl border border-white/10 bg-[#21130c] p-6">
                <div className="flex gap-1 text-amber-400">
                  {[1, 2, 3, 4, 5].map((star) => <Star key={star} size={16} fill="currentColor" />)}
                </div>
                <blockquote className="mt-5 leading-relaxed text-gray-300">“{testimonial.quote}”</blockquote>
                <p className="mt-5 font-semibold text-white">{testimonial.name}</p>
                <p className="text-xs text-gray-500">{testimonial.role}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-[#0b0705] py-20">
        <div className="section-shell rounded-[2rem] border border-orange-500/20 bg-gradient-to-r from-[#21130c] to-[#160e0a] px-6 py-12 text-center md:px-12">
          <SectionTitle eyebrow="Pizza notes" title="Fresh offers in your inbox" description="Get weekly deals, new menu drops and members-only rewards." />
          {newsletterStatus === "success" ? (
            <div role="status" className="mt-8">
              <p className="font-semibold text-orange-400">You&apos;re on the list.</p>
              <p className="mt-2 text-sm text-gray-500">
                Your demo subscription for <strong>{email}</strong> was saved locally.
              </p>
              <button
                type="button"
                onClick={() => {
                  setNewsletterStatus("idle");
                  setEmail("");
                }}
                className="mt-4 text-sm text-orange-400 hover:underline"
              >
                Subscribe another email
              </button>
            </div>
          ) : (
            <form
              className="mx-auto mt-8 flex max-w-xl flex-col gap-3 sm:flex-row"
              onSubmit={(event) => {
                event.preventDefault();
                const normalizedEmail = email.trim().toLowerCase();
                if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
                  setNewsletterError("Enter a valid email address.");
                  return;
                }
                setNewsletterError("");
                setNewsletterStatus("loading");
                window.setTimeout(() => {
                  setEmail(normalizedEmail);
                  setNewsletterSubscriptions((current) =>
                    current.includes(normalizedEmail)
                      ? current
                      : [...current, normalizedEmail],
                  );
                  setNewsletterStatus("success");
                }, 650);
              }}
            >
              <label htmlFor="newsletter-email" className="sr-only">Email address</label>
              <input
                id="newsletter-email"
                type="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@example.com"
                className="min-w-0 flex-1 rounded-full border border-white/15 bg-black/20 px-5 py-3 text-white outline-none placeholder:text-gray-600 focus:border-orange-500"
              />
              <Button
                type="submit"
                disabled={newsletterStatus === "loading"}
                className="disabled:cursor-wait disabled:opacity-70"
              >
                {newsletterStatus === "loading" ? "Subscribing..." : "Subscribe"}
              </Button>
            </form>
          )}
          {newsletterError && (
            <p role="alert" className="mt-4 text-sm text-red-300">
              {newsletterError}
            </p>
          )}
        </div>
      </section>
      <Footer />
    </div>
  );
}

export default LandingPage;
