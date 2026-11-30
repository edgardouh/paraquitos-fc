import { getKey, getMeta } from "../lib/store.mjs";
import { json } from "../lib/http.mjs";

export default async () => {
  const [snapshot, history, meta] = await Promise.all([getKey("snapshot"), getKey("matches"), getMeta()]);
  if (!snapshot) return json({ empty: true, meta }, 200, "public, s-maxage=5");
  const matches = Object.values(history || {}).sort((a, b) => b.ts - a.ts);
  return json({ snapshot, matches, meta }, 200, "public, s-maxage=15, stale-while-revalidate=30");
};
export const config = { path: "/api/data" };
