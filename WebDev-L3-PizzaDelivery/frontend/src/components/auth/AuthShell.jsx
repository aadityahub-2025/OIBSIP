import { motion } from "framer-motion";
import Navbar from "../layout/Navbar";

function AuthShell({ children, title, subtitle, footer }) {
  return (
    <div className="min-h-screen overflow-hidden bg-[#0b0705] text-white">
      <Navbar />

      <main className="relative flex min-h-[calc(100vh-74px)] items-center justify-center px-5 py-12">
        <div className="absolute inset-0">
          <img src="/images/hero-pizza.png" alt="" className="h-full w-full object-cover object-center" />
          <div className="absolute inset-0 bg-gradient-to-r from-black/90 via-black/70 to-black/55" />
          <div className="absolute inset-0 bg-black/20" />
        </div>

        <motion.section
          initial={{ opacity: 0, y: 28, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          className="relative z-10 w-full max-w-md"
        >
          <div className="glass-panel rounded-3xl border-orange-500/50 p-6 sm:p-8">
            <div className="mb-8 text-center">
              <h1 className="font-display text-4xl font-bold">{title}</h1>
              <p className="mt-3 text-sm text-gray-400">{subtitle}</p>
            </div>
            {children}
            {footer && <div className="mt-7 text-center text-sm text-gray-400">{footer}</div>}
          </div>
        </motion.section>
      </main>
    </div>
  );
}

export default AuthShell;
