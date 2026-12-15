import { render } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { AppProvider } from "../context/AppContext";
import { resetApiMock } from "./apiMock";
import { resetFirebaseMock } from "./firebaseMock";
import LandingPage from "../pages/LandingPage";
import Menu from "../pages/Menu";
import PizzaBuilder from "../pages/PizzaBuilder";
import Cart from "../pages/Cart";
import Checkout from "../pages/Checkout";
import Login from "../pages/auth/Login";
import Register from "../pages/auth/Register";
import ForgotPassword from "../pages/auth/ForgotPassword";
import Dashboard from "../pages/Dashboard";
import Admin from "../pages/Admin";

export function renderRoute(route) {
  return render(
    <AppProvider>
      <MemoryRouter initialEntries={[route]}>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/menu" element={<Menu />} />
          <Route path="/build-pizza" element={<PizzaBuilder />} />
          <Route path="/cart" element={<Cart />} />
          <Route path="/checkout" element={<Checkout />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/admin" element={<Admin />} />
        </Routes>
      </MemoryRouter>
    </AppProvider>,
  );
}

export function resetDemoStorage() {
  window.localStorage.clear();
  window.sessionStorage.clear();
  resetFirebaseMock();
  resetApiMock();
}
