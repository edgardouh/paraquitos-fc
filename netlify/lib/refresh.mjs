import { fetchAll } from "./ea.mjs";
import { ingest, getMeta, getKey, setKey, markServerBlocked } from "./store.mjs";

// Intenta leer EA desde el servidor. Si EA bloquea al servidor, el sitio sigue
// funcionando con lo que envía el sincronizador de la PC.
export async function tryServerRefresh({ force = false } = {}) {
  const now = Date.now();
  const meta = await getMeta();
  const last = (await getKey("serverTry")) || 0;
  const minGap = meta.serverBlockedAt && now - meta.serverBlockedAt < 30 * 60e3 ? 15 * 60e3 : 90e3;
  if (!force && now - last < minGap) return { skipped: true };
  if (meta.syncedAt && now - meta.syncedAt < (force ? 8 : 5) * 60e3) return { skipped: true, recent: true };
  await setKey("serverTry", now);
  try {
    const payload = await fetchAll();
    return await ingest(payload, "servidor");
  } catch (err) {
    await markServerBlocked(err);
    return { error: String(err.message || err) };
  }
}
