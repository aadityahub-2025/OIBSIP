import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { seedMockUser, setMockCurrentUser } from "./firebaseMock";
import { renderRoute, resetDemoStorage } from "./testUtils";

const openRazorpayCheckoutMock = vi.fn();

vi.mock("../services/razorpay", () => ({
  openRazorpayCheckout: (...args) => openRazorpayCheckoutMock(...args),
}));

vi.mock("../components/pizza/Hero3D", () => ({
  default: () => <div>Hero preview</div>,
}));

vi.mock("../components/pizza/PizzaScene", () => ({
  default: () => <div>Pizza preview</div>,
}));

describe("commerce workflows", () => {
  beforeEach(() => {
    resetDemoStorage();
    openRazorpayCheckoutMock.mockReset();
  });

  it("persists cart quantity changes with accessible decrease control", async () => {
    const user = userEvent.setup();
    renderRoute("/menu");

    await user.click(
      (await screen.findAllByRole("button", { name: "Add", exact: true }))[0],
    );
    await user.click(screen.getByRole("link", { name: /Shopping cart with 1 items/ }));

    const decreaseButton = screen.getByRole("button", {
      name: "Decrease Smoked Margherita quantity",
    });
    expect(decreaseButton).toHaveAttribute("aria-label", "Decrease Smoked Margherita quantity");

    await user.click(
      screen.getByRole("button", { name: "Increase Smoked Margherita quantity" }),
    );

    const quantityGroup = screen.getByRole("group", {
      name: "Quantity for Smoked Margherita",
    });
    expect(within(quantityGroup).getByText("2")).toBeInTheDocument();

    window.dispatchEvent(new Event("storage"));
    await waitFor(() => {
      expect(JSON.parse(localStorage.getItem("pizzachamber-cart"))[0].quantity).toBe(2);
    });
  });

  it("redirects unauthenticated checkout to login", async () => {
    localStorage.setItem(
      "pizzachamber-cart",
      JSON.stringify([
        { id: "smoked-margherita", name: "Smoked Margherita", price: 449, quantity: 1 },
      ]),
    );

    renderRoute("/checkout");
    await screen.findByRole("heading", { name: "Sign In" });
  });

  it("blocks checkout until user email is verified", async () => {
    const unverified = seedMockUser({
      uid: "unverified-checkout",
      email: "unverified@example.com",
      displayName: "Unverified Customer",
      emailVerified: false,
      profile: {
        name: "Unverified Customer",
        email: "unverified@example.com",
        phone: "",
        defaultAddress: null,
        rewardsPoints: 0,
      },
    });
    setMockCurrentUser(unverified);
    localStorage.setItem(
      "pizzachamber-cart",
      JSON.stringify([
        { id: "smoked-margherita", name: "Smoked Margherita", price: 449, quantity: 1 },
      ]),
    );

    renderRoute("/checkout");
    await screen.findByText("Email verification required");
    expect(screen.getByRole("button", { name: "Pay with Razorpay" })).toBeDisabled();
  });

  it("completes Razorpay test-mode checkout, clears cart, and displays the order on dashboard", async () => {
    const seeded = seedMockUser({
      uid: "checkout-user",
      email: "test@example.com",
      displayName: "Test Customer",
      emailVerified: true,
      profile: {
        name: "Test Customer",
        email: "test@example.com",
        phone: "9876543210",
        defaultAddress: null,
        rewardsPoints: 0,
      },
    });
    setMockCurrentUser(seeded);

    openRazorpayCheckoutMock.mockImplementation(async ({ razorpayOrderId }) => ({
      razorpay_order_id: razorpayOrderId,
      razorpay_payment_id: "pay_test_123",
      razorpay_signature: "mock_sig",
    }));

    const user = userEvent.setup();
    renderRoute("/menu");

    await user.click(
      (await screen.findAllByRole("button", { name: "Add", exact: true }))[0],
    );
    await user.click(screen.getByRole("link", { name: /Shopping cart with 1 items/ }));
    await user.click(screen.getByRole("link", { name: "Proceed to checkout" }));

    await user.type(await screen.findByLabelText("Full name"), "Test Customer");
    await user.type(screen.getByLabelText("Phone number"), "9876543210");
    await user.type(screen.getByLabelText("Street address"), "10 Test Street");
    await user.type(screen.getByLabelText("City"), "Mumbai");
    await user.type(screen.getByLabelText("Postal code"), "400001");
    await user.click(screen.getByRole("button", { name: "Pay with Razorpay" }));

    await screen.findByRole("heading", { name: "Order confirmed" });
    expect(openRazorpayCheckoutMock).toHaveBeenCalledTimes(1);
    expect(screen.getByText(/paid via Razorpay test mode/i)).toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem("pizzachamber-cart"))).toEqual([]);

    await user.click(screen.getByRole("link", { name: "View dashboard" }));
    await screen.findByRole("heading", { name: /Welcome back, Test Customer/ });
    expect(screen.getAllByText("Order Received", { exact: true }).length).toBeGreaterThan(0);
  });
});
