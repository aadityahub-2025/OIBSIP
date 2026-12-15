import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import Hero3D from "../components/pizza/Hero3D";
import { renderRoute, resetDemoStorage } from "./testUtils";

vi.mock("@react-three/fiber", () => ({
  Canvas: () => {
    throw new Error("WebGL context unavailable");
  },
}));

vi.mock("@react-three/drei", () => ({
  Float: ({ children }) => <>{children}</>,
  Sparkles: () => null,
}));

describe("menu discovery and hero fallback", () => {
  beforeEach(() => {
    resetDemoStorage();
  });

  it("renders Hero3D safely when WebGL Canvas fails", () => {
    const consoleErrorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    try {
      render(
        <MemoryRouter>
          <Hero3D />
        </MemoryRouter>,
      );

      expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Your Pizza.Your Way.");
      expect(screen.getByAltText("PizzaChamber cinematic pizza background")).toBeInTheDocument();
    } finally {
      consoleErrorSpy.mockRestore();
    }
  });

  it("searches, filters, and sorts pizzas", async () => {
    const user = userEvent.setup();
    renderRoute("/menu");

    await screen.findByRole("heading", { name: "Find your perfect pizza" });
    await user.type(screen.getByRole("searchbox", { name: "Search pizzas" }), "garden");
    expect(screen.getByRole("heading", { name: "Garden Fire" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Smoked Margherita" })).not.toBeInTheDocument();

    await user.clear(screen.getByRole("searchbox", { name: "Search pizzas" }));
    await user.click(screen.getByRole("button", { name: "Combos" }));
    await waitFor(() => {
      expect(screen.getByText("2 pizzas found")).toBeInTheDocument();
    });
    expect(screen.getByRole("heading", { name: "Family Feast Combo" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Date Night Duo" })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "All pizzas" }));
    await user.selectOptions(screen.getByRole("combobox", { name: "Sort pizzas" }), "price-low");
    const names = screen.getAllByRole("heading", { level: 3 }).map((heading) => heading.textContent);
    expect(names[0]).toBe("Smoked Margherita");
  });

  it("supports accessible product modal keyboard behavior", async () => {
    const user = userEvent.setup();
    renderRoute("/menu");

    const detailsButton = await screen.findAllByRole("button", { name: "Details" });
    detailsButton[0].focus();
    await user.click(detailsButton[0]);

    expect(screen.getByRole("dialog", { name: /Smoked Margherita details/ })).toBeInTheDocument();
    expect(document.body.style.overflow).toBe("hidden");
    expect(screen.getByRole("button", { name: "Close details" })).toHaveFocus();

    fireEvent.keyDown(document, { key: "Escape" });
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
    expect(document.body.style.overflow).toBe("");
    expect(detailsButton[0]).toHaveFocus();
  });
});
