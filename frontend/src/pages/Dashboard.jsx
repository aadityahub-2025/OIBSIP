import { useEffect, useState } from "react";
import {
  Heart,
  LogOut,
  MailWarning,
  PackageCheck,
  Settings,
  ShoppingBag,
  TicketPercent,
  UserRound,
} from "lucide-react";
import { Navigate, useNavigate } from "react-router-dom";
import Navbar from "../components/layout/Navbar";
import Footer from "../components/layout/Footer";
import Button from "../components/common/Button";
import PizzaCard from "../components/common/PizzaCard";
import { useApp } from "../hooks/useApp";

const orderStatuses = [
  ["order_received", "Order Received"],
  ["in_kitchen", "In Kitchen"],
  ["sent_to_delivery", "Sent to Delivery"],
  ["delivered", "Delivered"],
];

function Dashboard() {
  const navigate = useNavigate();
  const {
    user,
    authLoading,
    profile,
    orders,
    products,
    logout,
    updateProfile,
    refreshOrders,
    resendVerificationEmail,
    refreshAuthUser,
    cartCount,
    favorites,
  } = useApp();
  const [profileOpen, setProfileOpen] = useState(false);
  const [profileDraft, setProfileDraft] = useState(null);
  const [profileError, setProfileError] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);

  const activeOrder =
    orders.find((order) => order.status !== "delivered") || orders[0] || null;
  const hasInProgressOrder = Boolean(activeOrder && activeOrder.status !== "delivered");

  useEffect(() => {
    if (!user?.uid) return undefined;
    refreshOrders();

    if (!hasInProgressOrder) return undefined;
    const interval = window.setInterval(() => {
      refreshOrders();
    }, 5000);

    return () => window.clearInterval(interval);
  }, [hasInProgressOrder, refreshOrders, user?.uid]);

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

  if (!user) return <Navigate to="/login" replace />;

  const currentProfileDraft = profileDraft ?? profile;
  const favoritePizzas = products.filter((pizza) => favorites.includes(pizza.id));
  const activeStatusIndex = activeOrder
    ? orderStatuses.findIndex(([status]) => status === activeOrder.status)
    : -1;
  const rewardPoints = Math.min(800, Number(profile.rewardsPoints || 0));

  const scrollTo = (id) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });

  return (
    <div className="min-h-screen bg-[#0b0705] text-white">
      <Navbar />
      <main className="py-10">
        <div className="section-shell">
          <section className="relative overflow-hidden rounded-[2rem] border border-orange-500/20 bg-gradient-to-br from-[#21130c] to-[#120b07] p-6 sm:p-8">
            <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-orange-500/10 blur-3xl" />
            <div className="relative flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
              <div>
                <p className="text-xs uppercase tracking-[0.24em] text-orange-500">Customer dashboard</p>
                <h1 className="mt-3 font-display text-3xl font-bold sm:text-4xl">Welcome back, {user.name}</h1>
                <p className="mt-2 text-gray-400">Your favourites, rewards and latest orders are all here.</p>
              </div>
              <div className="flex flex-wrap gap-3">
                <Button to="/menu">Order again</Button>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => {
                    setProfileError("");
                    setProfileDraft(null);
                    setProfileOpen((current) => !current);
                  }}
                >
                  <Settings size={17} />
                  Profile
                </Button>
              </div>
            </div>
          </section>

          {!user.emailVerified && (
            <section
              role="status"
              className="mt-6 flex flex-col justify-between gap-4 rounded-2xl border border-amber-500/40 bg-amber-500/10 p-5 sm:flex-row sm:items-center"
            >
              <div className="flex items-start gap-3">
                <MailWarning className="mt-0.5 shrink-0 text-amber-400" size={20} />
                <div>
                  <p className="font-semibold text-amber-200">Verify your email address</p>
                  <p className="mt-1 text-sm text-amber-100/80">
                    Check your inbox for a verification link sent to <strong>{user.email}</strong> to enable checkout.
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
            </section>
          )}

          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {[
              ["Profile", "profile", UserRound],
              ["Orders", "orders", PackageCheck],
              ["Cart", "cart", ShoppingBag],
              ["Favourites", "favorites", Heart],
              ["Rewards", "rewards", TicketPercent],
            ].map(([label, id, Icon]) => (
              <button
                key={label}
                type="button"
                onClick={() => scrollTo(id)}
                className="flex items-center gap-3 rounded-2xl border border-white/10 bg-[#21130c] p-4 text-left text-sm text-gray-300 hover:border-orange-500/40"
              >
                <Icon size={18} className="text-orange-500" />
                {label}
              </button>
            ))}
          </div>

          {profileOpen && (
            <section id="profile" className="mt-8 rounded-3xl border border-white/10 bg-[#21130c] p-6">
              <h2 className="font-display text-2xl font-bold">Profile settings</h2>
              <form
                className="mt-5 grid gap-4 sm:grid-cols-2"
                onSubmit={async (event) => {
                  event.preventDefault();
                  setProfileError("");
                  setSavingProfile(true);
                  try {
                    await updateProfile(currentProfileDraft);
                    setProfileDraft(null);
                    setProfileOpen(false);
                  } catch {
                    setProfileError("Could not update your profile. Please try again.");
                  } finally {
                    setSavingProfile(false);
                  }
                }}
              >
                <label>
                  <span className="mb-2 block text-xs text-gray-500">Full name</span>
                  <input
                    required
                    value={currentProfileDraft.name}
                    onChange={(event) =>
                      setProfileDraft({ ...currentProfileDraft, name: event.target.value })
                    }
                    className="w-full rounded-xl border border-white/10 bg-black/20 px-4 py-3"
                  />
                </label>
                <label>
                  <span className="mb-2 block text-xs text-gray-500">Email address</span>
                  <input
                    required
                    value={currentProfileDraft.email}
                    type="email"
                    onChange={(event) =>
                      setProfileDraft({ ...currentProfileDraft, email: event.target.value })
                    }
                    className="w-full rounded-xl border border-white/10 bg-black/20 px-4 py-3"
                  />
                </label>
                <label>
                  <span className="mb-2 block text-xs text-gray-500">Phone</span>
                  <input
                    value={currentProfileDraft.phone}
                    onChange={(event) =>
                      setProfileDraft({ ...currentProfileDraft, phone: event.target.value })
                    }
                    className="w-full rounded-xl border border-white/10 bg-black/20 px-4 py-3"
                  />
                </label>
                <label>
                  <span className="mb-2 block text-xs text-gray-500">Default address</span>
                  <input
                    value={currentProfileDraft.address}
                    onChange={(event) =>
                      setProfileDraft({ ...currentProfileDraft, address: event.target.value })
                    }
                    className="w-full rounded-xl border border-white/10 bg-black/20 px-4 py-3"
                  />
                </label>
                {profileError && (
                  <p role="alert" className="text-sm text-red-300 sm:col-span-2">
                    {profileError}
                  </p>
                )}
                <div className="flex gap-3 sm:col-span-2">
                  <Button type="submit" disabled={savingProfile} className="w-fit disabled:opacity-70">
                    {savingProfile ? "Saving..." : "Save profile"}
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => {
                      setProfileError("");
                      setProfileDraft(null);
                    }}
                    className="w-fit"
                  >
                    Reset
                  </Button>
                </div>
              </form>
            </section>
          )}

          <section id="orders" className="mt-8 grid gap-6 lg:grid-cols-[1fr_0.72fr]">
            <article
              className="rounded-3xl border border-white/10 bg-[#21130c] p-6"
              aria-live="polite"
            >
              {activeOrder ? (
                <>
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <p className="text-xs uppercase tracking-[0.2em] text-orange-500">Active order</p>
                      <h2 className="mt-2 font-display text-2xl font-bold">Order #{activeOrder.id}</h2>
                    </div>
                    <span className="rounded-full bg-orange-500/10 px-3 py-1 text-xs text-orange-400">
                      {orderStatuses.find(([status]) => status === activeOrder.status)?.[1]}
                    </span>
                  </div>
                  <div className="mt-8 grid gap-3 sm:grid-cols-4">
                    {orderStatuses.map(([status, label], index) => (
                      <div key={status} className="relative">
                        <span className={`flex h-8 w-8 items-center justify-center rounded-full text-xs ${index <= activeStatusIndex ? "bg-orange-500 text-white" : "border border-white/15 text-gray-600"}`}>
                          {index + 1}
                        </span>
                        <p className={`mt-3 text-xs ${index <= activeStatusIndex ? "text-gray-200" : "text-gray-600"}`}>{label}</p>
                      </div>
                    ))}
                  </div>
                  <p className="mt-7 text-sm text-gray-500">
                    {activeOrder.status === "delivered"
                      ? "Delivered successfully"
                      : "Live tracking active · Estimated arrival: 25–35 minutes"}
                  </p>
                </>
              ) : (
                <p className="text-gray-500">No orders yet. Place your first pizza order.</p>
              )}
            </article>

            <article id="cart" className="rounded-3xl border border-white/10 bg-[#21130c] p-6">
              <ShoppingBag className="text-orange-500" />
              <h2 className="mt-4 font-display text-2xl font-bold">Your cart</h2>
              <p className="mt-2 text-sm text-gray-500">{cartCount} item{cartCount === 1 ? "" : "s"} ready for checkout.</p>
              <Button to="/cart" variant="secondary" className="mt-6 w-full">View cart</Button>
            </article>
          </section>

          <section className="mt-8 grid gap-6 lg:grid-cols-2">
            <article className="rounded-3xl border border-white/10 bg-[#21130c] p-6">
              <h2 className="font-display text-2xl font-bold">Recent orders</h2>
              <div className="mt-5 divide-y divide-white/10">
                {orders.length ? (
                  orders.slice(0, 5).map((order) => (
                    <div key={order.id} className="flex items-center justify-between gap-4 py-4 text-sm">
                      <div>
                        <strong className="block">{order.items.map((item) => item.name).join(", ")}</strong>
                        <span className="text-xs text-gray-600">
                          {new Date(order.createdAt).toLocaleDateString("en-IN", {
                            day: "numeric",
                            month: "short",
                          })}
                        </span>
                      </div>
                      <span className="text-gray-400">₹{order.total}</span>
                      <span className="text-xs text-green-400">
                        {orderStatuses.find(([status]) => status === order.status)?.[1]}
                      </span>
                    </div>
                  ))
                ) : (
                  <p className="py-4 text-sm text-gray-500">Your order history will appear here.</p>
                )}
              </div>
            </article>

            <article id="rewards" className="rounded-3xl border border-orange-500/20 bg-gradient-to-br from-[#21130c] to-[#351609] p-6">
              <TicketPercent className="text-orange-500" />
              <h2 className="mt-4 font-display text-2xl font-bold">Rewards & offers</h2>
              <p className="mt-2 text-sm text-gray-400">
                You are {Math.max(0, 800 - rewardPoints)} points away from a free garlic bread.
              </p>
              <div className="mt-5 h-2 overflow-hidden rounded-full bg-black/30">
                <div
                  className="h-full rounded-full bg-orange-500"
                  style={{ width: `${(rewardPoints / 800) * 100}%` }}
                />
              </div>
              <p className="mt-3 text-xs text-gray-500">{rewardPoints} / 800 points</p>
            </article>
          </section>

          <section id="favorites" className="mt-10">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl font-bold">Favourite pizzas</h2>
              <Button to="/menu" variant="ghost">Browse menu</Button>
            </div>
            {favoritePizzas.length ? (
              <div className="mt-6 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {favoritePizzas.map((pizza) => <PizzaCard key={pizza.id} pizza={pizza} compact />)}
              </div>
            ) : (
              <div className="mt-6 rounded-3xl border border-dashed border-white/15 p-8 text-center text-gray-500">
                Save pizzas from the menu and they will appear here.
              </div>
            )}
          </section>

          <div className="mt-10 flex justify-end">
            <Button
              type="button"
              variant="secondary"
              onClick={async () => {
                await logout();
                navigate("/login");
              }}
            >
              <LogOut size={17} />
              Logout
            </Button>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}

export default Dashboard;
