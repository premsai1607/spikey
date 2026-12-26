import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";

const API_URL = process.env.API_URL ?? "http://127.0.0.1:4000";

/** Fetches from the Backend in a server component, as the logged-in user. */
export async function api<T>(path: string): Promise<T> {
  const session = (await cookies()).get("spikey_session")?.value ?? "";
  const res = await fetch(`${API_URL}/api${path}`, { headers: { cookie: `spikey_session=${session}` } });
  if (res.status === 401) redirect("/login");
  if (res.status === 404) notFound();
  if (!res.ok) throw new Error(`GET ${path} failed with ${res.status}`);
  return res.json();
}
