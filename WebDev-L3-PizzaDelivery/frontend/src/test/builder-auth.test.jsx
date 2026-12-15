import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  browserLocalPersistence,
  browserSessionPersistence,
  emitAuthState,
  getMockDocument,
  persistenceCalls,
  seedMockUser,
  setDeferAuthEmission,
  setMockUserVerified,
  verificationCalls,
} from "./firebaseMock";
import { renderRoute, resetDemoStorage } from "./testUtils";

vi.mock("../components/pizza/Hero3D", () => ({
  default: () => <div>Hero preview</div>,
}));

vi.mock("../components/pizza/PizzaScene", () => ({
  default: () => <div>Pizza preview</div>,
}));

describe("builder and firebase authentication", () => {
  beforeEach(() => {
    resetDemoStorage();
  });

  it("customizes a pizza, applies the offer, and resets the builder", async () => {
    const user = userEvent.setup();
    renderRoute("/build-pizza?offer=custom");

    await user.click(screen.getByRole("button", { name: /Thin & Crispy/ }));
    await user.click(screen.getByRole("button", { name: "Continue" }));
    await user.click(screen.getByRole("button", { name: /Basil Pesto/ }));
    await user.click(screen.getByRole("button", { name: "Continue" }));
    await user.click(screen.getByRole("button", { name: /Cheddar/ }));
    await user.click(screen.getByRole("button", { name: "Continue" }));

    for (const name of ["Tomato", "Mushroom", "Bell Pepper", "Onion"]) {
      await user.click(screen.getByRole("button", { name: new RegExp(name) }));
    }
    await user.click(screen.getByRole("button", { name: /5Review/ }));
    await screen.findByRole("heading", { name: "Review" });

    expect(screen.getAllByText("Vegetables").at(-1).parentElement).toHaveTextContent(
      "Tomato, Mushroom, Bell Pepper, Red Onion",
    );
    expect(screen.getByText("-₹100")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Start over" }));
    expect(screen.getByText("Step 1 of 5")).toBeInTheDocument();
  });

  it("supports registration with email verification, Firestore profile creation without uid, logout cleanup, and Remember Me persistence", async () => {
    const user = userEvent.setup();
    renderRoute("/register");

    await user.type(screen.getByPlaceholderText("Full Name"), "Pizza Tester");
    await user.type(screen.getByPlaceholderText("Email Address"), "tester@example.com");
    await user.type(screen.getByPlaceholderText("Password"), "password123");
    await user.type(screen.getByPlaceholderText("Confirm Password"), "password123");
    await user.click(screen.getByRole("button", { name: "Create account" }));

    await screen.findByRole("heading", { name: /Welcome back, Pizza Tester/ });
    expect(verificationCalls).toContain("tester@example.com");
    expect(screen.getByText("Verify your email address")).toBeInTheDocument();

    setMockUserVerified("tester@example.com", true);
    await user.click(screen.getByRole("button", { name: "I've verified" }));
    expect(screen.queryByText("Verify your email address")).not.toBeInTheDocument();

    const createdProfile = getMockDocument("users/uid-1");
    expect(createdProfile).toMatchObject({
      name: "Pizza Tester",
      email: "tester@example.com",
      rewardsPoints: 0,
    });
    expect(createdProfile).not.toHaveProperty("uid");
    expect(JSON.parse(localStorage.getItem("pizzachamber-profile")).name).toBe("Pizza Tester");

    await user.click(screen.getByRole("button", { name: "Logout" }));
    await screen.findByRole("heading", { name: "Sign In" });
    expect(localStorage.getItem("pizzachamber-profile")).toBeNull();

    // Sign in with Remember Me checked -> browserLocalPersistence
    await user.type(screen.getByPlaceholderText("Email Address"), "tester@example.com");
    await user.type(screen.getByPlaceholderText("Password"), "password123");
    await user.click(screen.getByLabelText("Remember me"));
    await user.click(screen.getByRole("button", { name: "Sign in" }));

    await screen.findByRole("heading", { name: /Welcome back/ });
    expect(persistenceCalls.at(-1)).toBe(browserLocalPersistence);

    await user.click(screen.getByRole("button", { name: "Logout" }));
    await screen.findByRole("heading", { name: "Sign In" });

    // Sign in with Remember Me unchecked -> browserSessionPersistence
    await user.type(screen.getByPlaceholderText("Email Address"), "tester@example.com");
    await user.type(screen.getByPlaceholderText("Password"), "password123");
    await user.click(screen.getByRole("button", { name: "Sign in" }));

    await screen.findByRole("heading", { name: /Welcome back/ });
    expect(persistenceCalls.at(-1)).toBe(browserSessionPersistence);
  }, 15000);

  it("waits for authLoading before redirecting and restores an authenticated dashboard session", async () => {
    seedMockUser({
      uid: "restored-1",
      email: "restored@example.com",
      displayName: "Restored User",
      emailVerified: true,
      profile: {
        name: "Restored User",
        email: "restored@example.com",
        phone: "9999999999",
        defaultAddress: { line1: "22 Baker Street" },
        rewardsPoints: 0,
      },
    });
    setDeferAuthEmission(true);

    renderRoute("/dashboard");

    expect(screen.getByLabelText("Loading account")).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Sign In" })).not.toBeInTheDocument();

    await act(async () => {
      emitAuthState({
        uid: "restored-1",
        email: "restored@example.com",
        displayName: "Restored User",
        emailVerified: true,
      });
    });

    await screen.findByRole("heading", { name: /Welcome back, Restored User/ });
  });

  it("redirects unauthenticated users to login after authLoading resolves", async () => {
    setDeferAuthEmission(true);
    renderRoute("/dashboard");

    expect(screen.getByLabelText("Loading account")).toBeInTheDocument();

    await act(async () => {
      emitAuthState(null);
    });

    await screen.findByRole("heading", { name: "Sign In" });
  });

  it("exposes user Login/Register in navbar and separates Admin Portal into the footer", async () => {
    const user = userEvent.setup();
    renderRoute("/");

    const nav = screen.getByRole("navigation", { name: "Main navigation" });
    expect(within(nav).getByRole("link", { name: "Sign in" })).toHaveAttribute("href", "/login");
    expect(within(nav).getByRole("link", { name: "Sign Up" })).toHaveAttribute("href", "/register");
    expect(within(nav).queryByRole("link", { name: /admin/i })).not.toBeInTheDocument();

    // Verify mobile navigation drawer also provides Sign In and Sign Up
    await user.click(within(nav).getByRole("button", { name: "Toggle navigation" }));
    expect(screen.getAllByRole("link", { name: "Sign Up" }).length).toBeGreaterThanOrEqual(2);

    // Verify Register flow has no link to Admin Portal
    await user.click(within(nav).getByRole("link", { name: "Sign Up" }));
    await screen.findByRole("heading", { name: "Sign Up" });
    expect(screen.queryByRole("link", { name: /admin/i })).not.toBeInTheDocument();

    // Navigate back home and verify Footer discreet Admin portal leads to Admin sign in
    await user.click(screen.getByRole("link", { name: "Home" }));
    const footer = await screen.findByRole("contentinfo");
    const adminLink = within(footer).getByRole("link", { name: "Admin portal" });
    expect(adminLink).toHaveAttribute("href", "/admin");

    await user.click(adminLink);
    await screen.findByRole("heading", { name: "Admin sign in" });
    expect(screen.queryByRole("link", { name: /register|sign up/i })).not.toBeInTheDocument();
  });
});
