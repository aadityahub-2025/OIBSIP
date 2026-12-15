import { Link } from "react-router-dom";

function Footer() {
  return (
    <footer className="border-t border-white/10 bg-[#080504]">
      <div className="section-shell grid gap-10 py-12 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <Link to="/" className="font-display text-2xl font-bold">
            Pizza<span className="text-orange-500">Chamber</span> 🍕
          </Link>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-gray-500">
            Premium pizzas, handcrafted with fresh ingredients and delivered with care.
          </p>
        </div>
        <div>
          <h2 className="font-semibold text-white">Explore</h2>
          <div className="mt-4 flex flex-col gap-3 text-sm text-gray-500">
            <Link to="/menu" className="hover:text-orange-400">Menu</Link>
            <Link to="/build-pizza" className="hover:text-orange-400">Build your pizza</Link>
            <Link to="/dashboard" className="hover:text-orange-400">My account</Link>
          </div>
        </div>
        <div>
          <h2 className="font-semibold text-white">Support</h2>
          <div className="mt-4 flex flex-col gap-3 text-sm text-gray-500">
            <Link to="/forgot-password" className="hover:text-orange-400">Forgot password</Link>
            <Link to="/checkout" className="hover:text-orange-400">Checkout</Link>
            <Link to="/admin" className="hover:text-orange-400">Admin portal</Link>
          </div>
        </div>
      </div>
      <div className="border-t border-white/5 py-5 text-center text-xs text-gray-600">
        © 2026 PizzaChamber. Handcrafted pizzas, live tracking &amp; secure checkout.
      </div>
    </footer>
  );
}

export default Footer;
