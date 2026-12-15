import { useState } from "react";
import { Eye, EyeOff, LockKeyhole, Mail } from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import AuthShell from "../../components/auth/AuthShell";
import Button from "../../components/common/Button";
import { useApp } from "../../hooks/useApp";
import { getAuthErrorMessage } from "../../services/authErrors";

function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useApp();
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(false);
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    if (
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email) ||
      form.password.length < 8
    ) {
      setError("Enter a valid email and a password of at least 8 characters.");
      return;
    }
    setError("");
    setSubmitting(true);

    try {
      await login({
        email: form.email.trim(),
        password: form.password,
        remember,
      });
      const requestedPath = location.state?.from;
      navigate(
        typeof requestedPath === "string" && requestedPath.startsWith("/")
          ? requestedPath
          : "/dashboard",
        { replace: true },
      );
    } catch (authError) {
      setError(
        getAuthErrorMessage(
          authError,
          "We could not sign you in. Please try again.",
        ),
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      title={<><span className="text-orange-500">Sign</span> In</>}
      subtitle="Welcome back to your PizzaChamber account"
      footer={
        <>
          New to PizzaChamber?{" "}
          <Link to="/register" className="font-semibold text-orange-500 hover:underline">Create an account</Link>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-4" noValidate>
        <label className="relative block">
          <span className="sr-only">Email address</span>
          <Mail size={18} className="absolute left-5 top-1/2 -translate-y-1/2 text-orange-500" />
          <input
            type="email"
            required
            autoComplete="email"
            value={form.email}
            onChange={(event) => {
              setForm({ ...form, email: event.target.value });
              setError("");
            }}
            placeholder="Email Address"
            className="w-full rounded-full border border-white/20 bg-white/[0.06] py-4 pl-12 pr-5 outline-none placeholder:text-gray-500 focus:border-orange-500"
          />
        </label>

        <label className="relative block">
          <span className="sr-only">Password</span>
          <LockKeyhole size={18} className="absolute left-5 top-1/2 -translate-y-1/2 text-orange-500" />
          <input
            type={showPassword ? "text" : "password"}
            required
            minLength={8}
            autoComplete="current-password"
            value={form.password}
            onChange={(event) => {
              setForm({ ...form, password: event.target.value });
              setError("");
            }}
            placeholder="Password"
            className="w-full rounded-full border border-white/20 bg-white/[0.06] py-4 pl-12 pr-14 outline-none placeholder:text-gray-500 focus:border-orange-500"
          />
          <button
            type="button"
            onClick={() => setShowPassword((current) => !current)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            className="absolute right-5 top-1/2 -translate-y-1/2 text-orange-400"
          >
            {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        </label>

        <div className="flex items-center justify-between text-sm">
          <label className="flex items-center gap-2 text-gray-400">
            <input
              type="checkbox"
              checked={remember}
              onChange={(event) => setRemember(event.target.checked)}
              className="accent-orange-500"
            />
            Remember me
          </label>
          <Link to="/forgot-password" className="text-orange-400 hover:underline">Forgot password?</Link>
        </div>

        {error && <p role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">{error}</p>}

        <Button
          type="submit"
          className="w-full disabled:cursor-wait disabled:opacity-70"
          aria-label={submitting ? "Signing in" : "Sign in"}
          disabled={submitting}
        >
          {submitting ? "SIGNING IN..." : "SIGN IN →"}
        </Button>
      </form>
    </AuthShell>
  );
}

export default Login;