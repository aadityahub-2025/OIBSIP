import { useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { Menu, ShoppingBag, UserRound, X } from "lucide-react";
import { motion } from "framer-motion";
import { useApp } from "../../hooks/useApp";

const links = [
  { label: "Home", to: "/" },
  { label: "Menu", to: "/menu" },
  { label: "Build Pizza", to: "/build-pizza" },
  { label: "About", to: "/#about" },
];

function Navbar({ transparent = false }) {
  const [open, setOpen] = useState(false);
  const { cartCount, user } = useApp();

  return (
    <motion.header
      initial={{ y: -20, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      className={`sticky top-0 z-50 border-b border-white/10 ${
        transparent ? "bg-[#0b0705]/75 backdrop-blur-xl" : "bg-[#0b0705]/95 backdrop-blur-xl"
      }`}
    >
      <nav className="section-shell flex h-[76px] items-center justify-between" aria-label="Main navigation">
        <Link to="/" className="flex items-center gap-2 font-display text-xl font-bold sm:text-2xl">
          Pizza<span className="text-orange-500">Chamber</span>
          <span aria-hidden="true">🍕</span>
        </Link>

        <div className="hidden items-center gap-7 lg:flex">
          {links.map((link) => (
            <NavLink
              key={link.label}
              to={link.to}
              className={({ isActive }) =>
                `text-sm ${isActive ? "text-orange-400" : "text-gray-300 hover:text-white"}`
              }
            >
              {link.label}
            </NavLink>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <Link
            to="/cart"
            aria-label={`Shopping cart with ${cartCount} items`}
            className="relative rounded-full p-2.5 text-gray-200 hover:bg-white/5 hover:text-orange-400"
          >
            <ShoppingBag size={20} />
            {cartCount > 0 && (
              <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-orange-500 px-1 text-[10px] font-bold">
                {cartCount}
              </span>
            )}
          </Link>
          <Link
            to={user ? "/dashboard" : "/login"}
            aria-label={user ? "Open customer dashboard" : "Sign in"}
            className="hidden rounded-full border border-orange-500/60 px-4 py-2 text-sm text-orange-400 hover:bg-orange-500/10 sm:inline-flex"
          >
            {user ? <UserRound size={17} /> : "Sign In"}
          </Link>
          {!user && (
            <Link
              to="/register"
              className="hidden rounded-full bg-orange-600 px-4 py-2 text-sm font-semibold hover:bg-orange-500 sm:inline-flex"
            >
              Sign Up
            </Link>
          )}
          <button
            type="button"
            onClick={() => setOpen((current) => !current)}
            aria-expanded={open}
            aria-label="Toggle navigation"
            className="rounded-full p-2.5 text-white lg:hidden"
          >
            {open ? <X /> : <Menu />}
          </button>
        </div>
      </nav>

      {open && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: "auto" }}
          className="border-t border-white/10 bg-[#0b0705] px-4 py-5 lg:hidden"
        >
          <div className="section-shell flex flex-col gap-2">
            {links.map((link) => (
              <Link
                key={link.label}
                to={link.to}
                onClick={() => setOpen(false)}
                className="rounded-xl px-4 py-3 text-gray-200 hover:bg-white/5"
              >
                {link.label}
              </Link>
            ))}
            <div className="mt-2 grid grid-cols-2 gap-3">
              <Link to={user ? "/dashboard" : "/login"} onClick={() => setOpen(false)} className="rounded-full border border-orange-500 px-4 py-3 text-center text-orange-400">
                {user ? "Dashboard" : "Sign In"}
              </Link>
              {!user && (
                <Link to="/register" onClick={() => setOpen(false)} className="rounded-full bg-orange-600 px-4 py-3 text-center font-semibold">
                  Sign Up
                </Link>
              )}
            </div>
          </div>
        </motion.div>
      )}
    </motion.header>
  );
}

export default Navbar;
