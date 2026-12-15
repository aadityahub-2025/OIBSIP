import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2 } from "lucide-react";
import { useApp } from "../../hooks/useApp";

function Toast() {
  const { toast } = useApp();

  return (
    <AnimatePresence>
      {toast && (
        <motion.div
          key={toast.id}
          initial={{ opacity: 0, y: 20, x: "-50%" }}
          animate={{ opacity: 1, y: 0, x: "-50%" }}
          exit={{ opacity: 0, y: 12, x: "-50%" }}
          role="status"
          aria-live="polite"
          aria-atomic="true"
          className="fixed bottom-6 left-1/2 z-[100] flex items-center gap-3 rounded-full border border-orange-500/30 bg-[#21130c] px-5 py-3 text-sm text-white shadow-2xl"
        >
          <CheckCircle2 size={18} className="text-orange-500" />
          {toast.message}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default Toast;
