import { useState } from "react";
import { CheckCircle2, CreditCard, MailWarning, MapPin, ShieldCheck } from "lucide-react";
import { Link, Navigate, useLocation } from "react-router-dom";
import Navbar from "../components/layout/Navbar";
import Footer from "../components/layout/Footer";
import Button from "../components/common/Button";
import { useApp } from "../hooks/useApp";
import { openRazorpayCheckout } from "../services/razorpay";

function Checkout() {
  const location = useLocation();
  const {
    cart,
    cartSubtotal,
    createOrder,
    createRazorpayOrder,
    verifyRazorpayPayment,
    resendVerificationEmail,
    refreshAuthUser,
    user,
    profile,
    authLoading,
  } = useApp();
  const [payment, setPayment] = useState("razorpay");
  const [completedOrder, setCompletedOrder] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [checkoutError, setCheckoutError] = useState("");
  const delivery = cart.length ? 49 : 0;
  const tax = Math.round(cartSubtotal * 0.05);
  const total = cartSubtotal + delivery + tax;

  if (!cart.length && !completedOrder) {
    return (
      <div className="min-h-screen bg-[#0b0705] text-white">
        <Navbar />
        <main className="section-shell py-20 text-center">
          <h1 className="font-display text-4xl font-bold">Your cart is empty</h1>
          <p className="mt-3 text-gray-500">Add a pizza before checking out.</p>
          <Button to="/menu" className="mt-6">Browse menu</Button>
        </main>
        <Footer />
      </div>
    );
  }

  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0b0705] text-white">
        <div
          className="h-10 w-10 animate-spin rounded-full border-2 border-white/10 border-t-orange-500"
          aria-label="Loading account"
        />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  const handleCheckoutSubmit = async (event) => {
    event.preventDefault();
    setCheckoutError("");

    if (!user.emailVerified) {
      setCheckoutError("Verify your email address before placing an order.");
      return;
    }

    const formData = new FormData(event.currentTarget);
    const orderDetails = {
      fullName: String(formData.get("fullName") || "").trim(),
      email: String(formData.get("email") || "").trim(),
      phone: String(formData.get("phone") || "").trim(),
      address: String(formData.get("address") || "").trim(),
      city: String(formData.get("city") || "").trim(),
      postalCode: String(formData.get("postalCode") || "").trim(),
      instructions: String(formData.get("instructions") || "").trim(),
      paymentMethod: payment,
    };

    setSubmitting(true);
    try {
      if (payment === "razorpay") {
        const gatewayOrder = await createRazorpayOrder(orderDetails);
        const paymentResponse = await openRazorpayCheckout({
          keyId: gatewayOrder.keyId,
          razorpayOrderId: gatewayOrder.razorpayOrderId,
          amount: gatewayOrder.amount,
          currency: gatewayOrder.currency,
          customerName: orderDetails.fullName,
          customerEmail: orderDetails.email,
          customerPhone: orderDetails.phone,
        });
        const confirmedOrder = await verifyRazorpayPayment(paymentResponse);
        if (confirmedOrder) setCompletedOrder(confirmedOrder);
      } else {
        const order = await createOrder(orderDetails);
        if (order) setCompletedOrder(order);
      }
    } catch (error) {
      setCheckoutError(error?.message || "Checkout could not be completed. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0b0705] text-white">
      <Navbar />
      <main className="py-12">
        <div className="section-shell">
          <p className="text-xs font-bold uppercase tracking-[0.28em] text-orange-500">Final step</p>
          <h1 className="mt-3 font-display text-4xl font-bold sm:text-5xl">Checkout</h1>

          {completedOrder ? (
            <div
              role="status"
              aria-live="polite"
              aria-atomic="true"
              className="mx-auto mt-12 max-w-xl rounded-3xl border border-orange-500/30 bg-[#21130c] p-8 text-center"
            >
              <CheckCircle2 size={48} className="mx-auto text-orange-500" />
              <h2 className="mt-5 font-display text-3xl font-bold">Order confirmed</h2>
              <p className="mt-3 leading-relaxed text-gray-400">
                Order <strong className="text-orange-400">{completedOrder.id}</strong> has been placed
                {completedOrder.paymentStatus === "paid"
                  ? " and paid via Razorpay test mode."
                  : " with Cash on Delivery."}
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <Button to="/dashboard">View dashboard</Button>
                <Button to="/menu" variant="secondary">Back to menu</Button>
              </div>
            </div>
          ) : (
            <>
              {!user.emailVerified && (
                <div
                  role="alert"
                  className="mt-8 flex flex-col justify-between gap-4 rounded-2xl border border-amber-500/40 bg-amber-500/10 p-5 sm:flex-row sm:items-center"
                >
                  <div className="flex items-start gap-3">
                    <MailWarning className="mt-0.5 shrink-0 text-amber-400" size={20} />
                    <div>
                      <p className="font-semibold text-amber-200">Email verification required</p>
                      <p className="mt-1 text-sm text-amber-100/80">
                        Verify your email address ({user.email}) before completing checkout.
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button type="button" variant="secondary" onClick={resendVerificationEmail} className="px-4 py-2 text-xs">
                      Resend verification
                    </Button>
                    <Button type="button" onClick={refreshAuthUser} className="px-4 py-2 text-xs">
                      I&apos;ve verified
                    </Button>
                  </div>
                </div>
              )}

              <form
                className="mt-10 grid gap-8 lg:grid-cols-[1fr_380px]"
                onSubmit={handleCheckoutSubmit}
              >
                <div className="space-y-6">
                  <section className="glass-panel rounded-3xl p-6">
                    <div className="flex items-center gap-3">
                      <MapPin className="text-orange-500" />
                      <h2 className="font-display text-2xl font-bold">Delivery address</h2>
                    </div>
                    <div className="mt-6 grid gap-4 sm:grid-cols-2">
                      {[
                        ["fullName", "Full name", "text", profile.name !== "Pizza Lover" ? profile.name : ""],
                        ["email", "Email address", "email", user.email || profile.email || ""],
                        ["phone", "Phone number", "tel", profile.phone || ""],
                        ["address", "Street address", "text", profile.address || ""],
                        ["city", "City", "text", profile.defaultAddress?.city || ""],
                        ["postalCode", "Postal code", "text", profile.defaultAddress?.postalCode || ""],
                        ["instructions", "Delivery instructions", "text", profile.defaultAddress?.instructions || ""],
                      ].map(([name, label, type, defaultValue]) => (
                        <label
                          key={name}
                          className={
                            name === "address" || name === "instructions"
                              ? "sm:col-span-2"
                              : ""
                          }
                        >
                          <span className="mb-2 block text-xs text-gray-500">{label}</span>
                          <input
                            name={name}
                            type={type}
                            defaultValue={defaultValue}
                            required={name !== "instructions"}
                            className="w-full rounded-xl border border-white/10 bg-black/20 px-4 py-3 outline-none focus:border-orange-500"
                          />
                        </label>
                      ))}
                    </div>
                  </section>

                  <section className="glass-panel rounded-3xl p-6">
                    <div className="flex items-center gap-3">
                      <CreditCard className="text-orange-500" />
                      <h2 className="font-display text-2xl font-bold">Payment method</h2>
                    </div>
                    <div className="mt-6 grid gap-3 sm:grid-cols-2">
                      <label className={`cursor-pointer rounded-2xl border p-4 ${payment === "razorpay" ? "border-orange-500 bg-orange-500/10" : "border-white/10"}`}>
                        <input
                          type="radio"
                          name="payment"
                          value="razorpay"
                          checked={payment === "razorpay"}
                          onChange={() => setPayment("razorpay")}
                          className="accent-orange-500"
                        />
                        <strong className="ml-3">Razorpay test mode</strong>
                        <span className="mt-2 block text-xs text-gray-500">
                          Pay securely with Razorpay test checkout and signature verification.
                        </span>
                      </label>
                      <label className={`cursor-pointer rounded-2xl border p-4 ${payment === "cod" ? "border-orange-500 bg-orange-500/10" : "border-white/10"}`}>
                        <input
                          type="radio"
                          name="payment"
                          value="cod"
                          checked={payment === "cod"}
                          onChange={() => setPayment("cod")}
                          className="accent-orange-500"
                        />
                        <strong className="ml-3">Cash on delivery</strong>
                        <span className="mt-2 block text-xs text-gray-500">
                          Pay in cash when your order arrives.
                        </span>
                      </label>
                    </div>
                  </section>
                </div>

                <aside className="glass-panel h-fit rounded-3xl p-6">
                  <h2 className="font-display text-2xl font-bold">Order summary</h2>
                  <div className="mt-5 space-y-4">
                    {cart.map((item) => (
                      <div key={item.id} className="flex justify-between gap-4 text-sm">
                        <span className="text-gray-400">{item.quantity}× {item.name}</span>
                        <span>₹{item.price * item.quantity}</span>
                      </div>
                    ))}
                  </div>
                  <dl className="mt-6 space-y-3 border-t border-white/10 pt-5 text-sm">
                    <div className="flex justify-between text-gray-400"><dt>Subtotal</dt><dd>₹{cartSubtotal}</dd></div>
                    <div className="flex justify-between text-gray-400"><dt>Delivery</dt><dd>₹{delivery}</dd></div>
                    <div className="flex justify-between text-gray-400"><dt>Tax</dt><dd>₹{tax}</dd></div>
                    <div className="flex justify-between pt-3 text-lg font-bold"><dt>Total</dt><dd className="text-orange-400">₹{total}</dd></div>
                  </dl>
                  <div className="mt-5 flex gap-2 rounded-xl bg-white/[0.04] p-3 text-xs text-gray-500">
                    <ShieldCheck size={17} className="shrink-0 text-orange-500" />
                    Orders verify stock availability and payment signatures on the server.
                  </div>
                  {checkoutError && (
                    <p role="alert" className="mt-4 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
                      {checkoutError}
                    </p>
                  )}
                  <Button
                    type="submit"
                    disabled={submitting || !user.emailVerified}
                    className="mt-6 w-full disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {submitting
                      ? "Processing order..."
                      : payment === "razorpay"
                        ? "Pay with Razorpay"
                        : "Place order"}
                  </Button>
                  <Link to="/cart" className="mt-4 block text-center text-sm text-gray-500 hover:text-orange-400">Return to cart</Link>
                </aside>
              </form>
            </>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
}

export default Checkout;
