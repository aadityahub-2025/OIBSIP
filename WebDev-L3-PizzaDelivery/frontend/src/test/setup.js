import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach, vi } from "vitest";
import { mockApiRequest } from "./apiMock";
import {
  authMockModule,
  firestoreMockModule,
  mockAuth,
  mockDb,
  mockStorage,
} from "./firebaseMock";

vi.mock("../services/firebase", () => ({
  auth: mockAuth,
  db: mockDb,
  storage: mockStorage,
  default: {},
}));

vi.mock("../services/api", () => ({
  apiRequest: mockApiRequest,
}));

vi.mock("firebase/auth", () => authMockModule);
vi.mock("firebase/firestore", () => firestoreMockModule);

afterEach(() => {
  cleanup();
});

Object.defineProperty(window, "matchMedia", {
  writable: true,
  value: (query) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  }),
});

Object.defineProperty(window, "scrollTo", {
  writable: true,
  value: () => {},
});

class IntersectionObserverMock {
  observe() {}
  unobserve() {}
  disconnect() {}
}

Object.defineProperty(window, "IntersectionObserver", {
  writable: true,
  value: IntersectionObserverMock,
});

Object.defineProperty(globalThis, "IntersectionObserver", {
  writable: true,
  value: IntersectionObserverMock,
});

class ResizeObserverMock {
  observe() {}
  unobserve() {}
  disconnect() {}
}

Object.defineProperty(window, "ResizeObserver", {
  writable: true,
  value: ResizeObserverMock,
});
