import { useCallback, useEffect, useRef, useState } from "react";
import {
  browserLocalPersistence,
  browserSessionPersistence,
  createUserWithEmailAndPassword,
  deleteUser,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
  signOut,
} from "firebase/auth";
import { AppContext } from "./app-context";
import { apiRequest } from "../services/api";
import { auth } from "../services/firebase";
import { pizzas as fallbackPizzas } from "../data/pizzaData";

const readStorage = (key, fallback) => {
  try {
    const value = window.localStorage.getItem(key);
    return value ? JSON.parse(value) : fallback;
  } catch {
    return fallback;
  }
};

const defaultProfile = {
  name: "Pizza Lover",
  email: "",
  phone: "",
  address: "",
  rewardsPoints: 0,
};

const getAddressLine = (defaultAddress) =>
  typeof defaultAddress === "string"
    ? defaultAddress
    : defaultAddress?.line1 || "";

const profileFromDocument = (data, fallbackEmail = "") => ({
  name: data?.name || "Pizza Lover",
  email: data?.email || fallbackEmail,
  phone: data?.phone || "",
  address: getAddressLine(data?.defaultAddress),
  defaultAddress: data?.defaultAddress || null,
  rewardsPoints: Number(data?.rewardsPoints || 0),
});

const createProfileDocument = ({ name, email, phone = "" }) => ({
  name,
  email,
  phone,
  defaultAddress: null,
  rewardsPoints: 0,
});

const getAdminClaimStatus = async (firebaseUser, forceRefresh = false) => {
  if (!firebaseUser || typeof firebaseUser.getIdTokenResult !== "function") {
    return false;
  }
  try {
    const tokenResult = await firebaseUser.getIdTokenResult(forceRefresh);
    return tokenResult?.claims?.admin === true;
  } catch {
    return false;
  }
};

export function AppProvider({ children }) {
  const [cart, setCart] = useState(() => readStorage("pizzachamber-cart", []));
  const [favorites, setFavorites] = useState(() => readStorage("pizzachamber-favorites", []));
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authError, setAuthError] = useState("");
  const [profile, setProfile] = useState(() =>
    readStorage("pizzachamber-profile", defaultProfile),
  );
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState(fallbackPizzas);
  const [inventory, setInventory] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [adminOrders, setAdminOrders] = useState([]);
  const [adminSession, setAdminSession] = useState(false);
  const [toast, setToast] = useState(null);
  const pendingProfile = useRef(null);

  const notify = useCallback((message) => setToast({ id: Date.now(), message }), []);

  useEffect(() => {
    window.localStorage.setItem("pizzachamber-cart", JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    window.localStorage.setItem("pizzachamber-favorites", JSON.stringify(favorites));
  }, [favorites]);

  useEffect(() => {
    window.localStorage.setItem("pizzachamber-profile", JSON.stringify(profile));
  }, [profile]);

  useEffect(() => {
    if (!toast) return undefined;
    const timeout = window.setTimeout(() => setToast(null), 2800);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  useEffect(() => {
    let active = true;
    apiRequest("/products")
      .then((data) => {
        if (active && Array.isArray(data?.pizzas) && data.pizzas.length > 0) {
          setProducts(data.pizzas);
        }
      })
      .catch(() => {
        // Keep fallback catalog when API is unreachable during isolated UI tests
      });
    return () => {
      active = false;
    };
  }, []);

  const refreshOrders = useCallback(async () => {
    if (!auth.currentUser) {
      setOrders([]);
      return [];
    }
    try {
      const data = await apiRequest("/orders/my", { authRequired: true });
      const nextOrders = Array.isArray(data?.orders) ? data.orders : [];
      setOrders(nextOrders);
      return nextOrders;
    } catch {
      return [];
    }
  }, []);

  const refreshAdminData = useCallback(async () => {
    if (!auth.currentUser) return;
    const [ordersRes, inventoryRes, customersRes, productsRes] = await Promise.all([
      apiRequest("/admin/orders", { authRequired: true }),
      apiRequest("/admin/inventory", { authRequired: true }),
      apiRequest("/admin/customers", { authRequired: true }),
      apiRequest("/products"),
    ]);

    setAdminOrders(Array.isArray(ordersRes?.orders) ? ordersRes.orders : []);
    setInventory(Array.isArray(inventoryRes?.inventory) ? inventoryRes.inventory : []);
    setCustomers(Array.isArray(customersRes?.customers) ? customersRes.customers : []);
    if (Array.isArray(productsRes?.pizzas) && productsRes.pizzas.length > 0) {
      setProducts(productsRes.pizzas);
    }
  }, []);

  useEffect(() => {
    let active = true;

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (!active) return;

      if (!firebaseUser) {
        setUser(null);
        setAdminSession(false);
        setOrders([]);
        setAdminOrders([]);
        setInventory([]);
        setCustomers([]);
        setProfile(defaultProfile);
        window.localStorage.removeItem("pizzachamber-profile");
        setAuthLoading(false);
        return;
      }

      const pending = pendingProfile.current;
      const isAdmin = await getAdminClaimStatus(firebaseUser);
      if (!active) return;

      const nextUser = {
        uid: firebaseUser.uid,
        id: firebaseUser.uid,
        name:
          pending?.uid === firebaseUser.uid || pending?.uid === ""
            ? pending.profile.name
            : firebaseUser.displayName || "Pizza Lover",
        email: firebaseUser.email || "",
        emailVerified: Boolean(firebaseUser.emailVerified),
        isAdmin,
      };

      setUser(nextUser);
      setAdminSession(isAdmin);

      try {
        if (pending?.uid === firebaseUser.uid || pending?.uid === "") {
          setProfile(profileFromDocument(pending.profile, firebaseUser.email));
          setAuthLoading(false);
          return;
        }

        const data = await apiRequest("/profile", { authRequired: true });
        setProfile(profileFromDocument(data?.profile, firebaseUser.email));

        refreshOrders();
        if (isAdmin) {
          refreshAdminData().catch(() => {});
        }
      } catch {
        setAuthError(
          "Your account is signed in, but the customer profile could not be loaded.",
        );
        notify("Your account is signed in, but the profile could not be loaded.");
      } finally {
        if (active) setAuthLoading(false);
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [notify, refreshAdminData, refreshOrders]);

  const addToCart = (item) => {
    setCart((current) => {
      const existing = current.find((entry) => entry.id === item.id);
      if (existing) {
        return current.map((entry) =>
          entry.id === item.id ? { ...entry, quantity: entry.quantity + 1 } : entry,
        );
      }
      return [...current, { ...item, quantity: 1 }];
    });
    notify(`${item.name} added to your cart`);
  };

  const updateQuantity = (id, quantity) => {
    setCart((current) =>
      quantity <= 0
        ? current.filter((item) => item.id !== id)
        : current.map((item) => (item.id === id ? { ...item, quantity } : item)),
    );
  };

  const removeFromCart = (id) => {
    setCart((current) => current.filter((item) => item.id !== id));
    notify("Item removed from your cart");
  };

  const clearCart = () => setCart([]);

  const buildOrderPayload = (orderDetails) => ({
    items: cart.map((item) => ({
      pizzaId: item.id,
      quantity: item.quantity,
      ...(item.customization ? { customization: item.customization } : {}),
      ...(item.hasCustomOffer ? { hasCustomOffer: true } : {}),
    })),
    hasCustomOffer: cart.some((item) => Boolean(item.hasCustomOffer)),
    deliveryAddress: {
      fullName: orderDetails.fullName,
      email: orderDetails.email,
      phone: orderDetails.phone,
      address: orderDetails.address,
      city: orderDetails.city,
      postalCode: orderDetails.postalCode,
      instructions: orderDetails.instructions || "",
    },
  });

  const createOrder = async (orderDetails) => {
    if (!cart.length) {
      notify("Add at least one pizza before checkout");
      return null;
    }

    const data = await apiRequest("/orders", {
      method: "POST",
      authRequired: true,
      body: buildOrderPayload(orderDetails),
    });

    const createdOrder = data.order;
    setOrders((current) => [createdOrder, ...current]);
    setCart([]);
    notify(`Order ${createdOrder.id} confirmed`);
    return createdOrder;
  };

  const createRazorpayOrder = async (orderDetails) => {
    if (!cart.length) {
      throw new Error("Add at least one pizza before checkout");
    }

    return apiRequest("/payments/razorpay/order", {
      method: "POST",
      authRequired: true,
      body: buildOrderPayload(orderDetails),
    });
  };

  const verifyRazorpayPayment = async (paymentResponse) => {
    const data = await apiRequest("/payments/razorpay/verify", {
      method: "POST",
      authRequired: true,
      body: paymentResponse,
    });

    const confirmedOrder = data.order;
    setOrders((current) => [
      confirmedOrder,
      ...current.filter((entry) => entry.id !== confirmedOrder.id),
    ]);
    setCart([]);
    notify(`Payment verified. Order ${confirmedOrder.id} confirmed`);
    return confirmedOrder;
  };

  const toggleFavorite = (pizzaId) => {
    setFavorites((current) =>
      current.includes(pizzaId)
        ? current.filter((id) => id !== pizzaId)
        : [...current, pizzaId],
    );
  };

  const login = async ({ email, password, remember = false }) => {
    setAuthError("");
    await setPersistence(
      auth,
      remember ? browserLocalPersistence : browserSessionPersistence,
    );
    const credentials = await signInWithEmailAndPassword(auth, email, password);
    notify("Welcome back");
    return credentials.user;
  };

  const register = async ({ fullName, email, password, phone = "" }) => {
    setAuthError("");
    await setPersistence(auth, browserLocalPersistence);

    const profileDocument = createProfileDocument({
      name: fullName,
      email,
      phone,
    });
    pendingProfile.current = { uid: "", profile: profileDocument };
    let credentials;

    try {
      credentials = await createUserWithEmailAndPassword(auth, email, password);
      pendingProfile.current = {
        uid: credentials.user.uid,
        profile: profileDocument,
      };
      const data = await apiRequest("/profile", {
        method: "PUT",
        authRequired: true,
        body: {
          name: fullName,
          email,
          phone,
        },
      });
      pendingProfile.current = null;
      setProfile(profileFromDocument(data?.profile || profileDocument, email));

      try {
        await sendEmailVerification(credentials.user);
        notify("Account created. Check your inbox to verify your email.");
      } catch {
        notify("Your PizzaChamber account is ready");
      }

      return credentials.user;
    } catch (error) {
      pendingProfile.current = null;
      if (credentials?.user) {
        try {
          await deleteUser(credentials.user);
        } catch {
          setAuthError(
            "Registration was not completed and the Firebase account could not be rolled back.",
          );
        }
      }
      throw error;
    }
  };

  const resendVerificationEmail = async () => {
    if (!auth.currentUser) {
      throw new Error("Sign in to resend the verification email.");
    }
    await sendEmailVerification(auth.currentUser);
    notify("Verification email sent. Please check your inbox.");
  };

  const refreshAuthUser = async () => {
    if (!auth.currentUser) return null;
    if (typeof auth.currentUser.reload === "function") {
      await auth.currentUser.reload();
    }
    const isAdmin = await getAdminClaimStatus(auth.currentUser, true);
    const refreshed = {
      uid: auth.currentUser.uid,
      id: auth.currentUser.uid,
      name: auth.currentUser.displayName || profile.name || "Pizza Lover",
      email: auth.currentUser.email || "",
      emailVerified: Boolean(auth.currentUser.emailVerified),
      isAdmin,
    };
    setUser(refreshed);
    setAdminSession(isAdmin);
    if (refreshed.emailVerified) {
      notify("Email verified successfully");
    }
    return refreshed;
  };

  const logout = async () => {
    await signOut(auth);
    setUser(null);
    setAdminSession(false);
    setOrders([]);
    setAdminOrders([]);
    setInventory([]);
    setCustomers([]);
    setProfile(defaultProfile);
    window.localStorage.removeItem("pizzachamber-profile");
    notify("You have been signed out");
  };

  const resetPassword = async (email) => {
    setAuthError("");
    await sendPasswordResetEmail(auth, email);
  };

  const updateProfile = async (nextProfile) => {
    if (!user?.uid) throw new Error("A signed-in user is required to update a profile.");

    const existingAddress =
      typeof profile.defaultAddress === "object" && profile.defaultAddress
        ? profile.defaultAddress
        : {};
    const defaultAddress = {
      ...existingAddress,
      line1: nextProfile.address,
      line2: existingAddress.line2 || null,
      city: existingAddress.city || "",
      postalCode: existingAddress.postalCode || "",
      instructions: existingAddress.instructions || null,
    };

    const data = await apiRequest("/profile", {
      method: "PUT",
      authRequired: true,
      body: {
        name: nextProfile.name,
        email: nextProfile.email,
        phone: nextProfile.phone,
        defaultAddress,
      },
    });

    const syncedProfile = profileFromDocument(data?.profile || {
      ...nextProfile,
      defaultAddress,
    }, nextProfile.email);
    setProfile(syncedProfile);
    setUser((current) =>
      current
        ? { ...current, name: syncedProfile.name, email: syncedProfile.email }
        : current,
    );
    notify("Profile updated");
  };

  const updateOrderStatus = async (orderId, status) => {
    const data = await apiRequest(`/admin/orders/${orderId}/status`, {
      method: "PATCH",
      authRequired: true,
      body: { status },
    });

    setAdminOrders((current) =>
      current.map((order) => (order.id === orderId ? data.order : order)),
    );
    setOrders((current) =>
      current.map((order) => (order.id === orderId ? data.order : order)),
    );
    notify(`Order ${orderId} updated`);
    return data.order;
  };

  const updateInventory = async (inventoryId, changeOrUpdates) => {
    const body =
      typeof changeOrUpdates === "number"
        ? { delta: changeOrUpdates }
        : changeOrUpdates;

    const data = await apiRequest(`/admin/inventory/${inventoryId}`, {
      method: "PATCH",
      authRequired: true,
      body,
    });

    setInventory((current) =>
      current.map((item) => (item.id === inventoryId ? data.item : item)),
    );
    notify(`${data.item.name} stock updated`);
    return data.item;
  };

  const triggerLowStockCheck = async (force = false) => {
    const result = await apiRequest("/admin/inventory/check-low-stock", {
      method: "POST",
      authRequired: true,
      body: { force },
    });
    if (result.emailSent) {
      notify(`Low-stock email sent for ${result.alertedItems.length} item(s)`);
    } else if (result.lowStockItems?.length) {
      notify(`${result.lowStockItems.length} item(s) below threshold (${result.reason})`);
    } else {
      notify("All inventory levels are above threshold");
    }
    return result;
  };

  const saveProduct = async (product) => {
    const exists = products.some((item) => item.id === product.id);
    const data = exists
      ? await apiRequest(`/admin/products/${product.id}`, {
          method: "PUT",
          authRequired: true,
          body: product,
        })
      : await apiRequest("/admin/products", {
          method: "POST",
          authRequired: true,
          body: product,
        });

    setProducts((current) => {
      const hasProduct = current.some((item) => item.id === data.product.id);
      return hasProduct
        ? current.map((item) => (item.id === data.product.id ? data.product : item))
        : [...current, data.product];
    });
    notify(`${data.product.name} saved`);
    return data.product;
  };

  const deleteProduct = async (productId) => {
    await apiRequest(`/admin/products/${productId}`, {
      method: "DELETE",
      authRequired: true,
    });
    setProducts((current) => current.filter((item) => item.id !== productId));
    notify("Product removed");
  };

  const updateCustomer = async (customerId, updates) => {
    const data = await apiRequest(`/admin/customers/${customerId}`, {
      method: "PATCH",
      authRequired: true,
      body: updates,
    });
    setCustomers((current) =>
      current.map((customer) => (customer.id === customerId ? data.customer : customer)),
    );
    notify("Customer updated");
    return data.customer;
  };

  const loginAdmin = async ({ email, password }) => {
    setAuthError("");
    await setPersistence(auth, browserSessionPersistence);
    const credentials = await signInWithEmailAndPassword(auth, email, password);

    try {
      await apiRequest("/admin/session", {
        authRequired: true,
        forceRefreshToken: true,
      });
      setAdminSession(true);
      await refreshAdminData();
      notify("Admin session authenticated");
      return credentials.user;
    } catch (error) {
      await signOut(auth);
      setAdminSession(false);
      if (error.status === 403) {
        throw new Error("This account does not have administrator privileges.", {
          cause: error,
        });
      }
      throw error;
    }
  };

  const logoutAdmin = async () => {
    await logout();
  };

  const value = {
    cart,
    favorites,
    user,
    authLoading,
    authError,
    profile,
    orders,
    products,
    inventory,
    customers,
    adminOrders,
    adminSession,
    toast,
    cartCount: cart.reduce((total, item) => total + item.quantity, 0),
    cartSubtotal: cart.reduce((total, item) => total + item.price * item.quantity, 0),
    addToCart,
    updateQuantity,
    removeFromCart,
    clearCart,
    createOrder,
    createRazorpayOrder,
    verifyRazorpayPayment,
    refreshOrders,
    toggleFavorite,
    login,
    register,
    resendVerificationEmail,
    refreshAuthUser,
    logout,
    resetPassword,
    updateProfile,
    updateOrderStatus,
    updateInventory,
    triggerLowStockCheck,
    saveProduct,
    deleteProduct,
    updateCustomer,
    loginAdmin,
    logoutAdmin,
    refreshAdminData,
    notify,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}
