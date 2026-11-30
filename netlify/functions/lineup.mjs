import { getLineup, saveLineup } from "../lib/store.mjs";
import { json, sameSecret } from "../lib/http.mjs";

const clean = (s, max) => String(s ?? "").replace(/[<>]/g, "").slice(0, max);

export default async (req) => {
  if (req.method === "GET") return json({ lineup: await getLineup() }, 200, "public, s-maxage=3");
  if (req.method !== "PUT" && req.method !== "POST") return json({ error: "Método no permitido" }, 405);

  const pin = process.env.LINEUP_PIN;
  if (!pin) return json({ error: "Falta configurar LINEUP_PIN en Netlify" }, 500);
  if (!sameSecret(req.headers.get("x-pin"), pin)) return json({ error: "PIN incorrecto" }, 401);

  let body;
  try { body = await req.json(); } catch { return json({ error: "JSON inválido" }, 400); }
  if (body && body.check) return json({ ok: true });

  const slots = Array.isArray(body.slots) ? body.slots.slice(0, 11) : [];
  const lineup = {
    formation: clean(body.formation, 12),
    rival: clean(body.rival, 40),
    hora: clean(body.hora, 20),
    nota: clean(body.nota, 240),
    capitan: clean(body.capitan, 40),
    slots: slots.map((s) => ({ pos: clean(s && s.pos, 6), player: clean(s && s.player, 40), guest: !!(s && s.guest) })),
    banca: (Array.isArray(body.banca) ? body.banca : []).slice(0, 12).map((p) => clean(p, 40)).filter(Boolean),
    por: clean(body.por, 30),
  };
  return json({ lineup: await saveLineup(lineup) });
};
export const config = { path: "/api/lineup" };
