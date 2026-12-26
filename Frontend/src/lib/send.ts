/** Calls the Backend from the browser. next.config.ts forwards /api to it. Throws an Error with a message fit to show. */
export async function send<T = void>(method: "GET" | "POST" | "PATCH" | "PUT" | "DELETE", path: string, body?: unknown): Promise<T> {
  const res = await fetch(`/api${path}`, { method, headers: body === undefined ? undefined : { "Content-Type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
  const data = await res?.json().catch(() => null);
  // A full page load on purpose: it also drops everything cached for the old session.
  // eslint-disable-next-line @next/next/no-location-assign-relative-destination
  if (res?.status === 401 && !path.startsWith("/auth/")) location.assign("/login");
  if (!res?.ok) throw new Error(data?.error ?? "Could not reach the server. Please try again.");
  return data;
}

export const errorText = (err: unknown) => (err instanceof Error ? err.message : "Something went wrong. Please try again.");
