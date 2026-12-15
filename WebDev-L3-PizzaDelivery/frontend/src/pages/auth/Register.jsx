
import { useState } from "react";
import { motion } from "framer-motion";
import { Link, useNavigate } from "react-router-dom";
import { useApp } from "../../hooks/useApp";
import Navbar from "../../components/layout/Navbar";
import { getAuthErrorMessage } from "../../services/authErrors";

import {
  UserRound,
  Mail,
  LockKeyhole,
  Eye,
  EyeOff,
} from "lucide-react";

function Register() {
  const navigate = useNavigate();
  const { register } = useApp();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    password: "",
    confirmPassword: "",
  });

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (formData.fullName.trim().length < 2) {
      setError("Please enter your full name.");
      return;
    }

    if (formData.password.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setError("");
    setSubmitting(true);

    try {
      await register({
        fullName: formData.fullName.trim(),
        email: formData.email.trim(),
        password: formData.password,
      });
      navigate("/dashboard");
    } catch (authError) {
      setError(
        getAuthErrorMessage(
          authError,
          "We could not create your account. Please try again.",
        ),
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0b0705] text-white overflow-hidden">

      <Navbar />

      {/* Main Section */}
      <main className="relative min-h-[calc(100vh-75px)] flex items-center justify-center px-5 py-12">

        {/* Same Pizza Background */}
        <div className="absolute inset-0 overflow-hidden">
          <motion.img
            src="/images/hero-pizza.png"
            alt="Freshly baked pizza"
            initial={{ scale: 1.08 }}
            animate={{ scale: 1 }}
            transition={{ duration: 1.8 }}
            className="w-full h-full object-cover object-center"
          />

          <div className="absolute inset-0 bg-gradient-to-r from-black/85 via-black/65 to-black/60" />
          <div className="absolute inset-0 bg-black/20" />
        </div>

        {/* Signup Card */}
        <motion.section
          initial={{ opacity: 0, y: 35, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.7, ease: "easeOut" }}
          className="relative z-10 w-full max-w-md"
        >
          <motion.div
            whileHover={{
              boxShadow: "0 0 55px rgba(249,115,22,0.30)",
            }}
            className="bg-[#160e0a]/90 backdrop-blur-xl border border-orange-500/60 rounded-3xl p-6 sm:p-8 md:p-10 shadow-[0_0_45px_rgba(249,115,22,0.25)]"
          >

            {/* Heading */}
            <div className="text-center mb-8">
              <h1 className="text-4xl md:text-5xl font-serif font-bold">
                Sign <span className="text-orange-500">Up</span>
              </h1>

              <p className="text-gray-400 mt-3 text-sm">
                Create your PizzaChamber account
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">

              {/* Full Name */}
              <div className="relative">
                <UserRound
                  size={18}
                  className="absolute left-5 top-1/2 -translate-y-1/2 text-orange-500"
                />

                <input
                  type="text"
                  name="fullName"
                  placeholder="Full Name"
                  value={formData.fullName}
                  onChange={handleChange}
                  required
                  autoComplete="name"
                  className="w-full bg-white/[0.06] border border-white/20 rounded-full pl-12 pr-6 py-4 outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500 transition placeholder-gray-400"
                />
              </div>

              {/* Email */}
              <div className="relative">
                <Mail
                  size={18}
                  className="absolute left-5 top-1/2 -translate-y-1/2 text-orange-500"
                />

                <input
                  type="email"
                  name="email"
                  placeholder="Email Address"
                  value={formData.email}
                  onChange={handleChange}
                  required
                  autoComplete="email"
                  className="w-full bg-white/[0.06] border border-white/20 rounded-full pl-12 pr-6 py-4 outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500 transition placeholder-gray-400"
                />
              </div>

              {/* Password */}
              <div className="relative">
                <LockKeyhole
                  size={18}
                  className="absolute left-5 top-1/2 -translate-y-1/2 text-orange-500"
                />

                <input
                  type={showPassword ? "text" : "password"}
                  name="password"
                  placeholder="Password"
                  value={formData.password}
                  onChange={handleChange}
                  required
                  minLength={8}
                  autoComplete="new-password"
                  className="w-full bg-white/[0.06] border border-white/20 rounded-full pl-12 pr-14 py-4 outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500 transition placeholder-gray-400"
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-5 top-1/2 -translate-y-1/2 text-orange-400"
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>

              {/* Confirm Password */}
              <div className="relative">
                <LockKeyhole
                  size={18}
                  className="absolute left-5 top-1/2 -translate-y-1/2 text-orange-500"
                />

                <input
                  type={showConfirmPassword ? "text" : "password"}
                  name="confirmPassword"
                  placeholder="Confirm Password"
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  required
                  minLength={8}
                  autoComplete="new-password"
                  className="w-full bg-white/[0.06] border border-white/20 rounded-full pl-12 pr-14 py-4 outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500 transition placeholder-gray-400"
                />

                <button
                  type="button"
                  onClick={() =>
                    setShowConfirmPassword(!showConfirmPassword)
                  }
                  className="absolute right-5 top-1/2 -translate-y-1/2 text-orange-400"
                  aria-label="Toggle confirm password visibility"
                >
                  {showConfirmPassword ? (
                    <EyeOff size={18} />
                  ) : (
                    <Eye size={18} />
                  )}
                </button>
              </div>

              {error && (
                <p role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
                  {error}
                </p>
              )}

              {/* Submit */}
              <motion.button
                type="submit"
                disabled={submitting}
                aria-label={submitting ? "Creating account" : "Create account"}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.97 }}
                className="w-full bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 rounded-full py-4 text-base font-bold tracking-wide shadow-lg shadow-orange-500/20 transition mt-3 disabled:cursor-wait disabled:opacity-70"
              >
                {submitting ? "CREATING ACCOUNT..." : "SIGN UP →"}
              </motion.button>

            </form>

            {/* Login Link */}
            <p className="text-center text-gray-400 text-sm mt-7">
              Already have an account?{" "}
              <Link
                to="/login"
                className="text-orange-500 font-semibold hover:underline"
              >
                Sign In
              </Link>
            </p>

          </motion.div>
        </motion.section>

      </main>
    </div>
  );
}

export default Register;
