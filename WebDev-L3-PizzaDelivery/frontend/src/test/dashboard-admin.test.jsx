import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { getMockOrdersState, setMockOrderStatus } from "./apiMock";
import { getMockDocument, seedMockUser } from "./firebaseMock";
import { renderRoute, resetDemoStorage } from "./testUtils";

vi.mock("../components/pizza/Hero3D", () => ({
  default: () => <div>Hero preview</div>,
}));

describe("dashboard and admin management", () => {
  beforeEach(() => {
    resetDemoStorage();
  });

  it("syncs async Firestore profile into profileDraft, saves updates, and reflects persisted order tracking", async () => {
    seedMockUser({
      uid: "profile-uid",
      email: "profile@example.com",
      password: "password123",
      displayName: "Initial Name",
      emailVerified: true,
      profile: {
        name: "Loaded From Firestore",
        email: "profile@example.com",
        phone: "9123456789",
        defaultAddress: { line1: "42 Flame Avenue" },
        rewardsPoints: 120,
      },
    });

    const user = userEvent.setup();
    renderRoute("/login");

    await user.type(screen.getByPlaceholderText("Email Address"), "profile@example.com");
    await user.type(screen.getByPlaceholderText("Password"), "password123");
    await user.click(screen.getByRole("button", { name: "Sign in" }));

    await screen.findByRole("heading", { name: /Welcome back, Initial Name/ });
    await user.click(screen.getAllByRole("button", { name: "Profile" })[0]);

    const nameInput = screen.getByLabelText("Full name");
    expect(nameInput).toHaveValue("Loaded From Firestore");
    expect(screen.getByLabelText("Default address")).toHaveValue("42 Flame Avenue");

    await user.clear(nameInput);
    await user.type(nameInput, "Updated Customer");
    await user.click(screen.getByRole("button", { name: "Save profile" }));

    await screen.findByRole("heading", { name: /Welcome back, Updated Customer/ });
    expect(JSON.parse(localStorage.getItem("pizzachamber-profile")).name).toBe(
      "Updated Customer",
    );
    expect(getMockDocument("users/profile-uid").name).toBe("Updated Customer");
    expect(screen.getByText("Order #PC-2408")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Logout" }));
    await screen.findByRole("heading", { name: "Sign In" });
    expect(localStorage.getItem("pizzachamber-profile")).toBeNull();
  }, 15000);

  it("rejects non-admin accounts on the admin portal", async () => {
    seedMockUser({
      uid: "regular-user",
      email: "customer@example.com",
      password: "password123",
      emailVerified: true,
      admin: false,
    });

    const user = userEvent.setup();
    renderRoute("/admin");

    await user.type(await screen.findByLabelText("Admin email"), "customer@example.com");
    await user.type(screen.getByLabelText("Password"), "password123");
    await user.click(screen.getByRole("button", { name: "Sign in to admin" }));

    await screen.findByRole("alert");
    expect(screen.getByRole("alert")).toHaveTextContent(
      "This account does not have administrator privileges.",
    );
  });

  it("authenticates admin users and manages products, inventory thresholds, and order status", async () => {
    seedMockUser({
      uid: "admin-uid",
      email: "admin@pizzachamber.com",
      password: "adminpassword123",
      displayName: "Admin Staff",
      emailVerified: true,
      admin: true,
    });

    const user = userEvent.setup();
    renderRoute("/admin");

    await user.type(await screen.findByLabelText("Admin email"), "admin@pizzachamber.com");
    await user.type(screen.getByLabelText("Password"), "adminpassword123");
    await user.click(screen.getByRole("button", { name: "Sign in to admin" }));

    await screen.findByRole("heading", { name: "Overview" });

    await user.click(screen.getByRole("button", { name: "Products" }));
    const form = screen.getAllByRole("button", { name: "Add product" })[1].closest("form");
    await user.type(within(form).getByLabelText("Name"), "Test Pizza");
    await user.type(within(form).getByLabelText("Description"), "A test pizza.");
    await user.clear(within(form).getByLabelText("Price"));
    await user.type(within(form).getByLabelText("Price"), "525");
    await user.type(
      within(form).getByLabelText("Image URL"),
      "https://images.unsplash.com/photo-1574071318508-1cdbab80d002",
    );
    await user.click(within(form).getByRole("button", { name: "Add product" }));
    await screen.findByRole("heading", { name: "Test Pizza" });

    await user.click(screen.getByRole("button", { name: "Inventory" }));
    const baseCard = screen.getByText("Classic Hand-tossed Base").closest("article");
    await user.click(within(baseCard).getByRole("button", { name: "+1" }));
    await within(baseCard).findByText("46 units");

    const stockInput = within(baseCard).getByLabelText("Stock quantity for Classic Hand-tossed Base");
    await user.clear(stockInput);
    await user.type(stockInput, "15");
    await user.click(within(baseCard).getByRole("button", { name: "Save" }));
    await within(baseCard).findByText("15 units");

    await user.click(screen.getByRole("button", { name: "Orders" }));
    await user.selectOptions(
      screen.getByRole("combobox", { name: "Status for order PC-2408" }),
      "sent_to_delivery",
    );
    expect(getMockOrdersState()[0].status).toBe("sent_to_delivery");
  }, 15000);

  it("polls active orders on the customer dashboard and reflects status updates", async () => {
    seedMockUser({
      uid: "profile-uid",
      email: "profile@example.com",
      displayName: "Polling Customer",
      emailVerified: true,
      profile: {
        name: "Polling Customer",
        email: "profile@example.com",
        phone: "9123456789",
        defaultAddress: { line1: "42 Flame Avenue" },
        rewardsPoints: 120,
      },
    });

    const intervalSpy = vi.spyOn(window, "setInterval");
    try {
      const user = userEvent.setup();
      renderRoute("/login");
      await user.type(screen.getByPlaceholderText("Email Address"), "profile@example.com");
      await user.type(screen.getByPlaceholderText("Password"), "password123");
      await user.click(screen.getByRole("button", { name: "Sign in" }));

      await screen.findByText("Order #PC-2408");
      expect(screen.getAllByText("In Kitchen").length).toBeGreaterThan(0);

      const pollCall = intervalSpy.mock.calls.find(([, ms]) => ms === 5000);
      expect(pollCall).toBeDefined();

      setMockOrderStatus("PC-2408", "sent_to_delivery");
      await act(async () => {
        await pollCall[0]();
      });

      await screen.findAllByText("Sent to Delivery");
    } finally {
      intervalSpy.mockRestore();
    }
  }, 15000);
});
