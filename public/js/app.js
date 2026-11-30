import { buildModel } from "./stats.js";
import { icon, enhance, ago, esc, CREST } from "./ui.js";
import * as V from "./views.js";
import { lineupView, lineupMount, isEditing } from "./lineup.js";

const NAV = [
  ["club", "Club", "club"], ["plantilla", "Plantilla", "squad"], ["ranking", "Ranking", "rank"],
  ["partidos", "Partidos", "calendar"], ["analisis", "Análisis", "lab"], ["alineacion", "Alineación", "pitch"],
];
const S = { raw: null, M: null, lineup: null, meta: {}, live: false, dataV: -1, lineupV: -1, lastNewAt: 0, route: "" };
const $ = (s) => document.querySelector(s);

/* ---------- Datos ---------- */
async function loadData() {
  try {
    const r = await fetch("/api/data", { cache: "no-store" });
    if (r.ok) {
      const j = await r.json();
      S.live = true;
      if (!j.empty) return setData(j);
      S.meta = j.meta || {};
    }
  } catch {}
  const seed = await fetch("/data/seed.json").then((r) => r.json());
  setData(seed, true);
}
function setData(j, isSeed) {
  S.raw = j;
  S.M = buildModel(j);
  S.meta = { ...S.meta, ...(j.meta || {}) };
  if (!isSeed) S.dataV = (j.meta && j.meta.dataV) || 0;
}

/* ---------- Tiempo real ---------- */
let pulseTimer;
async function pulse() {
  clearTimeout(pulseTimer);
  if (!S.live) return;
  try {
    const r = await fetch("/api/pulse", { cache: "no-store" });
    if (r.ok) {
      const j = await r.json();
      S.meta = j.meta || S.meta;
      S.netOk = true;
      if ((j.meta.dataV || 0) !== S.dataV && j.meta.syncedAt) {
        const prevIds = new Set(S.M.matches.map((m) => m.id));
        const d = await fetch("/api/data", { cache: "no-store" }).then((x) => x.json());
        if (!d.empty) {
          setData(d);
          const fresh = S.M.matches.find((m) => !prevIds.has(m.id));
          if (fresh && S.booted) newMatchToast(fresh);
          softRender();
        }
      }
      const l = j.lineup;
      if (l && l.v !== S.lineupV) {
        const prev = S.lineup;
        S.lineup = l; S.lineupV = l.v;
        if (S.booted && S.route === "alineacion" && !isEditing()) { softRender(); flashChanged(prev, l); if (prev) toast("La alineación cambió", l.por ? `La actualizó ${l.por}.` : "Mírala en la cancha."); }
      }
    } else S.netOk = false;
  } catch { S.netOk = false; }
  status();
  pulseTimer = setTimeout(pulse, document.hidden ? 30000 : S.route === "alineacion" ? 4000 : 8000);
}
document.addEventListener("visibilitychange", () => { if (!document.hidden) pulse(); });

function flashChanged(prev, next) {
  if (!prev) return;
  (next.slots || []).forEach((s, i) => {
    const before = prev.slots && prev.slots[i] && prev.slots[i].player;
    if (before !== s.player || prev.formation !== next.formation) document.querySelector(`[data-slot="${i}"]`)?.classList.add("flash");
  });
}

function status() {
  const at = S.meta.syncedAt || (S.M && S.M.fetchedAt);
  const on = S.live && S.netOk !== false;
  const txt = on ? `En vivo · ${ago(at)}` : `Datos ${ago(at)}`;
  document.querySelectorAll("[data-live]").forEach((el) => { el.classList.toggle("off", !on); el.querySelector("span").textContent = el.dataset.live === "short" ? (on ? "En vivo" : "Sin conexión") : txt; el.title = txt; });
}
setInterval(status, 30000);

/* ---------- UI compartida ---------- */
let toastTimer;
function toast(title, text) {
  let t = $("#toast");
  if (!t) { t = document.createElement("div"); t.id = "toast"; t.className = "glass toast"; t.setAttribute("role", "status"); document.body.append(t); }
  t.innerHTML = `<img src="${CREST}" alt=""><div><b>${esc(title)}</b><span>${esc(text)}</span></div>`;
  requestAnimationFrame(() => t.classList.add("show"));
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove("show"), 5200);
}
function newMatchToast(m) {
  const w = { W: "Victoria", D: "Empate", L: "Derrota" }[m.res];
  toast(`${w} ${m.gf}-${m.ga}`, `Nuevo partido contra ${m.opp.name}. Estadísticas actualizadas.`);
}

let lastFocus;
function openSheet(html, mount) {
  closeSheet(true);
  lastFocus = document.activeElement;
  const bg = document.createElement("div"); bg.className = "sheet-bg"; bg.id = "sheet-bg";
  const sh = document.createElement("div"); sh.className = "glass pad sheet"; sh.id = "sheet"; sh.setAttribute("role", "dialog"); sh.setAttribute("aria-modal", "true");
  sh.innerHTML = `<button class="x" aria-label="Cerrar">${icon("close")}</button>${html}`;
  document.body.append(bg, sh);
  requestAnimationFrame(() => { bg.classList.add("open"); sh.classList.add("open"); });
  bg.addEventListener("click", () => closeSheet());
  sh.querySelector(".x").addEventListener("click", () => closeSheet());
  sh.querySelector(".x").focus({ preventScroll: true });
  mount && mount(sh);
  enhance(sh);
}
function closeSheet(instant) {
  const bg = $("#sheet-bg"), sh = $("#sheet");
  if (!sh) return;
  if (instant) { bg.remove(); sh.remove(); return; }
  bg.classList.remove("open"); sh.classList.remove("open");
  setTimeout(() => { bg.remove(); sh.remove(); }, 380);
  lastFocus && lastFocus.focus && lastFocus.focus({ preventScroll: true });
}
document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeSheet(); });

/* ---------- Navegación ---------- */
function parse() {
  const h = decodeURI(location.hash.replace(/^#\/?/, ""));
  const [path, qs] = h.split("?");
  const parts = path.split("/").filter(Boolean).map((x) => { try { return decodeURIComponent(x); } catch { return x; } });
  return { name: parts[0] || "club", parts, q: new URLSearchParams(qs || "") };
}
function go(hash, keepScroll) {
  keepScroll ? history.replaceState(null, "", hash) : history.pushState(null, "", hash);
  render({ keepScroll });
}
window.addEventListener("hashchange", () => render({}));

function viewFor(r) {
  const M = S.M;
  switch (r.name) {
    case "plantilla": return [V.squadView(M, r.q), (root) => V.squadMount(root, go)];
    case "jugador": return [V.playerView(M, r.parts[1]), null];
    case "ranking": return [V.rankingView(M, r.q), (root) => V.rankingMount(root, go)];
    case "partidos": return [V.matchesView(M, r.q), (root) => V.matchesMount(root, go)];
    case "analisis": return [V.labView(M), null];
    case "duelo": return [V.duelView(M, r.parts[1], r.parts[2]), (root) => V.duelMount(root, go)];
    case "alineacion": return [lineupView(M, S.lineup), (root) => lineupMount(root, lineupCtx)];
    default: return [V.clubView(M), null];
  }
}
const lineupCtx = {
  get M() { return S.M; }, get lineup() { return S.lineup; },
  openSheet, closeSheet, toast,
  rerender: () => softRender(),
  setLineup: (l) => { S.lineup = l; S.lineupV = l.v; softRender(); },
};

const TITLES = { club: "Club", plantilla: "Plantilla", jugador: "Jugador", ranking: "Ranking", partidos: "Partidos", analisis: "Análisis", duelo: "Duelo", alineacion: "Alineación del día" };

function paint(r) {
  const [html, mount] = viewFor(r);
  const root = $("#view");
  root.innerHTML = html + V.footer(S.M, S.meta);
  mount && mount(root);
  root.querySelectorAll("[data-match]").forEach((b) => b.addEventListener("click", () => {
    const m = S.M.matches.find((x) => x.id === b.dataset.match);
    if (m) openSheet(V.matchSheet(m));
  }));
  const nav = r.name === "jugador" || r.name === "duelo" ? "plantilla" : r.name;
  document.querySelectorAll("[data-nav]").forEach((a) => a.dataset.nav === nav ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"));
  const who = r.name === "jugador" && S.M.byTag[r.parts[1]] ? S.M.byTag[r.parts[1]].pro + " · " : "";
  document.title = `${who}${TITLES[r.name] || "Club"} · Paraquitos FC`;
  enhance(root);
}

function render({ keepScroll } = {}) {
  if (!S.M) return;
  const r = parse();
  const changed = r.name !== S.route || r.parts.join("/") !== S.lastParts;
  S.route = r.name; S.lastParts = r.parts.join("/");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const run = () => { paint(r); if (changed && !keepScroll) window.scrollTo({ top: 0, behavior: "instant" }); };
  if (changed && document.startViewTransition && !reduce && S.booted) document.startViewTransition(run);
  else if (changed && S.booted) { run(); const v = $("#view"); v.classList.remove("fallback-in"); void v.offsetWidth; v.classList.add("fallback-in"); }
  else run();
  if (changed) { clearTimeout(pulseTimer); pulseTimer = setTimeout(pulse, r.name === "alineacion" ? 800 : 8000); }
}
// Re-pintado silencioso para cambios en vivo (conserva el scroll).
function softRender() { const y = scrollY; paint(parse()); window.scrollTo(0, y); status(); }

/* ---------- Arranque ---------- */
function chrome() {
  const links = (cls) => NAV.map(([k, l, ic]) => `<a href="#/${k === "club" ? "" : k}" data-nav="${k}">${icon(ic)}<span>${l}</span></a>`).join("");
  $("#nav").innerHTML = links() + `<a href="#/duelo" data-nav="duelo">${icon("swap")}<span>Duelo</span></a>`;
  $("#tabbar").innerHTML = links();
}

async function boot() {
  chrome();
  await loadData();
  try {
    const l = S.live ? await fetch("/api/lineup", { cache: "no-store" }).then((r) => (r.ok ? r.json() : {})) : {};
    if (l.lineup) { S.lineup = l.lineup; S.lineupV = l.lineup.v; }
  } catch {}
  S.lastNewAt = (S.meta.lastNew && S.meta.lastNew.at) || 0;
  render();
  S.booted = true;
  status();
  pulse();
}
boot();
