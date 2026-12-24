import useSWR, { type SWRConfiguration } from "swr";

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

// Backend se baat. Ghalati ka message backend se aata hai aur seedha user ko dikhaya ja sakta hai.
export async function api<T>(path: string, options: { method?: "POST" | "PATCH" | "PUT"; body?: unknown } = {}): Promise<T> {
  const { method, body } = options;
  let response: Response;
  try {
    response = await fetch(`/api${path}`, method && { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body ?? {}) });
  } catch {
    throw new ApiError(0, "No connection. Check your internet and try again.");
  }
  const data = await response.json().catch(() => null);
  if (!response.ok || data === null) throw new ApiError(response.status, data?.error ?? "Something went wrong. Please try again.");
  return data;
}

// path null: abhi kuch nahi mangwana.
export function useApi<T>(path: string | null, config?: SWRConfiguration<T, ApiError>) {
  return useSWR<T, ApiError>(path, (p: string) => api<T>(p), config);
}

// Login ya logout ke baad poora page load: pichle user ka koi data browser ki memory mein na rahe.
export function openFresh(path: string): void {
  window.location.assign(path);
}

export function errorText(error: unknown): string {
  return error instanceof ApiError ? error.message : "Something went wrong. Please try again.";
}
