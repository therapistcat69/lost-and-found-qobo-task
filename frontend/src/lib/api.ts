const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "/api/v1";

function toReadableNetworkError(error: unknown): Error {
  if (error instanceof TypeError) {
    return new Error("Backend unavailable. Make sure the API server is running on http://localhost:3000.");
  }

  return error instanceof Error ? error : new Error("Request failed.");
}

async function request<T>(path: string, token?: string, init?: RequestInit): Promise<T> {
  let response: Response;

  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(init?.headers ?? {})
      }
    });
  } catch (error) {
    throw toReadableNetworkError(error);
  }

  if (!response.ok) {
    const detail = await response.json().catch(() => ({ message: "Unknown request failure." }));
    throw new Error(detail.message ?? "Request failed.");
  }

  return response.json() as Promise<T>;
}

export const api = {
  get: <T>(path: string, token?: string) => request<T>(path, token),
  post: <T>(path: string, body: unknown, token?: string) =>
    request<T>(path, token, {
      method: "POST",
      body: JSON.stringify(body)
    })
};
