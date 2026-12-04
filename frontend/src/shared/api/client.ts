// Optional artificial latency (see frontend/.env.development) to make loading states visible.
const fakeDelayMs = Number(import.meta.env.VITE_FAKE_DELAY_MS) || 0;

/** Body of every error response from the API. */
export interface ApiError { error: string }

// JSON fetch wrapper: throws the API's { error } message on non-2xx responses.
export async function request<T>(path: string, options?: RequestInit): Promise<T> {
  if (fakeDelayMs > 0) await new Promise((r) => setTimeout(r, fakeDelayMs));
  let res: Response;
  try {
    res = await fetch(path, { headers: { 'Content-Type': 'application/json' }, ...options });
  } catch {
    throw new Error('sin conexión con el servidor');
  }
  const data: unknown = await res.json().catch(() => null); // e.g. proxy error pages have no JSON body
  if (!res.ok) throw new Error((data as Partial<ApiError> | null)?.error ?? `error del servidor (${res.status})`);
  return data as T;
}
