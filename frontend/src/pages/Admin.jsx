import { useState } from "react";
import {
  BellRing,
  Boxes,
  ChevronRight,
  CircleDollarSign,
  PackageCheck,
  Pencil,
  ShoppingCart,
  Trash2,
  Users,
} from "lucide-react";
import { Link } from "react-router-dom";
import Button from "../components/common/Button";
import { categories } from "../data/pizzaData";
import { useApp } from "../hooks/useApp";
import { getAuthErrorMessage } from "../services/authErrors";

const orderStatuses = [
  ["order_received", "Order Received"],
  ["in_kitchen", "In Kitchen"],
  ["sent_to_delivery", "Sent to Delivery"],
  ["delivered", "Delivered"],
];

const emptyProduct = {
  id: "",
  name: "",
  description: "",
  price: 0,
  rating: 4.5,
  category: "signature",
  tags: [],
  image: "",
};

function InventoryCard({ item, onAdjust, onSave }) {
  const [quantityDraft, setQuantityDraft] = useState(null);
  const [thresholdDraft, setThresholdDraft] = useState(null);
  const [saving, setSaving] = useState(false);

  const quantity = quantityDraft ?? String(item.quantity);
  const threshold = thresholdDraft ?? String(item.lowStockThreshold ?? 20);
  const isLow = Number(item.quantity) < Number(item.lowStockThreshold ?? 20);

  return (
    <article className="rounded-2xl border border-white/10 bg-[#21130c] p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <span className="inline-block rounded-full border border-white/10 px-2.5 py-0.5 text-[11px] uppercase tracking-wider text-orange-400">
            {item.category || "ingredient"}
          </span>
          <h2 className="mt-2 font-semibold">{item.name}</h2>
          <p className="mt-1 text-xs text-gray-500">
            Alert below {item.lowStockThreshold ?? 20} {item.unit}
          </p>
        </div>
        <span className={isLow ? "text-red-400 font-semibold" : "text-green-400 font-semibold"}>
          {item.quantity} {item.unit}
        </span>
      </div>

      <div className="mt-4 flex gap-2">
        <Button
          type="button"
          variant="secondary"
          onClick={() => onAdjust(item.id, -1)}
          className="flex-1 px-3 py-2"
        >
          −1
        </Button>
        <Button
          type="button"
          variant="secondary"
          onClick={() => onAdjust(item.id, 1)}
          className="flex-1 px-3 py-2"
        >
          +1
        </Button>
      </div>

      <form
        className="mt-4 grid grid-cols-[1fr_1fr_auto] items-end gap-2 border-t border-white/10 pt-4"
        onSubmit={async (event) => {
          event.preventDefault();
          setSaving(true);
          try {
            await onSave(item.id, {
              quantity: Number(quantity),
              lowStockThreshold: Number(threshold),
            });
            setQuantityDraft(null);
            setThresholdDraft(null);
          } finally {
            setSaving(false);
          }
        }}
      >
        <label>
          <span className="mb-1 block text-[11px] text-gray-500">Stock</span>
          <input
            type="number"
            min="0"
            value={quantity}
            onChange={(event) => setQuantityDraft(event.target.value)}
            aria-label={`Stock quantity for ${item.name}`}
            className="w-full rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-sm"
          />
        </label>
        <label>
          <span className="mb-1 block text-[11px] text-gray-500">Alert &lt;</span>
          <input
            type="number"
            min="0"
            value={threshold}
            onChange={(event) => setThresholdDraft(event.target.value)}
            aria-label={`Low-stock threshold for ${item.name}`}
            className="w-full rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-sm"
          />
        </label>
        <Button type="submit" disabled={saving} className="px-4 py-2 text-xs">
          {saving ? "..." : "Save"}
        </Button>
      </form>
    </article>
  );
}

function Admin() {
  const {
    authLoading,
    adminSession,
    loginAdmin,
    logoutAdmin,
    products,
    saveProduct,
    deleteProduct,
    inventory,
    updateInventory,
    triggerLowStockCheck,
    customers,
    updateCustomer,
    adminOrders,
    updateOrderStatus,
  } = useApp();
  const [activeTab, setActiveTab] = useState("overview");
  const [productDraft, setProductDraft] = useState(emptyProduct);
  const [editingProduct, setEditingProduct] = useState(false);
  const [credentials, setCredentials] = useState({ email: "", password: "" });
  const [loginError, setLoginError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0b0705] text-white">
        <div
          className="h-10 w-10 animate-spin rounded-full border-2 border-white/10 border-t-orange-500"
          aria-label="Loading admin session"
        />
      </div>
    );
  }

  if (!adminSession) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#0b0705] px-5 text-white">
        <div className="glass-panel w-full max-w-md rounded-3xl p-7">
          <Link to="/" className="font-display text-xl font-bold">
            Pizza<span className="text-orange-500">Chamber</span> Admin
          </Link>
          <h1 className="mt-8 font-display text-3xl font-bold">Admin sign in</h1>
          <p className="mt-3 text-sm text-gray-400">
            Restricted staff portal. Only accounts with administrator privileges can enter.
          </p>
          <form
            className="mt-6 space-y-4"
            onSubmit={async (event) => {
              event.preventDefault();
              setLoginError("");
              setSubmitting(true);
              try {
                await loginAdmin({
                  email: credentials.email.trim(),
                  password: credentials.password,
                });
              } catch (error) {
                setLoginError(
                  error?.code
                    ? getAuthErrorMessage(error)
                    : error?.message || "Admin sign in failed.",
                );
              } finally {
                setSubmitting(false);
              }
            }}
          >
            <label>
              <span className="mb-2 block text-xs text-gray-500">Admin email</span>
              <input
                type="email"
                required
                autoComplete="email"
                value={credentials.email}
                onChange={(event) =>
                  setCredentials({ ...credentials, email: event.target.value })
                }
                placeholder="admin@pizzachamber.com"
                className="w-full rounded-xl border border-white/10 bg-black/20 px-4 py-3"
              />
            </label>
            <label>
              <span className="mb-2 block text-xs text-gray-500">Password</span>
              <input
                type="password"
                required
                minLength={8}
                autoComplete="current-password"
                value={credentials.password}
                onChange={(event) =>
                  setCredentials({ ...credentials, password: event.target.value })
                }
                placeholder="Password"
                className="w-full rounded-xl border border-white/10 bg-black/20 px-4 py-3"
              />
            </label>
            {loginError && (
              <p role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
                {loginError}
              </p>
            )}
            <Button type="submit" disabled={submitting} className="w-full disabled:opacity-70">
              {submitting ? "Verifying admin..." : "Sign in to admin"}
            </Button>
          </form>
          <Link to="/" className="mt-5 block text-center text-sm text-gray-500 hover:text-orange-400">
            Return to storefront
          </Link>
        </div>
      </main>
    );
  }

  const tabs = [
    ["overview", "Overview"],
    ["orders", "Orders"],
    ["inventory", "Inventory"],
    ["products", "Products"],
    ["customers", "Customers"],
  ];

  const revenue = adminOrders.reduce((total, order) => total + Number(order.total || 0), 0);
  const lowStockItems = inventory.filter(
    (item) => Number(item.quantity) < Number(item.lowStockThreshold ?? 20),
  );

  const startAddProduct = () => {
    setEditingProduct(false);
    setProductDraft(emptyProduct);
  };

  const startEditProduct = (product) => {
    setEditingProduct(true);
    setProductDraft({ ...product, tags: (product.tags || []).join(", ") });
  };

  const submitProduct = async (event) => {
    event.preventDefault();
    const product = {
      ...productDraft,
      id: productDraft.id || `pizza-${Date.now()}`,
      price: Number(productDraft.price),
      rating: Number(productDraft.rating),
      tags:
        typeof productDraft.tags === "string"
          ? productDraft.tags.split(",").map((tag) => tag.trim()).filter(Boolean)
          : productDraft.tags,
    };
    await saveProduct(product);
    setEditingProduct(false);
    setProductDraft(emptyProduct);
  };

  return (
    <div className="min-h-screen bg-[#0b0705] text-white">
      <header className="border-b border-white/10 bg-[#110b07]">
        <div className="section-shell flex h-20 items-center justify-between">
          <Link to="/" className="font-display text-xl font-bold">
            Pizza<span className="text-orange-500">Chamber</span> Admin
          </Link>
          <button
            type="button"
            onClick={logoutAdmin}
            className="text-sm text-gray-500 hover:text-orange-400"
          >
            Sign out
          </button>
        </div>
      </header>

      <div className="section-shell grid gap-6 py-8 lg:grid-cols-[220px_1fr]">
        <aside className="h-fit rounded-2xl border border-white/10 bg-[#21130c] p-3 lg:sticky lg:top-6">
          {tabs.map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`flex w-full items-center justify-between rounded-xl px-4 py-3 text-left text-sm ${
                activeTab === id
                  ? "bg-orange-600 text-white"
                  : "text-gray-400 hover:bg-white/5"
              }`}
            >
              {label}
              <ChevronRight size={15} />
            </button>
          ))}
        </aside>

        <main>
          <div className="mb-7 flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs uppercase tracking-[0.2em] text-orange-500">
                Operations console
              </p>
              <h1 className="mt-2 font-display text-3xl font-bold">
                {tabs.find(([id]) => id === activeTab)?.[1]}
              </h1>
            </div>
            {(activeTab === "overview" || activeTab === "inventory") && (
              <Button type="button" variant="secondary" onClick={() => triggerLowStockCheck(true)}>
                <BellRing size={16} />
                Check low-stock alerts
              </Button>
            )}
          </div>

          {activeTab === "overview" && (
            <>
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {[
                  [ShoppingCart, "Total orders", adminOrders.length, "live"],
                  [CircleDollarSign, "Revenue", `₹${revenue.toLocaleString("en-IN")}`, "confirmed"],
                  [Boxes, "Inventory items", inventory.length, `${lowStockItems.length} low`],
                  [Users, "Customers", customers.length, "active"],
                ].map(([Icon, label, value, detail]) => (
                  <article key={label} className="rounded-2xl border border-white/10 bg-[#21130c] p-5">
                    <Icon size={22} className="text-orange-500" />
                    <p className="mt-4 text-xs text-gray-500">{label}</p>
                    <strong className="mt-1 block text-2xl">{value}</strong>
                    <span className="text-xs text-orange-400">{detail}</span>
                  </article>
                ))}
              </div>
              <section className="mt-6 rounded-2xl border border-white/10 bg-[#21130c] p-6">
                <h2 className="font-display text-xl font-bold">Low-stock alerts</h2>
                {lowStockItems.length ? (
                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    {lowStockItems.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between rounded-xl border border-red-500/20 bg-red-500/5 p-4"
                      >
                        <div>
                          <span className="block">{item.name}</span>
                          <span className="text-xs text-gray-500">
                            Threshold: &lt; {item.lowStockThreshold ?? 20} {item.unit}
                          </span>
                        </div>
                        <strong className="text-red-300">
                          {item.quantity} {item.unit}
                        </strong>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="mt-3 text-sm text-gray-500">All inventory items are above threshold.</p>
                )}
              </section>
            </>
          )}

          {activeTab === "orders" && (
            <section className="overflow-x-auto rounded-2xl border border-white/10 bg-[#21130c]">
              <table className="w-full min-w-[760px] text-left text-sm">
                <thead className="border-b border-white/10 text-xs uppercase text-gray-500">
                  <tr>
                    <th className="p-4">Order</th>
                    <th className="p-4">Customer</th>
                    <th className="p-4">Items</th>
                    <th className="p-4">Payment</th>
                    <th className="p-4">Total</th>
                    <th className="p-4">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {adminOrders.map((order) => (
                    <tr key={order.id} className="border-b border-white/5">
                      <td className="p-4 font-semibold">{order.id}</td>
                      <td className="p-4 text-gray-400">{order.customerName}</td>
                      <td className="p-4 text-gray-400">
                        {order.items.map((item) => `${item.quantity}× ${item.name}`).join(", ")}
                      </td>
                      <td className="p-4 text-xs uppercase text-gray-400">
                        {order.paymentMethod} ({order.paymentStatus})
                      </td>
                      <td className="p-4">₹{order.total}</td>
                      <td className="p-4">
                        <select
                          value={order.status}
                          aria-label={`Status for order ${order.id}`}
                          onChange={(event) =>
                            updateOrderStatus(order.id, event.target.value)
                          }
                          className="rounded-lg border border-white/10 bg-[#160e0a] px-3 py-2"
                        >
                          {orderStatuses.map(([value, label]) => (
                            <option key={value} value={value}>
                              {label}
                            </option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          )}

          {activeTab === "inventory" && (
            <section className="grid gap-4 sm:grid-cols-2">
              {inventory.map((item) => (
                <InventoryCard
                  key={item.id}
                  item={item}
                  onAdjust={updateInventory}
                  onSave={updateInventory}
                />
              ))}
            </section>
          )}

          {activeTab === "products" && (
            <section className="space-y-6">
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <PackageCheck className="text-orange-500" />
                  <h2 className="font-display text-xl font-bold">Product management</h2>
                </div>
                <Button type="button" onClick={startAddProduct}>
                  Add product
                </Button>
              </div>

              <form
                onSubmit={submitProduct}
                className="grid gap-4 rounded-2xl border border-white/10 bg-[#21130c] p-5 sm:grid-cols-2"
              >
                <label>
                  <span className="mb-2 block text-xs text-gray-500">Name</span>
                  <input
                    required
                    value={productDraft.name}
                    onChange={(event) =>
                      setProductDraft({ ...productDraft, name: event.target.value })
                    }
                    className="w-full rounded-xl border border-white/10 bg-black/20 px-4 py-3"
                  />
                </label>
                <label>
                  <span className="mb-2 block text-xs text-gray-500">Category</span>
                  <select
                    value={productDraft.category}
                    onChange={(event) =>
                      setProductDraft({ ...productDraft, category: event.target.value })
                    }
                    className="w-full rounded-xl border border-white/10 bg-[#160e0a] px-4 py-3"
                  >
                    {categories.map((category) => (
                      <option key={category.id} value={category.id}>
                        {category.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="sm:col-span-2">
                  <span className="mb-2 block text-xs text-gray-500">Description</span>
                  <textarea
                    required
                    rows="3"
                    value={productDraft.description}
                    onChange={(event) =>
                      setProductDraft({
                        ...productDraft,
                        description: event.target.value,
                      })
                    }
                    className="w-full rounded-xl border border-white/10 bg-black/20 px-4 py-3"
                  />
                </label>
                <label>
                  <span className="mb-2 block text-xs text-gray-500">Price</span>
                  <input
                    required
                    min="1"
                    type="number"
                    value={productDraft.price}
                    onChange={(event) =>
                      setProductDraft({ ...productDraft, price: event.target.value })
                    }
                    className="w-full rounded-xl border border-white/10 bg-black/20 px-4 py-3"
                  />
                </label>
                <label>
                  <span className="mb-2 block text-xs text-gray-500">Rating</span>
                  <input
                    required
                    min="1"
                    max="5"
                    step="0.1"
                    type="number"
                    value={productDraft.rating}
                    onChange={(event) =>
                      setProductDraft({ ...productDraft, rating: event.target.value })
                    }
                    className="w-full rounded-xl border border-white/10 bg-black/20 px-4 py-3"
                  />
                </label>
                <label className="sm:col-span-2">
                  <span className="mb-2 block text-xs text-gray-500">
                    Image URL
                  </span>
                  <input
                    required
                    type="url"
                    value={productDraft.image}
                    onChange={(event) =>
                      setProductDraft({ ...productDraft, image: event.target.value })
                    }
                    className="w-full rounded-xl border border-white/10 bg-black/20 px-4 py-3"
                  />
                </label>
                <label className="sm:col-span-2">
                  <span className="mb-2 block text-xs text-gray-500">
                    Tags (comma separated)
                  </span>
                  <input
                    value={productDraft.tags}
                    onChange={(event) =>
                      setProductDraft({ ...productDraft, tags: event.target.value })
                    }
                    className="w-full rounded-xl border border-white/10 bg-black/20 px-4 py-3"
                  />
                </label>
                <div className="flex gap-3 sm:col-span-2">
                  <Button type="submit">{editingProduct ? "Save changes" : "Add product"}</Button>
                  {editingProduct && (
                    <Button type="button" variant="secondary" onClick={startAddProduct}>
                      Cancel
                    </Button>
                  )}
                </div>
              </form>

              <div className="grid gap-4 md:grid-cols-2">
                {products.map((product) => (
                  <article
                    key={product.id}
                    className="overflow-hidden rounded-2xl border border-white/10 bg-[#21130c]"
                  >
                    <img
                      src={product.image}
                      alt={product.name}
                      className="h-40 w-full object-cover"
                    />
                    <div className="p-5">
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <h3 className="font-semibold">{product.name}</h3>
                          <p className="mt-1 text-sm text-gray-500">₹{product.price}</p>
                        </div>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            aria-label={`Edit ${product.name}`}
                            onClick={() => startEditProduct(product)}
                            className="rounded-full border border-white/10 p-2 text-gray-400 hover:text-orange-400"
                          >
                            <Pencil size={16} />
                          </button>
                          <button
                            type="button"
                            aria-label={`Delete ${product.name}`}
                            onClick={() => {
                              if (window.confirm(`Delete ${product.name}?`)) {
                                deleteProduct(product.id);
                              }
                            }}
                            className="rounded-full border border-white/10 p-2 text-gray-400 hover:text-red-400"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          )}

          {activeTab === "customers" && (
            <section className="overflow-x-auto rounded-2xl border border-white/10 bg-[#21130c]">
              <table className="w-full min-w-[700px] text-left text-sm">
                <thead className="border-b border-white/10 text-xs uppercase text-gray-500">
                  <tr>
                    <th className="p-4">Customer</th>
                    <th className="p-4">Email</th>
                    <th className="p-4">Orders</th>
                    <th className="p-4">Lifetime value</th>
                    <th className="p-4">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {customers.map((customer) => (
                    <tr key={customer.id} className="border-b border-white/5">
                      <td className="p-4 font-semibold">{customer.name}</td>
                      <td className="p-4 text-gray-400">{customer.email}</td>
                      <td className="p-4">{customer.orderCount ?? customer.orders ?? 0}</td>
                      <td className="p-4">₹{Number(customer.lifetimeValue || 0).toLocaleString("en-IN")}</td>
                      <td className="p-4">
                        <button
                          type="button"
                          onClick={() =>
                            updateCustomer(customer.id, {
                              status: customer.status === "active" ? "disabled" : "active",
                            })
                          }
                          className={`rounded-full px-3 py-1 text-xs ${
                            customer.status === "active"
                              ? "bg-green-500/10 text-green-400"
                              : "bg-red-500/10 text-red-400"
                          }`}
                        >
                          {customer.status}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          )}
        </main>
      </div>
    </div>
  );
}

export default Admin;
