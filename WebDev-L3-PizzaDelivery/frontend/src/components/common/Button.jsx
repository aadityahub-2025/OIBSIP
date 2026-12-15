import { Link } from "react-router-dom";

const styles = {
  primary:
    "bg-gradient-to-r from-orange-500 to-orange-600 text-white shadow-lg shadow-orange-950/30 hover:from-orange-400 hover:to-orange-600",
  secondary:
    "border border-white/20 bg-white/[0.04] text-white hover:border-orange-500 hover:bg-orange-500/10",
  ghost: "text-gray-300 hover:text-orange-400",
};

function Button({ children, to, variant = "primary", className = "", ...props }) {
  const classes = `inline-flex items-center justify-center gap-2 rounded-full px-6 py-3 font-semibold ${styles[variant]} ${className}`;

  if (to) {
    return (
      <Link to={to} className={classes} {...props}>
        {children}
      </Link>
    );
  }

  return (
    <button className={classes} {...props}>
      {children}
    </button>
  );
}

export default Button;