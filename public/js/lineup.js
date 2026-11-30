import { esc, icon, ago, storage } from "./ui.js";
import { PITCH_LINES } from "./charts.js";
import { fmt } from "./stats.js";

export const FORMATIONS = {
  "4-3-3": [["POR", 50, 90], ["LI", 15, 70], ["DFC", 37, 75], ["DFC", 63, 75], ["LD", 85, 70], ["MC", 28, 50], ["MC", 50, 55], ["MC", 72, 50], ["EI", 17, 25], ["DC", 50, 17], ["ED", 83, 25]],
  "4-4-2": [["POR", 50, 90], ["LI", 15, 70], ["DFC", 37, 75], ["DFC", 63, 75], ["LD", 85, 70], ["MI", 14, 46], ["MC", 38, 51], ["MC", 62, 51], ["MD", 86, 46], ["DC", 37, 20], ["DC", 63, 20]],
  "4-2-3-1": [["POR", 50, 90], ["LI", 15, 70], ["DFC", 37, 75], ["DFC", 63, 75], ["LD", 85, 70], ["MCD", 37, 58], ["MCD", 63, 58], ["EI", 17, 35], ["MCO", 50, 37], ["ED", 83, 35], ["DC", 50, 16]],
  "4-1-2-1-2": [["POR", 50, 90], ["LI", 15, 70], ["DFC", 37, 75], ["DFC", 63, 75], ["LD", 85, 70], ["MCD", 50, 59], ["MC", 27, 47], ["MC", 73, 47], ["MCO", 50, 35], ["DC", 37, 17], ["DC", 63, 17]],
  "3-5-2": [["POR", 50, 90], ["DFC", 27, 74], ["DFC", 50, 77], ["DFC", 73, 74], ["CAI", 11, 48], ["MC", 32, 52], ["MCD", 50, 59], ["MC", 68, 52], ["CAD", 89, 48], ["DC", 37, 19], ["DC", 63, 19]],
  "3-4-3": [["POR", 50, 90], ["DFC", 27, 74], ["DFC", 50, 77], ["DFC", 73, 74], ["MI", 13, 48], ["MC", 38, 53], ["MC", 62, 53], ["MD", 87, 48], ["EI", 18, 23], ["DC", 50, 17], ["ED", 82, 23]],
  "5-3-2": [["POR", 50, 90], ["CAI", 10, 62], ["DFC", 30, 75], ["DFC", 50, 78], ["DFC", 70, 75], ["CAD", 90, 62], ["MC", 28, 47], ["MC", 50, 52], ["MC", 72, 47], ["DC", 37, 19], ["DC", 63, 19]],
};

const PIN_KEY = "pq-pin";
let draft = null;      // copia en edición
let editing = false;

function blank() {
  return { formation: "4-3-3", rival: "", hora: "", nota: "", capitan: "", banca: [], slots: FORMATIONS["4-3-3"].map(([pos]) => ({ pos, player: "", guest: false })) };
}
function normalize(l) {
  const base = l && l.formation && FORMATIONS[l.formation] ? l : { ...blank(), ...(l || {}) };
  const f = FORMATIONS[base.formation] || FORMATIONS["4-3-3"];
  const slots = f.map(([pos], i) => ({ pos, player: (base.slots && base.slots[i] && base.slots[i].player) || "", guest: !!(base.slots && base.slots[i] && base.slots[i].guest) }));
  return { ...base, slots, banca: base.banca || [] };
}
const initials = (s) => (s || "").replace(/[^A-Za-z0-9ÁÉÍÓÚÑáéíóúñ ]/g, "").slice(0, 3).toUpperCase() || "·";

export function lineupView(M, lineup) {
  const L = editing ? draft : normalize(lineup);
  const f = FORMATIONS[L.formation] || FORMATIONS["4-3-3"];
  const humans = L.slots.filter((s) => s.player);
  const members = humans.map((s) => M.byTag[s.player]).filter(Boolean);
  const avgOvr = members.length ? members.reduce((s, p) => s + p.ovr, 0) / members.length : 0;
  const avgRt = members.length ? members.reduce((s, p) => s + p.rating, 0) / members.length : 0;
  const goals = members.reduce((s, p) => s + p.g, 0);
  const has = lineup && lineup.updatedAt;
  return `
  <div class="head"><div><h1 class="h1">Alineación del día</h1>
    <p class="lead">${has ? `Actualizada ${ago(lineup.updatedAt)}${lineup.por ? ` por ${esc(lineup.por)}` : ""}. Si alguien la cambia, la ves aquí al instante sin recargar.` : "Todavía no hay alineación publicada. Quien tenga el PIN del club puede armarla y todos la verán en vivo."}</p></div>
    ${editing ? `<div style="display:flex;gap:10px"><button class="btn ghost" data-act="cancel">Cancelar</button><button class="btn" data-act="save">Publicar alineación</button></div>`
      : `<button class="btn ghost" data-act="edit">${icon("edit")} Editar alineación</button>`}
  </div>
  <div class="grid" style="grid-template-columns:minmax(0,460px) minmax(0,1fr);align-items:start" id="lu-grid">
    <div class="pitch-wrap rv">
      <div class="pitch ${editing ? "editing" : ""}" id="pitch">${PITCH_LINES}
        ${f.map(([pos, x, y], i) => { const s = L.slots[i]; const p = M.byTag[s.player]; const label = s.player ? (p ? p.pro : s.player) : "IA";
          return `<div class="slot ${s.player ? "" : "ai"} ${s.player && s.player === L.capitan ? "cap" : ""}" data-slot="${i}" style="left:${x}%;top:${y}%" ${editing ? 'role="button" tabindex="0"' : ""}>
            <span class="dot">${s.player ? (p ? p.ovr : initials(s.player)) : "IA"}</span>${s.player ? `<span class="nm">${esc(label)}</span>` : ""}<span class="ps">${pos}</span></div>`; }).join("")}
      </div>
    </div>
    <div class="grid" style="align-content:start">
      ${editing ? editPanel(L, M) : `
      <div class="glass pad rv">
        <h2 class="h2">${L.rival ? `vs ${esc(L.rival)}` : "Próximo partido"}</h2>
        <div class="facts" style="margin-top:14px">
          <div><span>Formación</span><b>${esc(L.formation)}</b></div>
          <div><span>Hora</span><b>${esc(L.hora) || "Por definir"}</b></div>
          <div><span>Capitán</span><b>${L.capitan ? esc(M.byTag[L.capitan]?.pro || L.capitan) : "—"}</b></div>
          <div><span>Jugadores humanos</span><b>${humans.length} de 11</b></div>
        </div>
        ${L.nota ? `<p style="margin-top:16px;color:var(--ink-2)">${esc(L.nota)}</p>` : ""}
      </div>
      <div class="grid g3">
        <div class="glass kpi rv"><span class="l">Media del once</span><div class="v num">${avgOvr ? fmt.dec(avgOvr, 0) : "—"}</div><p class="d">Promedio de media de los titulares del club.</p></div>
        <div class="glass kpi rv"><span class="l">Nota esperada</span><div class="v num">${avgRt ? fmt.dec(avgRt, 1) : "—"}</div><p class="d">Su nota media histórica.</p></div>
        <div class="glass kpi rv"><span class="l">Gol en cancha</span><div class="v num">${goals}</div><p class="d">Goles que suman los titulares con el club.</p></div>
      </div>
      ${L.banca && L.banca.length ? `<div class="glass pad rv"><h3 class="h3">Banca</h3><p style="margin-top:8px;color:var(--ink-2)">${L.banca.map((b) => esc(M.byTag[b]?.pro || b)).join(" · ")}</p></div>` : ""}`}
    </div>
  </div>
  <style>@media (max-width:860px){#lu-grid{grid-template-columns:1fr!important}}</style>`;
}

function editPanel(L, M) {
  const opts = (cur) => `<option value="">—</option>` + L.slots.filter((s) => s.player).map((s) => `<option value="${esc(s.player)}" ${s.player === cur ? "selected" : ""}>${esc(M.byTag[s.player]?.pro || s.player)}</option>`).join("");
  const benchable = M.players.filter((p) => !L.slots.some((s) => s.player === p.tag));
  return `<div class="glass pad">
    <p class="muted small" style="margin-bottom:14px">Toca cada posición en la cancha para elegir quién juega. Las que dejes vacías las controla la IA.</p>
    <div class="grid g2">
      <div class="field"><label for="lu-f">Formación</label><select class="input" id="lu-f">${Object.keys(FORMATIONS).map((k) => `<option ${k === L.formation ? "selected" : ""}>${k}</option>`).join("")}</select></div>
      <div class="field"><label for="lu-c">Capitán</label><select class="input" id="lu-c">${opts(L.capitan)}</select></div>
      <div class="field"><label for="lu-r">Rival</label><input class="input" id="lu-r" maxlength="40" value="${esc(L.rival)}" placeholder="Nombre del rival"></div>
      <div class="field"><label for="lu-h">Hora</label><input class="input" id="lu-h" maxlength="20" value="${esc(L.hora)}" placeholder="9:00 p. m."></div>
    </div>
    <div class="field" style="margin-top:12px"><label for="lu-n">Nota para el equipo</label><textarea class="input" id="lu-n" maxlength="240" placeholder="Instrucciones, punto de encuentro, lo que sea">${esc(L.nota)}</textarea></div>
    <div class="field" style="margin-top:12px"><label>Banca</label><div style="display:flex;flex-wrap:wrap;gap:8px">${benchable.map((p) => `<label style="display:flex;align-items:center;gap:6px;padding:7px 11px;border-radius:10px;background:var(--glass);box-shadow:inset 0 0 0 1px var(--line);font-size:13.5px;cursor:pointer"><input type="checkbox" data-bench="${esc(p.tag)}" ${L.banca.includes(p.tag) ? "checked" : ""}> ${esc(p.pro)}</label>`).join("") || '<span class="muted small">Todos están de titulares.</span>'}</div></div>
    <div class="field" style="margin-top:12px"><label for="lu-p">Tu nombre (se muestra como quien la publicó)</label><input class="input" id="lu-p" maxlength="30" value="${esc(L.por || storage("pq-por") || "")}" placeholder="Opcional"></div>
  </div>`;
}

export function lineupMount(root, ctx) {
  const { M } = ctx;
  const act = (a, fn) => root.querySelector(`[data-act="${a}"]`)?.addEventListener("click", fn);
  act("edit", () => {
    const pin = storage(PIN_KEY);
    if (pin) return verify(pin, ctx, true);
    askPin(ctx);
  });
  act("cancel", () => { editing = false; draft = null; ctx.rerender(); });
  act("save", () => save(ctx));
  if (!editing) return;
  const sync = () => {
    draft.rival = root.querySelector("#lu-r").value;
    draft.hora = root.querySelector("#lu-h").value;
    draft.nota = root.querySelector("#lu-n").value;
    draft.capitan = root.querySelector("#lu-c").value;
    draft.por = root.querySelector("#lu-p").value;
    draft.banca = [...root.querySelectorAll("[data-bench]:checked")].map((x) => x.dataset.bench);
  };
  root.querySelectorAll("#lu-r,#lu-h,#lu-n,#lu-c,#lu-p,[data-bench]").forEach((el) => el.addEventListener("input", sync));
  root.querySelector("#lu-f").addEventListener("change", (e) => {
    sync();
    const keep = draft.slots.map((s) => s.player).filter(Boolean);
    const f = FORMATIONS[e.target.value];
    draft.formation = e.target.value;
    // reacomoda a los mismos jugadores en la nueva formación, en orden
    draft.slots = f.map(([pos], i) => ({ pos, player: keep[i] || "", guest: false }));
    ctx.rerender();
  });
  root.querySelectorAll("[data-slot]").forEach((el) => {
    const open = () => { sync(); pickPlayer(+el.dataset.slot, ctx); };
    el.addEventListener("click", open);
    el.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); } });
  });
}

function pickPlayer(i, ctx) {
  const { M } = ctx;
  const s = draft.slots[i];
  const used = new Set(draft.slots.map((x, j) => (j !== i ? x.player : null)).filter(Boolean));
  const list = M.players.slice().sort((a, b) => b.ovr - a.ovr);
  ctx.openSheet(`
    <h2 class="h2">Posición ${esc(s.pos)}</h2><p class="muted small" style="margin-top:6px">Elige quién juega aquí.</p>
    <div class="pick">
      ${list.map((p) => `<button data-p="${esc(p.tag)}" class="${s.player === p.tag ? "on" : ""}" ${used.has(p.tag) ? 'style="opacity:.45"' : ""}>
        <span class="ovr"><b>${p.ovr}</b><span>${p.pos}</span></span><div><b>${esc(p.pro)}</b><span>${esc(p.tag)} · nota ${fmt.dec(p.rating, 1)}${used.has(p.tag) ? " · ya está en otra posición" : ""}</span></div></button>`).join("")}
      <button data-p=""><span class="ovr"><b>IA</b><span>—</span></span><div><b>Dejar a la IA</b><span>Posición sin jugador humano</span></div></button>
    </div>
    <div class="field" style="margin-top:16px"><label for="guest">Invitado (alguien que no está en el club)</label>
      <div style="display:flex;gap:8px"><input class="input" id="guest" maxlength="40" placeholder="Gamertag del invitado"><button class="btn" id="guest-ok">Poner</button></div></div>`, (sheet) => {
    sheet.querySelectorAll("[data-p]").forEach((b) => b.addEventListener("click", () => {
      const tag = b.dataset.p;
      if (tag) draft.slots.forEach((x) => { if (x.player === tag) x.player = ""; }); // sin duplicados
      draft.slots[i] = { pos: s.pos, player: tag, guest: false };
      if (draft.capitan && !draft.slots.some((x) => x.player === draft.capitan)) draft.capitan = "";
      draft.banca = draft.banca.filter((t) => t !== tag);
      ctx.closeSheet(); ctx.rerender();
    }));
    sheet.querySelector("#guest-ok").addEventListener("click", () => {
      const v = sheet.querySelector("#guest").value.trim();
      if (!v) return;
      draft.slots[i] = { pos: s.pos, player: v, guest: true };
      ctx.closeSheet(); ctx.rerender();
    });
  });
}

function askPin(ctx) {
  ctx.openSheet(`
    <h2 class="h2">PIN del club</h2>
    <p class="muted" style="margin-top:8px">Solo quien tenga el PIN puede cambiar la alineación. Se guarda en este dispositivo para que no lo vuelvas a escribir.</p>
    <form id="pin-f" style="display:flex;gap:10px;margin-top:18px"><input class="input" id="pin" type="password" inputmode="numeric" autocomplete="off" maxlength="40" placeholder="PIN" aria-label="PIN"><button class="btn">Entrar</button></form>
    <p id="pin-e" class="small res-L" style="margin-top:10px" role="alert"></p>`, (sheet) => {
    const inp = sheet.querySelector("#pin"); setTimeout(() => inp.focus(), 80);
    sheet.querySelector("#pin-f").addEventListener("submit", async (e) => {
      e.preventDefault();
      const ok = await verify(inp.value.trim(), ctx, false);
      if (!ok) sheet.querySelector("#pin-e").textContent = "Ese PIN no es correcto.";
    });
  });
}

async function verify(pin, ctx, silent) {
  try {
    const r = await fetch("/api/lineup", { method: "PUT", headers: { "content-type": "application/json", "x-pin": pin }, body: JSON.stringify({ check: true }) });
    if (r.ok) {
      storage(PIN_KEY, pin);
      editing = true; draft = normalize(JSON.parse(JSON.stringify(ctx.lineup || blank())));
      ctx.closeSheet(); ctx.rerender();
      return true;
    }
    if (r.status === 401) { storage(PIN_KEY, null); if (silent) askPin(ctx); return false; }
    const j = await r.json().catch(() => ({}));
    ctx.toast("No se pudo abrir el editor", j.error || `Error ${r.status}`);
    return false;
  } catch {
    ctx.toast("Sin conexión", "Revisa tu internet e intenta de nuevo.");
    return false;
  }
}

async function save(ctx) {
  const pin = storage(PIN_KEY);
  if (draft.por) storage("pq-por", draft.por);
  const btn = document.querySelector('[data-act="save"]');
  if (btn) { btn.disabled = true; btn.textContent = "Publicando…"; }
  try {
    const r = await fetch("/api/lineup", { method: "PUT", headers: { "content-type": "application/json", "x-pin": pin || "" }, body: JSON.stringify(draft) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || `Error ${r.status}`);
    editing = false; draft = null;
    ctx.setLineup(j.lineup);
    ctx.toast("Alineación publicada", "Todos la están viendo ya.");
  } catch (e) {
    ctx.toast("No se pudo publicar", e.message);
    if (btn) { btn.disabled = false; btn.textContent = "Publicar alineación"; }
  }
}

export const isEditing = () => editing;
