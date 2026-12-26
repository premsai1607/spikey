import { connection } from "next/server";
import type { Catalog } from "./types";

/** Live prices for the public pages. Null when the Backend is down, so that the site itself still opens. */
export async function publicCatalog(): Promise<Catalog | null> {
  await connection();
  return fetch(`${process.env.API_URL ?? "http://127.0.0.1:4000"}/api/catalog`).then((res) => (res.ok ? res.json() : null)).catch(() => null);
}
