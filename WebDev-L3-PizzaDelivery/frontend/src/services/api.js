import { auth } from "./firebase";

const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api"
).replace(/\/$/, "");

export async function apiRequest(
  path,
  { method = "GET", body, authRequired = false, forceRefreshToken = false } = {},
) {
  const headers = {
    "Content-Type": "application/json",
  };

  if (authRequired) {
    const currentUser = auth.currentUser;
    if (!currentUser || typeof currentUser.getIdToken !== "function") {
      const error = new Error("Authentication is required.");
      error.status = 401;
      throw error;
    }
    const token = await currentUser.getIdToken(forceRefreshToken);
    headers.Authorization = `Bearer ${token}`;
  }

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    });
  } catch (networkError) {
    const error = new Error(
      `Unable to reach the backend API (${API_BASE_URL}). Confirm the backend server is running and reachable.`,
      { cause: networkError },
    );
    error.code = "NETWORK_ERROR";
    throw error;
  }

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(payload?.error || "Request failed.");
    error.status = response.status;
    error.code = payload?.code;
    throw error;
  }

  return payload;
}
