
import { lazy, Suspense, useEffect } from "react";
import { BrowserRouter, Route, Routes, useLocation } from "react-router-dom";
import { AppProvider } from "./context/AppContext";
import Toast from "./components/common/Toast";

const LandingPage = lazy(() => import("./pages/LandingPage"));
const Register = lazy(() => import("./pages/auth/Register"));
const Login = lazy(() => import("./pages/auth/Login"));
const ForgotPassword = lazy(() => import("./pages/auth/ForgotPassword"));
const Menu = lazy(() => import("./pages/Menu"));
const PizzaBuilder = lazy(() => import("./pages/PizzaBuilder"));
const Cart = lazy(() => import("./pages/Cart"));
const Checkout = lazy(() => import("./pages/Checkout"));
const Dashboard = lazy(() => import("./pages/Dashboard"));
const Admin = lazy(() => import("./pages/Admin"));

const pageMetadata = {
  "/": ["PizzaChamber | Your Pizza, Your Way", "Premium pizzas, custom builds and fast delivery."],
  "/menu": ["Pizza Menu | PizzaChamber", "Search and filter PizzaChamber pizzas."],
  "/build-pizza": ["Build Your Pizza | PizzaChamber", "Create a custom pizza with a live 3D preview."],
  "/cart": ["Shopping Cart | PizzaChamber", "Review and update your PizzaChamber order."],
  "/checkout": ["Checkout | PizzaChamber", "Complete your PizzaChamber order securely."],
  "/login": ["Sign In | PizzaChamber", "Sign in to your PizzaChamber account."],
  "/register": ["Sign Up | PizzaChamber", "Create your PizzaChamber account."],
  "/forgot-password": ["Reset Password | PizzaChamber", "Request a PizzaChamber password reset email."],
  "/dashboard": ["Customer Dashboard | PizzaChamber", "View PizzaChamber orders, rewards and favorites."],
  "/admin": ["Admin Dashboard | PizzaChamber", "Manage PizzaChamber products, inventory and orders."],
};

function PageMetadata() {
  const { pathname } = useLocation();

  useEffect(() => {
    const [title, description] =
      pageMetadata[pathname] ||
      ["Page Not Found | PizzaChamber", "The requested PizzaChamber page does not exist."];
    document.title = title;

    let descriptionTag = document.querySelector('meta[name="description"]');
    if (!descriptionTag) {
      descriptionTag = document.createElement("meta");
      descriptionTag.setAttribute("name", "description");
      document.head.appendChild(descriptionTag);
    }
    descriptionTag.setAttribute("content", description);
  }, [pathname]);

  return null;
}

function ScrollToTop() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (hash) {
      window.setTimeout(() => {
        document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: "smooth" });
      }, 0);
      return;
    }

    window.scrollTo({ top: 0, behavior: "instant" });
  }, [pathname, hash]);

  return null;
}

function PageLoader() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#0b0705] text-white">
      <div className="h-10 w-10 animate-spin rounded-full border-2 border-white/10 border-t-orange-500" aria-label="Loading page" />
    </div>
  );
}

function NotFound() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#0b0705] px-5 text-center text-white">
      <div>
        <p className="text-xs uppercase tracking-[0.3em] text-orange-500">404</p>
        <h1 className="mt-4 font-display text-5xl font-bold">This slice is missing</h1>
        <p className="mt-4 text-gray-500">The page you requested does not exist.</p>
        <a href="/" className="mt-7 inline-flex rounded-full bg-orange-600 px-6 py-3 font-semibold">Back to home</a>
      </div>
    </main>
  );
}

function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <ScrollToTop />
        <PageMetadata />
        <Suspense fallback={<PageLoader />}>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/register" element={<Register />} />
            <Route path="/login" element={<Login />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/menu" element={<Menu />} />
            <Route path="/build-pizza" element={<PizzaBuilder />} />
            <Route path="/cart" element={<Cart />} />
            <Route path="/checkout" element={<Checkout />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/admin" element={<Admin />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
        <Toast />
      </BrowserRouter>
    </AppProvider>
  );
}

export default App;
