// Almacenamiento: Netlify Blobs (sin base de datos, viene incluido con cada sitio de Netlify).
// En pruebas locales (PQ_LOCAL_STORE=carpeta) usa archivos JSON.
import { slimSnapshot, compactAll } from "./ea.mjs";

let storePromise;
async function store() {
  if (!storePromise) {
    storePromise = (async () => {
      if (process.env.PQ_LOCAL_STORE) {
        const fs = await import("node:fs/promises");
        const path = await import("node:path");
        const dir = process.env.PQ_LOCAL_STORE;
        await fs.mkdir(dir, { recursive: true });
        const file = (k) => path.join(dir, k.replace(/[^a-z0-9_-]/gi, "_") + ".json");
        return {
          async get(k) {
            try { return JSON.parse(await fs.readFile(file(k), "utf8")); } catch { return null; }
          },
          async set(k, v) { await fs.writeFile(file(k), JSON.stringify(v)); },
        };
      }
      const { getStore } = await import("@netlify/blobs");
      const s = getStore({ name: "paraquitos", consistency: "strong" });
      return {
        get: (k) => s.get(k, { type: "json" }),
        set: (k, v) => s.setJSON(k, v),
      };
    })();
  }
  return storePromise;
}

export async function getKey(k) { return (await store()).get(k); }
export async function setKey(k, v) { return (await store()).set(k, v); }

export async function getMeta() {
  return (await getKey("meta")) || { dataV: 0, lineupV: 0 };
}
async function bumpMeta(patch) {
  const meta = await getMeta();
  const next = { ...meta, ...patch };
  await setKey("meta", next);
  return next;
}

// Une lo recién descargado con lo que ya teníamos. EA solo devuelve los últimos
// partidos, así que el historial se va acumulando aquí con cada sincronización.
export async function ingest(payload, source) {
  const snap = slimSnapshot(payload);
  const incoming = compactAll(payload.matches);
  const history = (await getKey("matches")) || {};
  let added = 0;
  const fresh = [];
  for (const m of incoming) {
    if (!history[m.id]) { added++; fresh.push(m); }
    history[m.id] = m;
  }
  const prevSnap = await getKey("snapshot");
  const changed =
    added > 0 || !prevSnap || JSON.stringify(prevSnap.overall) !== JSON.stringify(snap.overall) ||
    JSON.stringify(prevSnap.members) !== JSON.stringify(snap.members);
  const now = Date.now();
  await setKey("snapshot", { ...snap, fetchedAt: now, source });
  if (added) await setKey("matches", history);
  const meta = await getMeta();
  const latest = fresh.sort((a, b) => b.ts - a.ts)[0] || null;
  await bumpMeta({
    dataV: changed ? (meta.dataV || 0) + 1 : meta.dataV || 0,
    syncedAt: now,
    source,
    lastNew: latest ? { id: latest.id, gf: latest.gf, ga: latest.ga, opp: latest.opp.name, res: latest.res, at: now } : meta.lastNew || null,
  });
  return { added, changed, total: Object.keys(history).length };
}

export async function markServerBlocked(err) {
  await bumpMeta({ serverBlockedAt: Date.now(), serverError: String(err && err.message || err) });
}

export async function getLineup() { return (await getKey("lineup")) || null; }
export async function saveLineup(lineup) {
  const meta = await getMeta();
  const v = (meta.lineupV || 0) + 1;
  const doc = { ...lineup, v, updatedAt: Date.now() };
  await setKey("lineup", doc);
  await bumpMeta({ lineupV: v });
  return doc;
}
