import { esc, icon, cnt, CREST, ago, dayLabel, shortDate, hour, oppCrest } from "./ui.js";
import { METRICS, POS_XY, TYPE_NAME, roleOf, standing, fmt } from "./stats.js";
import { lineChart, stackBars, radar, heatColor, PITCH_LINES } from "./charts.js";

const plink = (p) => `#/jugador/${encodeURIComponent(p.tag)}`;
const resWord = { W: "Victoria", D: "Empate", L: "Derrota" };
const form = (arr) => `<div class="form">${arr.map((r) => `<span class="${r}">${{ W: "G", D: "E", L: "P" }[r]}</span>`).join("")}</div>`;
const empty = (title, text) => `<div class="empty"><b>${title}</b>${text}</div>`;
const HIST_NOTE = "EA solo entrega los últimos partidos de cada tipo, así que el historial se arma solo: cada partido que se sincroniza queda guardado para siempre.";

function kpi(label, value, desc, ic, { dec = 0, suf = "", small = "" } = {}) {
  return `<div class="glass kpi rv"><div class="top"><span class="l">${label}</span>${ic ? icon(ic, "ico") : ""}</div>
    <div class="v num">${cnt(value, dec, suf)}${small ? `<small>${small}</small>` : ""}</div>${desc ? `<p class="d">${desc}</p>` : ""}</div>`;
}

function barList(rows, { valFmt = (v) => v, sub } = {}) {
  const max = Math.max(...rows.map((r) => r.v), 0.0001);
  return `<div class="bars">${rows.map((r, i) => `<a class="bar" href="${r.href || "#"}">
      <span class="pos">${i + 1}</span>
      <span class="who"><b>${esc(r.name)}</b><div class="track"><div class="fill" style="--w:${Math.max(3, (r.v / max) * 100)};transition-delay:${i * 70}ms"></div></div></span>
      <span class="val">${valFmt(r.v)}${sub ? `<small>${sub(r)}</small>` : ""}</span></a>`).join("")}</div>`;
}

function matchRow(m) {
  const mvp = m.mvp ? `<b>${esc(m.mvp.n)}</b>nota ${fmt.dec(m.mvp.r, 1)}` : "";
  return `<button class="glass mrow rv" data-match="${esc(m.id)}">
    <span class="rb ${m.res}"></span>
    ${oppCrest(m.opp, 40)}
    <span class="opp"><b>${esc(m.opp.name)}</b><span>${TYPE_NAME[m.type] || m.type} · ${hour(m.date)}${m.dnf ? " · abandono" : ""}</span></span>
    <span class="mvp">${mvp}</span>
    <span class="score num res-${m.res}">${m.gf} - ${m.ga}</span></button>`;
}

/* ================= CLUB ================= */
export function clubView(M) {
  const c = M.club, t = M.team;
  const top = (k) => M.players.slice().sort((a, b) => b[k] - a[k])[0];
  const scorer = top("g"), assister = top("a"), mvp = top("mom");
  const last = M.matches[0];
  const chrono = M.matches.slice(0, 20).reverse();
  return `
  <section class="glass hero rv">
    <div>
      <img class="crest" src="${CREST}" alt="Escudo de Paraquitos FC">
      <h1 class="h1"><span class="gold">PARAQUITOS</span> FC</h1>
      <p class="motto">ELEGANCIA Y HUMILDAD</p>
      <div class="record">
        <div><b class="num">${cnt(c.pj)}</b><span>Partidos</span></div>
        <div><b class="num res-W">${cnt(c.w)}</b><span>Victorias</span></div>
        <div><b class="num res-D">${cnt(c.d)}</b><span>Empates</span></div>
        <div><b class="num res-L">${cnt(c.l)}</b><span>Derrotas</span></div>
      </div>
      <p class="lead">El club gana <b>${fmt.pct(c.wr)}</b> de lo que juega, marca <b>${fmt.dec(c.gfpm, 2)}</b> goles por partido y recibe <b>${fmt.dec(c.gapm, 2)}</b>. En total suma ${fmt.sign(c.gd)} de diferencia de gol.</p>
      <div style="height:34px"></div>
    </div>
    <div class="art"><img src="/assets/plantel.webp" alt="Jugadores de Paraquitos FC con el uniforme del club" width="1400" height="1284"></div>
  </section>

  <div class="grid g4 section">
    ${kpi("Goles a favor", c.gf, `${fmt.dec(c.gfpm, 2)} por partido.`, "ball")}
    ${kpi("Goles en contra", c.ga, `${fmt.dec(c.gapm, 2)} por partido.`, "shield")}
    ${kpi("Diferencia de gol", c.gd, "Goles a favor menos goles en contra.", "trend")}
    ${kpi("% de victorias", c.wr, "Partidos ganados sobre partidos jugados.", "target", { suf: "%" })}
    ${kpi("Puntos por partido", c.ppg, "Contando 3 por victoria y 1 por empate.", "star", { dec: 2 })}
    ${kpi("Skill rating", c.skill, "La puntuación de nivel que EA le da al club.", "flame")}
    ${kpi("Mejor división", c.bestDiv, `La más alta a la que llegó. ${c.promos} ascensos y ${c.releg} descenso${c.releg === 1 ? "" : "s"}.`, "rank")}
    ${kpi("Partidos de playoff", c.playoffs, `${c.league} apariciones en liga.`, "calendar")}
  </div>

  <div class="grid g3 section">
    <div class="glass pad rv span2">
      <div class="sh" style="display:flex;justify-content:space-between;align-items:baseline;gap:12px;flex-wrap:wrap;margin-bottom:14px">
        <h2 class="h2">Goles por partido</h2><span class="muted small">Últimos ${chrono.length} partidos sincronizados · línea punteada = promedio histórico</span>
      </div>
      ${chrono.length >= 3 ? lineChart(chrono.map((m) => ({ x: shortDate(m.date), y: m.gf, tip: `${m.gf}-${m.ga} vs ${m.opp.name}` })), { yMin: 0, ref: c.gfpm, fmtY: (v) => Math.round(v) }) : empty("El gráfico se arma con los partidos", HIST_NOTE)}
    </div>
    <div class="glass pad rv">
      <h2 class="h2">Momento</h2>
      ${t.n ? `<p class="muted small" style="margin:8px 0 14px">Últimos resultados, el más reciente a la izquierda.</p>${form(t.form)}
      <p style="margin-top:18px">${t.streakNow.n > 1 ? `Racha actual: <b class="res-${t.streakNow.res}">${t.streakNow.n} ${({ W: "victorias", D: "empates", L: "derrotas" })[t.streakNow.res]} seguidas</b>.` : `Viene de ${resWord[t.streakNow.res].toLowerCase()}.`}</p>
      ${last ? `<button class="glass mrow" data-match="${esc(last.id)}" style="margin-top:16px"><span class="rb ${last.res}"></span>${oppCrest(last.opp, 40)}<span class="opp"><b>${esc(last.opp.name)}</b><span>${dayLabel(last.date)} · ${hour(last.date)}</span></span><span></span><span class="score num res-${last.res}">${last.gf} - ${last.ga}</span></button>` : ""}`
      : empty("Aún sin partidos guardados", HIST_NOTE)}
    </div>
  </div>

  <section class="section">
    <div class="sh"><h2 class="h2">Los que sostienen al club</h2><a class="link" href="#/ranking">Ver todos los rankings ${icon("arrow")}</a></div>
    <div class="grid g3">
      ${[["Máximo goleador", scorer, "g", "goles", (p) => `${fmt.dec(p.gpm, 2)} por partido · ${fmt.pct(p.goalShare)} de los goles del club`],
         ["Máximo asistidor", assister, "a", "asistencias", (p) => `${fmt.dec(p.apm, 2)} por partido`],
         ["Más veces MVP", mvp, "mom", "MVP", (p) => `MVP cada ${fmt.dec(p.momEvery, 1)} partidos`]]
        .filter((x) => x[1]).map(([t2, p, k, u, sub]) => `
        <a class="glass pcard rv" href="${plink(p)}">
          <span class="muted small" style="font-weight:600">${t2}</span>
          <div class="top"><div class="ovr"><b>${p.ovr}</b><span>${p.pos}</span></div><div style="min-width:0"><h3>${esc(p.pro)}</h3><p class="sub">${esc(p.tag)}</p></div></div>
          <div><span class="num gold" style="font-size:42px;line-height:1">${cnt(p[k])}</span> <span class="muted">${u}</span></div>
          <p class="role">${sub(p)}</p>
        </a>`).join("")}
    </div>
  </section>

  <section class="section">
    <div class="sh"><h2 class="h2">Cómo se reparten los goles</h2><p>Goles de cada jugador sobre el total del club (${c.gf}). La parte gris son goles de jugadores que ya no están o de invitados.</p></div>
    <div class="glass pad rv">${goalShareBar(M)}</div>
  </section>`;
}

function goalShareBar(M) {
  const ps = M.players.slice().sort((a, b) => b.g - a.g);
  const total = M.club.gf || 1;
  const others = Math.max(0, total - ps.reduce((s, p) => s + p.g, 0));
  const shades = ["#fff1c4", "#ffd982", "#ffc648", "#e3a21f", "#ba7700", "#8f5c06", "#6b4508", "#4f350c"];
  return `<div style="display:flex;height:22px;border-radius:11px;overflow:hidden;gap:2px">${ps.map((p, i) => `<div title="${esc(p.pro)}: ${p.g}" style="flex:${p.g} 0 0;background:${shades[i % shades.length]}"></div>`).join("")}${others ? `<div title="Otros: ${others}" style="flex:${others} 0 0;background:rgba(255,240,210,.1)"></div>` : ""}</div>
  <div style="display:flex;flex-wrap:wrap;gap:10px 22px;margin-top:16px">${ps.map((p, i) => `<a href="${plink(p)}" style="display:flex;align-items:center;gap:8px;font-size:13.5px"><i style="width:10px;height:10px;border-radius:3px;background:${shades[i % shades.length]}"></i>${esc(p.pro)} <b class="num" style="font-size:13px">${fmt.pct(p.goalShare)}</b></a>`).join("")}</div>`;
}

/* ================= PLANTILLA ================= */
export function squadView(M, q) {
  const sort = q.get("orden") || "ovr";
  const sorts = { ovr: "Media", g: "Goles", rating: "Nota", pj: "Partidos" };
  const ps = M.players.slice().sort((a, b) => b[sort] - a[sort] || b.ovr - a.ovr);
  return `
  <div class="head"><div><h1 class="h1">Plantilla</h1><p class="lead">${M.players.length} jugadores en el club. Toca cualquiera para ver su análisis completo, o <a class="link" href="#/duelo">compara a dos cara a cara</a>.</p></div>
    <div class="seg" role="group" aria-label="Ordenar plantilla">${Object.entries(sorts).map(([k, l]) => `<button data-sort="${k}" aria-pressed="${k === sort}">${l}</button>`).join("")}</div></div>
  <div class="squad">${ps.map((p) => {
    const role = roleOf(p, M.players);
    return `<a class="glass pcard rv" href="${plink(p)}">
      <div class="top"><div class="ovr"><b>${p.ovr}</b><span>${p.pos}</span></div>
        <div style="min-width:0"><h3>${esc(p.pro)}</h3><p class="sub">${esc(p.tag)}${p.nation ? " · " + p.nation : ""}</p></div></div>
      <div class="trio"><div><b>${p.pj}</b><span>Partidos</span></div><div><b>${p.g}</b><span>Goles</span></div><div><b>${p.a}</b><span>Asist.</span></div></div>
      ${role ? `<p class="role"><b>${role.title}.</b> ${role.text}</p>` : ""}
    </a>`;
  }).join("")}</div>`;
}
export function squadMount(root, go) {
  root.querySelectorAll("[data-sort]").forEach((b) => b.addEventListener("click", () => go(`#/plantilla?orden=${b.dataset.sort}`, true)));
}

/* ================= JUGADOR ================= */
const RADAR_AXES = [
  ["Gol", "gpm"], ["Creación", "apm"], ["Pase", "passpm"], ["Defensa", "tackpm"], ["Influencia", "momRate"], ["Nota", "rating"],
];
function radarVals(M, p) {
  return RADAR_AXES.map(([, k]) => {
    const vals = M.players.map((x) => x[k]); const mx = Math.max(...vals), mn = Math.min(...vals);
    return mx === mn ? 60 : 15 + ((p[k] - mn) / (mx - mn)) * 85;
  });
}
const avgPlayer = (M) => Object.fromEntries(RADAR_AXES.map(([, k]) => [k, M.players.reduce((s, x) => s + x[k], 0) / M.players.length]));

export function playerView(M, tag) {
  const p = M.byTag[tag];
  if (!p) return `<div class="glass pad">${empty("No encontré ese jugador", 'Puede que haya cambiado de nombre en EA. <a class="link" href="#/plantilla">Volver a la plantilla</a>')}</div>`;
  const role = roleOf(p, M.players);
  const rows = [
    ["Goles", "g", (v) => v], ["Asistencias", "a", (v) => v], ["Goles por partido", "gpm", (v) => fmt.dec(v, 2)],
    ["Asistencias por partido", "apm", (v) => fmt.dec(v, 2)], ["Veces MVP", "mom", (v) => v], ["Nota promedio", "rating", (v) => fmt.dec(v, 1)],
    ["Pases por partido", "passpm", (v) => fmt.dec(v, 1)], ["Precisión de pase", "passPct", (v) => v + "%"], ["Entradas por partido", "tackpm", (v) => fmt.dec(v, 1)],
    ["Efectividad en entradas", "tackPct", (v) => v + "%"], ["Puntería (tiros que son gol)", "shotPct", (v) => v + "%"], ["% de victorias jugando", "wr", (v) => v + "%"],
  ];
  const av = avgPlayer(M);
  const h = p.hist.slice(0, 12).reverse();
  const others = M.players.filter((x) => x.tag !== p.tag);
  return `
  <a class="link" href="#/plantilla" style="margin-bottom:18px">${icon("back")} Plantilla</a>
  <div class="profile" style="margin-top:14px">
    <aside class="glass idcard rv">
      <div class="ovr"><b class="num">${p.ovr}</b><span>${p.pos}</span></div>
      <div class="idname"><h1>${esc(p.pro)}</h1><p class="tag">${esc(p.tag)}</p></div>
      <div class="facts">
        <div><span>Posición</span><b>${p.posName || p.pos}</b></div>
        <div><span>Rol habitual</span><b>${p.role || "—"}</b></div>
        <div><span>Altura</span><b>${p.height ? p.height + " cm" : "—"}</b></div>
        <div><span>Nación</span><b>${p.nation || "—"}</b></div>
        <div><span>Partidos</span><b>${p.pj}</b></div>
        <div><span>Victorias</span><b>${p.wins} (${p.wr}%)</b></div>
      </div>
      ${role ? `<div class="rolebox"><b>${role.title}</b><p>${role.text}</p></div>` : ""}
      ${others.length ? `<a class="btn ghost" style="margin-top:16px;width:100%" href="#/duelo/${encodeURIComponent(p.tag)}/${encodeURIComponent(others[0].tag)}">${icon("swap")} Comparar con otro</a>` : ""}
    </aside>
    <div class="grid" style="align-content:start">
      <div class="grid g4">
        ${kpi("Goles", p.g, `${fmt.dec(p.gpm, 2)} por partido`, "ball")}
        ${kpi("Asistencias", p.a, `${fmt.dec(p.apm, 2)} por partido`, "boot")}
        ${kpi("MVP", p.mom, p.mom ? `Uno cada ${fmt.dec(p.momEvery, 1)} partidos` : "Aún sin MVP", "star")}
        ${kpi("Nota media", p.rating, "Calificación EA sobre 10", "trend", { dec: 1 })}
      </div>
      <div class="grid g2">
        <div class="glass pad rv"><h2 class="h2">Perfil de juego</h2><p class="muted small" style="margin-top:6px">Dorado: ${esc(p.pro)}. Blanco: promedio del plantel. Cada eje compara contra el mejor y el peor del club en ese aspecto.</p>
          <div style="max-width:340px;margin:8px auto 0">${radar(RADAR_AXES.map(([l]) => ({ label: l })), [{ values: radarVals(M, av), color: "#f6f1e7" }, { values: radarVals(M, p), color: "#ffc648" }])}</div></div>
        <div class="glass pad rv"><h2 class="h2">Peso en el equipo</h2>
          <p class="lead" style="font-size:15px;margin-top:10px">Participó en <b class="gold">${fmt.pct(p.share)}</b> de los ${M.club.gf} goles del club: marcó ${fmt.pct(p.goalShare)} y asistió ${fmt.pct((p.a / (M.club.gf || 1)) * 100)}.</p>
          <div class="facts" style="margin-top:18px">
            <div><span>Tiros estimados</span><b>${p.shots || "—"}</b></div>
            <div><span>Pases completados</span><b>${fmt.int(p.passes)}</b></div>
            <div><span>Entradas</span><b>${p.tackles}</b></div>
            <div><span>Tarjetas rojas</span><b>${p.rc}</b></div>
          </div>
          <p class="muted small" style="margin-top:14px">Los tiros se estiman a partir de sus goles y su porcentaje de puntería que reporta EA.</p></div>
      </div>
      <div class="glass pad rv">
        <h2 class="h2">Dónde está dentro del plantel</h2>
        <p class="muted small" style="margin:6px 0 10px">La barra va del peor al mejor del club en cada aspecto; la marca blanca es el promedio del plantel.</p>
        <div class="rank-rows">${rows.map(([l, k, f]) => { const s = standing(M.players, k, p); return `<div class="rank-row"><div class="lbl"><b>${l}</b></div><div class="pct-track" style="--w:${s.w};--avg:${s.avg}"><i></i><em></em></div><div class="v">${f(p[k])}</div><div class="place ${s.place === 1 ? "best" : ""}">${s.place}º de ${s.of}</div></div>`; }).join("")}</div>
      </div>
      <div class="glass pad rv">
        <h2 class="h2">En el club y en toda su carrera</h2>
        <div class="tbl-wrap" style="margin-top:12px"><table class="tbl"><thead><tr><th></th><th>Partidos</th><th>Goles</th><th>Asist.</th><th>MVP</th><th>Nota</th></tr></thead><tbody>
          <tr><td>Con Paraquitos</td><td>${p.pj}</td><td>${p.g}</td><td>${p.a}</td><td>${p.mom}</td><td>${fmt.dec(p.rating, 1)}</td></tr>
          <tr><td>Carrera total</td><td>${p.career.pj || "—"}</td><td>${p.career.g}</td><td>${p.career.a}</td><td>${p.career.mom}</td><td>${p.career.rating ? fmt.dec(p.career.rating, 1) : "—"}</td></tr>
        </tbody></table></div>
      </div>
      <div class="glass pad rv">
        <h2 class="h2">Partido a partido</h2>
        ${p.histN >= 2 ? `<p class="muted small" style="margin:6px 0 12px">Su nota en los últimos ${h.length} partidos sincronizados. Punteada: su promedio general (${fmt.dec(p.rating, 1)}).</p>
          ${lineChart(h.map((x) => ({ x: shortDate(new Date(x.ts * 1000)), y: x.r, tip: `${fmt.dec(x.r, 1)} vs ${x.opp} (${x.gf}-${x.ga})` })), { yMin: 4, yMax: 10, ref: p.rating, fmtY: (v) => fmt.dec(v, 0) })}` : ""}
        ${p.histN ? `<div class="tbl-wrap" style="margin-top:14px"><table class="tbl"><thead><tr><th>Rival</th><th>Res.</th><th>Nota</th><th>G</th><th>A</th><th>Tiros</th><th>Pases</th><th>Entradas</th></tr></thead><tbody>
          ${p.hist.slice(0, 10).map((x) => `<tr><td><span class="rival">${oppCrest(x.oppObj, 22)}${esc(x.opp)}</span> <span class="muted small">${shortDate(new Date(x.ts * 1000))}</span></td><td class="res-${x.res}">${x.gf}-${x.ga}</td><td class="${x.mom ? "hi" : ""}">${fmt.dec(x.r, 1)}${x.mom ? " ★" : ""}</td><td>${x.g}</td><td>${x.a}</td><td>${x.sh}</td><td>${x.pm}/${x.pa}</td><td>${x.tm}/${x.ta}</td></tr>`).join("")}
        </tbody></table></div>` : empty("Todavía no hay partidos suyos guardados", HIST_NOTE)}
      </div>
    </div>
  </div>`;
}

/* ================= RANKING ================= */
export function rankingView(M, q) {
  const mode = q.get("modo") === "partido" ? "partido" : "total";
  const cards = METRICS.map((m) => {
    const usePer = mode === "partido" && m.per;
    const key = usePer ? m.per : m.k;
    const pool = M.players.filter((p) => !m.min || p.pj >= m.min);
    const rows = pool.map((p) => ({ name: p.pro, v: p[key], p, href: plink(p) })).sort((a, b) => b.v - a.v);
    if (!rows.length || rows.every((r) => !r.v)) return "";
    const dec = usePer ? (key === "momRate" ? 0 : 2) : m.dec ?? 0;
    const unit = usePer ? (m.perUnit || `${m.unit} por partido`) : m.unit;
    const isPct = usePer ? key === "momRate" : !!m.pct;
    const valFmt = (v) => fmt.dec(v, dec) + (isPct ? "%" : "");
    return `<div class="glass pad rv rk-card" data-mk="${m.k}"><div style="margin-bottom:16px"><h2 class="h2">${m.label}</h2><p class="muted small" style="margin-top:6px">${m.desc}${usePer ? " Calculado por partido jugado." : ""}</p></div>
      ${barList(rows, { valFmt, sub: unit ? () => unit : null })}</div>`;
  }).join("");
  return `
  <div class="head"><div><h1 class="h1">Ranking</h1><p class="lead">Quién aporta más en cada cosa. "Por partido" divide entre los partidos jugados para que los que llevan menos tiempo también puedan competir.</p></div>
    <div class="seg" role="group" aria-label="Modo de ranking"><button data-mode="total" aria-pressed="${mode === "total"}">Totales</button><button data-mode="partido" aria-pressed="${mode === "partido"}">Por partido</button></div></div>
  <div class="field rk-pick"><label for="rk-sel">Ranking de</label><select class="input" id="rk-sel">${METRICS.filter((m) => cards.includes(`data-mk="${m.k}"`)).map((m) => `<option value="${m.k}">${m.label}</option>`).join("")}</select></div>
  <div class="grid g2 rk-grid">${cards}</div>
  ${recordsBlock(M)}`;
}
let rkSel = null;
export function rankingMount(root, go) {
  root.querySelectorAll("[data-mode]").forEach((b) => b.addEventListener("click", () => go(`#/ranking?modo=${b.dataset.mode}`, true)));
  const sel = root.querySelector("#rk-sel");
  if (!sel) return;
  const show = (k) => {
    rkSel = k;
    root.querySelectorAll(".rk-card").forEach((c) => {
      const on = c.dataset.mk === k;
      c.classList.toggle("on", on);
      if (on) { c.classList.remove("in"); void c.offsetWidth; c.classList.add("in"); }
    });
  };
  if (rkSel && root.querySelector(`.rk-card[data-mk="${rkSel}"]`)) sel.value = rkSel;
  show(sel.value);
  sel.addEventListener("change", () => show(sel.value));
}
function recordsBlock(M) {
  const all = [];
  for (const m of M.matches) for (const pl of m.players) all.push({ ...pl, m });
  if (!all.length) return "";
  const best = (f, label, val) => { const x = all.slice().sort((a, b) => f(b) - f(a))[0]; return x && f(x) > 0 ? `<div class="glass kpi rv"><span class="l">${label}</span><div class="v num">${val(x)}</div><p class="d">${esc(x.n)} vs ${esc(x.m.opp.name)}, ${shortDate(x.m.date)}.</p></div>` : ""; };
  return `<section class="section"><div class="sh"><h2 class="h2">Récords en un solo partido</h2><p>Entre los ${M.matches.length} partidos guardados.</p></div>
    <div class="grid g4">${best((x) => x.g, "Más goles", (x) => x.g)}${best((x) => x.a, "Más asistencias", (x) => x.a)}${best((x) => x.r, "Mejor nota", (x) => fmt.dec(x.r, 1))}${best((x) => x.tm, "Más entradas", (x) => x.tm)}</div></section>`;
}

/* ================= PARTIDOS ================= */
export function matchesView(M, q) {
  const type = q.get("tipo") || "todos";
  const ms = type === "todos" ? M.matches : M.matches.filter((m) => m.type === type);
  const t = M.team;
  const types = ["todos", ...new Set(M.matches.map((m) => m.type))];
  // últimos 21 días calendario
  const days = [];
  const byKey = Object.fromEntries((t.days || []).map((d) => [d.key, d]));
  const now = new Date();
  for (let i = 20; i >= 0; i--) {
    const d = new Date(now); d.setDate(now.getDate() - i);
    const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    const x = byKey[k] || { W: 0, D: 0, L: 0 };
    days.push({ label: dayLabel(d), short: String(d.getDate()), W: x.W, D: x.D, L: x.L });
  }
  const groups = [];
  for (const m of ms) {
    const k = m.date.toDateString();
    let g = groups.find((x) => x.k === k);
    if (!g) groups.push((g = { k, date: m.date, list: [] }));
    g.list.push(m);
  }
  return `
  <div class="head"><div><h1 class="h1">Partidos</h1><p class="lead">${M.matches.length} partidos guardados. ${HIST_NOTE}</p></div>
    ${types.length > 2 ? `<div class="seg" role="group" aria-label="Tipo de partido">${types.map((k) => `<button data-type="${k}" aria-pressed="${k === type}">${k === "todos" ? "Todos" : TYPE_NAME[k] || k}</button>`).join("")}</div>` : ""}</div>
  ${t.n ? `<div class="grid g4">
    ${kpi("Balance guardado", t.w, `${t.w} victorias, ${t.d} empates y ${t.l} derrotas.`, "target", { small: `-${t.d}-${t.l}` })}
    ${kpi("Goles por partido", t.gfpm, `Recibe ${fmt.dec(t.gapm, 2)} por partido.`, "ball", { dec: 2 })}
    ${kpi("Precisión de pase", t.passPct, `${fmt.dec(t.passpm, 0)} pases completados por partido.`, "pass", { suf: "%" })}
    ${kpi("Eficacia de cara al gol", t.conv, `Remata ${fmt.dec(t.shpm, 1)} veces por partido; el rival, ${fmt.dec(t.oppShpm, 1)}.`, "flame", { suf: "%" })}
  </div>
  <div class="grid g3 section">
    <div class="glass pad rv span2"><h2 class="h2">Partidos por día</h2><p class="muted small" style="margin:6px 0 10px">Últimas tres semanas. Verde gana, amarillo empata, rojo pierde.</p>${stackBars(days)}</div>
    <div class="glass pad rv"><h2 class="h2">Rachas</h2>
      <div class="facts" style="margin-top:14px">
        <div><span>Mejor racha ganadora</span><b>${t.bestStreak} seguidas</b></div>
        <div><span>Más tiempo invicto</span><b>${t.bestUnbeaten} partidos</b></div>
        <div><span>Porterías a cero</span><b>${t.cleanSheets}</b></div>
        <div><span>Partidos marcando</span><b>${t.scoredIn} de ${t.n}</b></div>
      </div>
      ${t.biggestWin ? `<p class="small muted" style="margin-top:14px">Mayor goleada: <b style="color:var(--ink)">${t.biggestWin.gf}-${t.biggestWin.ga}</b> a ${esc(t.biggestWin.opp.name)} (${shortDate(t.biggestWin.date)}).</p>` : ""}
    </div>
  </div>
  <section class="section"><div class="sh"><h2 class="h2">Cuándo juega el club</h2><p>Mapa de calor por día y hora: entre más brillante, más partidos. Pasa el cursor para ver el % de victorias.</p></div>
    <div class="glass pad rv">${weekHeat(t.heat)}</div></section>` : `<div class="glass pad">${empty("Aún no hay partidos guardados", HIST_NOTE)}</div>`}
  <section class="section">${groups.map((g) => `<div class="day"><h3>${dayLabel(g.date)}<span>${g.list.length} partido${g.list.length > 1 ? "s" : ""} · ${g.list.filter((m) => m.res === "W").length} ganados</span></h3>${g.list.map(matchRow).join("")}</div>`).join("")}</section>`;
}
export function matchesMount(root, go) {
  root.querySelectorAll("[data-type]").forEach((b) => b.addEventListener("click", () => go(`#/partidos?tipo=${b.dataset.type}`, true)));
}
function weekHeat(grid) {
  const days = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];
  const slots = ["0", "3", "6", "9", "12", "15", "18", "21"];
  const max = Math.max(1, ...grid.flat().map((c) => c.n));
  return `<div class="heat" style="grid-template-columns:44px repeat(8,minmax(0,1fr))">
    <span></span>${slots.map((s, i) => `<span class="hl c" title="De ${s} a ${(i + 1) * 3} h">${s}h</span>`).join("")}
    ${grid.map((row, i) => `<span class="hl">${days[i]}</span>${row.map((c, j) => `<span class="cell" style="background:${heatColor(c.n / max)}" title="${days[i]} de ${slots[j]} a ${(j + 1) * 3} h · ${c.n} partido${c.n === 1 ? "" : "s"}${c.n ? ` · ${Math.round((c.w / c.n) * 100)}% ganados` : ""}"></span>`).join("")}`).join("")}
  </div>`;
}

export function matchSheet(m) {
  const ps = m.players.slice().sort((a, b) => b.r - a.r);
  const os = m.oppStats || {};
  const cmp = (label, a, b, f = (v) => v) => {
    const tot = a + b || 1;
    return `<div style="display:grid;grid-template-columns:52px 1fr 52px;gap:10px;align-items:center;margin-top:12px">
      <b class="num" style="text-align:right">${f(a)}</b>
      <div><div class="small muted" style="text-align:center;margin-bottom:5px">${label}</div><div style="display:flex;height:6px;border-radius:6px;overflow:hidden;gap:2px"><i style="flex:${a} 0 0;background:var(--gold)"></i><i style="flex:${b} 0 0;background:rgba(255,240,210,.25)"></i></div></div>
      <b class="num">${f(b)}</b></div>`;
  };
  return `
    <div style="text-align:center;padding:6px 0 18px">
      <p class="muted small">${TYPE_NAME[m.type] || m.type} · ${dayLabel(m.date)} · ${hour(m.date)}</p>
      <div style="display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:14px;margin-top:14px">
        <div style="text-align:right"><img src="${CREST}" alt="" style="width:54px;margin-left:auto"><b style="display:block;margin-top:6px">Paraquitos FC</b></div>
        <div class="num res-${m.res}" style="font-size:44px">${m.gf} - ${m.ga}</div>
        <div style="text-align:left">${oppCrest(m.opp, 54)}<b style="display:block;margin-top:6px">${esc(m.opp.name)}</b></div>
      </div>
      <p style="margin-top:12px" class="res-${m.res}"><b>${resWord[m.res]}</b>${m.dnf ? " <span class='muted small'>(un equipo abandonó)</span>" : ""}</p>
    </div>
    ${os.np != null ? `<div class="glass pad">${cmp("Tiros", m.us.sh, os.sh)}${cmp("Pases completados", m.us.pm, os.pm)}${cmp("Entradas", m.us.tm, os.tm)}</div>` : ""}
    <h3 class="h3" style="margin:22px 0 8px">Nuestros jugadores</h3>
    <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Jugador</th><th>Nota</th><th>G</th><th>A</th><th>Tiros</th><th>Pases</th><th>Entradas</th></tr></thead><tbody>
      ${ps.map((x) => `<tr><td>${esc(x.n)}${x.mom ? ' <span class="hi">★ MVP</span>' : ""}<div class="muted small">${({ forward: "Delantero", midfielder: "Medio", defender: "Defensa", goalkeeper: "Portero" })[x.pos] || x.pos}</div></td><td class="${x.mom ? "hi" : ""}">${fmt.dec(x.r, 1)}</td><td>${x.g}</td><td>${x.a}</td><td>${x.sh}</td><td>${x.pm}/${x.pa}</td><td>${x.tm}/${x.ta}</td></tr>`).join("")}
    </tbody></table></div>`;
}

/* ================= ANÁLISIS ================= */
const HEAT_COLS = [
  ["G/P", "gpm", 2, "Goles por partido"], ["A/P", "apm", 2, "Asistencias por partido"], ["MVP%", "momRate", 0, "% de partidos como MVP"],
  ["Nota", "rating", 1, "Nota media"], ["Pase%", "passPct", 0, "Precisión de pase"], ["Pases/P", "passpm", 1, "Pases completados por partido"],
  ["Entr/P", "tackpm", 1, "Entradas por partido"], ["Entr%", "tackPct", 0, "Efectividad en entradas"], ["Punt%", "shotPct", 0, "Tiros que son gol"], ["Vict%", "wr", 0, "% de victorias jugando"],
];
export function labView(M) {
  const ps = M.players.slice().sort((a, b) => b.ovr - a.ovr);
  const norm = {};
  for (const [, k] of HEAT_COLS) { const v = ps.map((p) => p[k]); norm[k] = [Math.min(...v), Math.max(...v)]; }
  const t = (k, v) => { const [a, b] = norm[k]; return b === a ? 0.5 : 0.08 + ((v - a) / (b - a)) * 0.92; };
  const ch = M.chemistry;
  const impact = M.withWithout;
  return `
  <div class="head"><div><h1 class="h1">Análisis</h1><p class="lead">Mapas de calor y cruces que el juego no muestra: en qué destaca cada uno, quién combina mejor con quién y cuánto cambia el equipo con cada jugador.</p></div></div>

  <section class="glass pad rv">
    <h2 class="h2">Mapa de calor del aporte</h2>
    <p class="muted small" style="margin:6px 0 16px">Cada columna se colorea por separado: el más brillante es el mejor del plantel en esa estadística y el más oscuro el que menos. Pasa el cursor sobre una celda para ver qué mide.</p>
    <div class="tbl-wrap"><table class="matrix"><thead><tr><th></th>${HEAT_COLS.map(([l, , , d]) => `<th title="${d}">${l}</th>`).join("")}</tr></thead><tbody>
      ${ps.map((p) => `<tr><th class="r"><a href="${plink(p)}">${esc(p.pro)}</a></th>${HEAT_COLS.map(([, k, d, desc]) => { const tv = t(k, p[k]); return `<td style="background:${heatColor(tv)}" class="${tv < 0.4 ? "dim" : ""}" title="${esc(p.pro)} · ${desc}: ${fmt.dec(p[k], d)}">${fmt.dec(p[k], d)}</td>`; }).join("")}</tr>`).join("")}
    </tbody></table></div>
    <div class="legend">Menos<i></i>Más</div>
  </section>

  <div class="grid g2 section">
    <section class="glass pad rv">
      <h2 class="h2">Zonas de la cancha</h2>
      <p class="muted small" style="margin:6px 0 16px">Dónde juega cada uno según su posición en EA. El brillo crece con los partidos jugados en esa zona.</p>
      ${zoneMap(M)}
    </section>
    <section class="glass pad rv">
      <h2 class="h2">Efecto en el equipo</h2>
      <p class="muted small" style="margin:6px 0 16px">% de victorias del club con cada jugador en cancha frente a cuando no juega, en los partidos guardados.</p>
      ${impact.length ? `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Jugador</th><th>Con él</th><th>Sin él</th><th>Diferencia</th></tr></thead><tbody>
        ${impact.slice().sort((a, b) => (b.wrIn - (b.wrOut ?? b.wrIn)) - (a.wrIn - (a.wrOut ?? a.wrIn))).map((x) => { const diff = x.wrOut == null ? null : x.wrIn - x.wrOut; return `<tr><td>${esc(x.pro)}<div class="muted small">${x.nIn} con · ${x.nOut} sin</div></td><td>${fmt.pct(x.wrIn)}</td><td>${x.wrOut == null ? "—" : fmt.pct(x.wrOut)}</td><td class="${diff > 0 ? "res-W" : diff < 0 ? "res-L" : ""}">${diff == null ? "jugó todos" : (diff > 0 ? "+" : "") + Math.round(diff) + " pts"}</td></tr>`; }).join("")}
      </tbody></table></div>` : empty("Necesito al menos 3 partidos guardados", HIST_NOTE)}
    </section>
  </div>

  <section class="glass pad rv section">
    <h2 class="h2">Química entre jugadores</h2>
    <p class="muted small" style="margin:6px 0 16px">% de victorias cuando los dos jugaron juntos. El número pequeño es cuántos partidos compartieron. La diagonal es el jugador solo.</p>
    ${M.matches.length >= 3 ? chemistry(ch, M) : empty("Necesito al menos 3 partidos guardados", HIST_NOTE)}
  </section>`;
}
function zoneMap(M) {
  const max = Math.max(1, ...M.players.map((p) => p.pj));
  const spots = {};
  for (const p of M.players) { const xy = POS_XY[p.pos]; if (!xy) continue; const k = p.pos; (spots[k] = spots[k] || { xy, ps: [], pj: 0 }).ps.push(p); spots[k].pj += p.pj; }
  const totalMax = Math.max(1, ...Object.values(spots).map((s) => s.pj));
  return `<div class="pitch" style="max-width:380px;margin:0 auto">${PITCH_LINES}
    ${Object.entries(spots).map(([k, s]) => { const t = s.pj / totalMax; const size = 90 + t * 140; return `<div style="position:absolute;left:${s.xy[0]}%;top:${s.xy[1]}%;width:${size}px;height:${size}px;transform:translate(-50%,-50%);border-radius:50%;background:radial-gradient(closest-side, rgba(255,214,120,${0.25 + t * 0.55}), rgba(255,170,40,${0.12 + t * 0.2}) 55%, transparent);filter:blur(4px)"></div>`; }).join("")}
    ${Object.entries(spots).map(([k, s]) => `<div class="slot" style="left:${s.xy[0]}%;top:${s.xy[1]}%;width:160px"><span class="ps">${k}</span><span class="nm" style="max-width:160px;white-space:normal;line-height:1.3">${s.ps.map((p) => esc(p.pro)).join("<br>")}</span><span class="small muted">${s.pj} PJ</span></div>`).join("")}
  </div>`;
}
function chemistry(ch, M) {
  const names = ch.tags.map((t) => M.byTag[t].pro);
  return `<div class="tbl-wrap"><table class="matrix"><thead><tr><th></th>${names.map((n) => `<th>${esc(n)}</th>`).join("")}</tr></thead><tbody>
    ${ch.tags.map((a, i) => `<tr><th class="r">${esc(names[i])}</th>${ch.tags.map((b) => { const c = ch.cells[a + "|" + b]; if (!c.n) return `<td style="background:rgba(255,240,210,.03)" class="dim">—</td>`; const wr = c.w / c.n; return `<td style="background:${heatColor(wr)}${a === b ? ";outline:1px dashed rgba(255,255,255,.25)" : ""}" class="${wr < 0.4 ? "dim" : ""}" title="${esc(M.byTag[a].pro)} + ${esc(M.byTag[b].pro)}: ${c.w} de ${c.n} ganados">${Math.round(wr * 100)}%<div style="font:600 10px var(--body);opacity:.7;margin-top:3px">${c.n} PJ</div></td>`; }).join("")}</tr>`).join("")}
  </tbody></table></div><div class="legend">0%<i></i>100% ganados</div>`;
}

/* ================= DUELO ================= */
export function duelView(M, a, b) {
  const ps = M.players;
  const A = M.byTag[a] || ps[0], B = M.byTag[b] || ps.find((p) => p !== A) || ps[0];
  const sel = (id, cur) => `<select class="input" id="${id}" aria-label="Elegir jugador">${ps.map((p) => `<option value="${esc(p.tag)}" ${p.tag === cur.tag ? "selected" : ""}>${esc(p.pro)}</option>`).join("")}</select>`;
  const rows = [["Media", "ovr", 0], ["Partidos", "pj", 0], ["Goles", "g", 0], ["Asistencias", "a", 0], ["Goles por partido", "gpm", 2], ["Asist. por partido", "apm", 2], ["MVP", "mom", 0], ["Nota media", "rating", 1], ["Precisión de pase", "passPct", 0], ["Pases por partido", "passpm", 1], ["Entradas por partido", "tackpm", 1], ["Puntería", "shotPct", 0], ["% de victorias", "wr", 0]];
  let wa = 0, wb = 0;
  const html = rows.map(([l, k, d]) => {
    const va = A[k], vb = B[k], mx = Math.max(va, vb) || 1;
    if (va > vb) wa++; else if (vb > va) wb++;
    return `<div style="display:grid;grid-template-columns:64px 1fr 64px;gap:12px;align-items:center;padding:9px 0;border-bottom:1px solid rgba(255,214,140,.06)">
      <b class="num ${va > vb ? "gold" : ""}" style="text-align:right">${fmt.dec(va, d)}</b>
      <div><div class="small" style="text-align:center;color:var(--ink-2);font-weight:600;margin-bottom:6px">${l}</div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:4px"><div class="pct-track" style="--w:${(va / mx) * 100};transform:scaleX(-1)"><i></i></div><div class="pct-track" style="--w:${(vb / mx) * 100}"><i style="background:linear-gradient(90deg,#8d8473,#f6f1e7)"></i></div></div></div>
      <b class="num ${vb > va ? "gold" : ""}">${fmt.dec(vb, d)}</b></div>`;
  }).join("");
  return `
  <div class="head"><div><h1 class="h1">Duelo</h1><p class="lead">Elige a dos jugadores y compáralos en todo. Gana cada fila el que tenga el número más alto.</p></div></div>
  <div class="grid g2" style="margin-bottom:16px">${sel("da", A)}${sel("db", B)}</div>
  <div class="grid duel-top">
    <div class="glass pad rv" style="text-align:center"><div class="ovr" style="margin:0 auto 10px;width:70px;height:76px"><b>${A.ovr}</b><span>${A.pos}</span></div><h2 class="h2">${esc(A.pro)}</h2><p class="num gold" style="font-size:40px;margin-top:12px">${wa}</p><p class="muted small">filas ganadas</p></div>
    <div class="glass pad rv duel-radar"><div style="max-width:300px;margin:0 auto">${radar(RADAR_AXES.map(([l]) => ({ label: l })), [{ values: radarVals(M, B), color: "#f6f1e7" }, { values: radarVals(M, A), color: "#ffc648" }])}</div><p class="muted small" style="text-align:center">Dorado: ${esc(A.pro)} · Blanco: ${esc(B.pro)}</p></div>
    <div class="glass pad rv" style="text-align:center"><div class="ovr" style="margin:0 auto 10px;width:70px;height:76px"><b>${B.ovr}</b><span>${B.pos}</span></div><h2 class="h2">${esc(B.pro)}</h2><p class="num" style="font-size:40px;margin-top:12px">${wb}</p><p class="muted small">filas ganadas</p></div>
  </div>
  <div class="glass pad rv section">${html}</div>`;
}
export function duelMount(root, go) {
  const f = () => go(`#/duelo/${encodeURIComponent(root.querySelector("#da").value)}/${encodeURIComponent(root.querySelector("#db").value)}`, true);
  root.querySelector("#da")?.addEventListener("change", f);
  root.querySelector("#db")?.addEventListener("change", f);
}

export function footer(M, live) {
  return `<footer class="foot"><span>Datos de la API pública de Pro Clubs de EA · ${live.syncedAt ? `actualizado ${ago(live.syncedAt)}` : `última lectura ${ago(M.fetchedAt)}`}</span><span>Paraquitos FC · Elegancia y humildad</span></footer>`;
}
