import { Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { Link } from "react-router-dom";
import Navbar from "../components/layout/Navbar";
import Footer from "../components/layout/Footer";
import Button from "../components/common/Button";
import { useApp } from "../hooks/useApp";

function Cart() {
  const { cart, cartSubtotal, updateQuantity, removeFromCart } = useApp();
  const delivery = cart.length ? 49 : 0;
  const tax = Math.round(cartSubtotal * 0.05);
  const total = cartSubtotal + delivery + tax;

  return (
    <div className="min-h-screen bg-[#0b0705] text-white">
      <Navbar />
      <main className="py-12">
        <div className="section-shell">
          <p className="text-xs font-bold uppercase tracking-[0.28em] text-orange-500">Your order</p>
          <h1 className="mt-3 font-display text-4xl font-bold sm:text-5xl">Shopping cart</h1>

          {!cart.length ? (
            <div className="mt-12 rounded-3xl border border-dashed border-white/15 px-6 py-16 text-center">
              <ShoppingBag size={42} className="mx-auto text-orange-500" />
              <h2 className="mt-5 font-display text-2xl font-bold">Your cart is waiting</h2>
              <p className="mt-2 text-gray-500">Add a pizza or build one exactly how you like it.</p>
              <Button to="/menu" className="mt-6">Browse the menu</Button>
            </div>
          ) : (
            <div className="mt-10 grid gap-8 lg:grid-cols-[1fr_360px]">
              <div className="space-y-4">
                {cart.map((item) => (
                  <article key={item.id} className="flex flex-col gap-5 rounded-3xl border border-white/10 bg-[#21130c] p-4 sm:flex-row sm:items-center">
                    <img src={item.image} alt="" className="h-28 w-full rounded-2xl object-cover sm:w-36" />
                    <div className="min-w-0 flex-1">
                      <h2 className="font-display text-xl font-bold">{item.name}</h2>
                      <p className="mt-1 line-clamp-2 text-sm text-gray-500">{item.description}</p>
                      <p className="mt-3 font-semibold text-orange-400">₹{item.price}</p>
                    </div>
                    <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end">
                      <div
                        className="flex items-center rounded-full border border-white/15"
                        role="group"
                        aria-label={`Quantity for ${item.name}`}
                      >
                        <button
                          type="button"
                          aria-label={`Decrease ${item.name} quantity`}
                          onClick={() => updateQuantity(item.id, item.quantity - 1)}
                          className="p-2 text-gray-300 hover:text-orange-400"
                        >
                          <Minus size={16} />
                        </button>
                        <span className="min-w-8 text-center text-sm">{item.quantity}</span>
                        <button
                          type="button"
                          aria-label={`Increase ${item.name} quantity`}
                          onClick={() => updateQuantity(item.id, item.quantity + 1)}
                          className="p-2 text-gray-300 hover:text-orange-400"
                        >
                          <Plus size={16} />
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeFromCart(item.id)}
                        className="flex items-center gap-2 text-xs text-gray-500 hover:text-red-400"
                      >
                        <Trash2 size={15} />
                        Remove
                      </button>
                    </div>
                  </article>
                ))}
              </div>

              <aside className="glass-panel h-fit rounded-3xl p-6">
                <h2 className="font-display text-2xl font-bold">Order summary</h2>
                <dl className="mt-6 space-y-4 text-sm" aria-live="polite">
                  <div className="flex justify-between text-gray-400"><dt>Subtotal</dt><dd>₹{cartSubtotal}</dd></div>
                  <div className="flex justify-between text-gray-400"><dt>Delivery</dt><dd>₹{delivery}</dd></div>
                  <div className="flex justify-between text-gray-400"><dt>Tax (5%)</dt><dd>₹{tax}</dd></div>
                  <div className="flex justify-between border-t border-white/10 pt-4 text-lg font-bold"><dt>Total</dt><dd className="text-orange-400">₹{total}</dd></div>
                </dl>
                <Button to="/checkout" className="mt-6 w-full">Proceed to checkout</Button>
                <Link to="/menu" className="mt-4 block text-center text-sm text-gray-500 hover:text-orange-400">Continue shopping</Link>
              </aside>
            </div>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
}

export default Cart;
