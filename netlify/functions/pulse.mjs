import { getMeta, getLineup } from "../lib/store.mjs";
import { tryServerRefresh } from "../lib/refresh.mjs";
import { json } from "../lib/http.mjs";

// Latido liviano: versión de datos + alineación. La CDN lo cachea 3 s,
// así cientos de dispositivos consultando cuestan casi nada.
export default async (req, context) => {
  const [meta, lineup] = await Promise.all([getMeta(), getLineup()]);
  if (context && typeof context.waitUntil === "function") context.waitUntil(tryServerRefresh().catch(() => {}));
  return json({ meta, lineup, now: Date.now() }, 200, "public, s-maxage=3, stale-while-revalidate=5");
};
export const config = { path: "/api/pulse" };
