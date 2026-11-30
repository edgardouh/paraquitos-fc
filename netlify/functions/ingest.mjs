import { ingest } from "../lib/store.mjs";
import { json, sameSecret } from "../lib/http.mjs";

// Recibe lo que descarga el sincronizador de la PC.
export default async (req) => {
  if (req.method !== "POST") return json({ error: "Método no permitido" }, 405);
  const key = process.env.SYNC_KEY;
  if (!key) return json({ error: "Falta configurar SYNC_KEY en Netlify" }, 500);
  if (!sameSecret(req.headers.get("x-sync-key"), key)) return json({ error: "Llave incorrecta" }, 401);
  let payload;
  try { payload = await req.json(); } catch { return json({ error: "JSON inválido" }, 400); }
  if (!payload || !payload.members || !payload.overall) return json({ error: "Faltan datos" }, 400);
  const res = await ingest(payload, "sincronizador");
  return json({ ok: true, ...res });
};
export const config = { path: "/api/ingest" };
