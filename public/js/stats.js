// Motor analítico: todo lo que el sitio muestra se calcula aquí a partir de los datos de EA.
const num = (v) => (v === undefined || v === null || v === "" || isNaN(+v) ? 0 : +v);
const div = (a, b) => (b > 0 ? a / b : 0);

export const POS = {
  0: "POR", 1: "LIB", 2: "CAD", 3: "LD", 4: "DFC", 5: "DFC", 6: "DFC", 7: "LI", 8: "CAI",
  9: "MCD", 10: "MCD", 11: "MCD", 12: "MD", 13: "MC", 14: "MC", 15: "MC", 16: "MI",
  17: "MCO", 18: "MCO", 19: "MCO", 20: "SD", 21: "SD", 22: "SD", 23: "ED", 24: "DC", 25: "DC", 26: "DC", 27: "EI",
};
export const POS_NAME = {
  POR: "Portero", LIB: "Líbero", CAD: "Carrilero derecho", LD: "Lateral derecho", DFC: "Defensa central",
  LI: "Lateral izquierdo", CAI: "Carrilero izquierdo", MCD: "Pivote", MD: "Volante derecho", MC: "Mediocentro",
  MI: "Volante izquierdo", MCO: "Mediapunta", SD: "Segundo delantero", ED: "Extremo derecho", DC: "Delantero centro", EI: "Extremo izquierdo",
};
// Coordenadas aproximadas en cancha vertical (x, y en %) para el mapa de zonas.
export const POS_XY = {
  POR: [50, 91], LIB: [50, 80], CAD: [88, 58], LD: [85, 72], DFC: [50, 76], LI: [15, 72], CAI: [12, 58],
  MCD: [50, 60], MD: [86, 46], MC: [50, 50], MI: [14, 46], MCO: [50, 36], SD: [50, 26], ED: [82, 22], DC: [50, 15], EI: [18, 22],
};
export const ROLE_NAME = { forward: "Delantero", midfielder: "Mediocampista", defender: "Defensa", goalkeeper: "Portero" };
export const NATION = { 45: "España", 52: "Argentina", 54: "Brasil", 55: "Chile", 56: "Colombia", 57: "Ecuador", 58: "Paraguay", 59: "Perú", 60: "Uruguay", 61: "Venezuela", 83: "México", 95: "Estados Unidos" };
export const TYPE_NAME = { liga: "Liga", playoff: "Playoff", amistoso: "Amistoso" };

export function buildModel(raw) {
  const snap = raw.snapshot || {};
  const o = snap.overall || {};
  const matches = (raw.matches || []).slice().sort((a, b) => b.ts - a.ts);
  const careerBy = Object.fromEntries((snap.career || []).map((c) => [c.name, c]));

  const club = {
    pj: num(o.gamesPlayed), w: num(o.wins), d: num(o.ties), l: num(o.losses),
    gf: num(o.goals), ga: num(o.goalsAgainst), skill: num(o.skillRating),
    bestDiv: num(o.bestDivision), promos: num(o.promotions), releg: num(o.relegations),
    playoffs: num(o.gamesPlayedPlayoff), league: num(o.leagueAppearances), rep: num(o.reputationtier),
  };
  club.gd = club.gf - club.ga;
  club.wr = div(club.w, club.pj) * 100;
  club.pts = club.w * 3 + club.d;
  club.ppg = div(club.pts, club.pj);
  club.gfpm = div(club.gf, club.pj);
  club.gapm = div(club.ga, club.pj);

  const players = (snap.members || []).map((m) => {
    const posCode = POS[num(m.proPos)] || "—";
    const c = careerBy[m.name] || {};
    const pj = num(m.gamesPlayed);
    const p = {
      tag: m.name,
      pro: m.proName || m.name,
      pos: posCode,
      posName: POS_NAME[posCode] || "",
      role: ROLE_NAME[m.favoritePosition] || "",
      roleKey: m.favoritePosition,
      ovr: num(m.proOverall),
      height: num(m.proHeight),
      nation: NATION[num(m.proNationality)] || null,
      pj,
      wr: num(m.winRate),
      g: num(m.goals),
      a: num(m.assists),
      mom: num(m.manOfTheMatch),
      rating: num(m.ratingAve),
      passes: num(m.passesMade),
      passPct: num(m.passSuccessRate),
      tackles: num(m.tacklesMade),
      tackPct: num(m.tackleSuccessRate),
      shotPct: num(m.shotSuccessRate),
      rc: num(m.redCards),
      cs: num(m.cleanSheetsDef) + num(m.cleanSheetsGK),
      career: { pj: num(c.gamesPlayed), g: num(c.goals), a: num(c.assists), mom: num(c.manOfTheMatch), rating: num(c.ratingAve) },
    };
    p.ga = p.g + p.a;
    p.wins = Math.round((pj * p.wr) / 100);
    p.gpm = div(p.g, pj); p.apm = div(p.a, pj); p.gapm = div(p.ga, pj);
    p.passpm = div(p.passes, pj); p.tackpm = div(p.tackles, pj);
    p.momRate = div(p.mom, pj) * 100;
    p.momEvery = p.mom ? pj / p.mom : 0;
    p.shots = p.shotPct > 0 ? Math.round((p.g * 100) / p.shotPct) : 0;
    p.share = div(p.ga, club.gf) * 100; // participación en goles del club
    p.goalShare = div(p.g, club.gf) * 100;
    return p;
  });
  const byTag = Object.fromEntries(players.map((p) => [p.tag, p]));

  // --- Historial de partidos sincronizados ---
  for (const m of matches) {
    m.date = new Date(m.ts * 1000);
    m.mvp = (m.players || []).slice().sort((a, b) => b.mom - a.mom || b.r - a.r)[0] || null;
    const us = { sh: 0, pa: 0, pm: 0, ta: 0, tm: 0 };
    for (const pl of m.players || []) { us.sh += pl.sh; us.pa += pl.pa; us.pm += pl.pm; us.ta += pl.ta; us.tm += pl.tm; }
    m.us = us;
  }
  const hist = {};
  for (const p of players) hist[p.tag] = [];
  const guests = {};
  for (const m of matches) {
    for (const pl of m.players || []) {
      const row = { ...pl, matchId: m.id, ts: m.ts, res: m.res, gf: m.gf, ga: m.ga, opp: m.opp.name, oppObj: m.opp, type: m.type };
      if (hist[pl.n]) hist[pl.n].push(row);
      else (guests[pl.n] = guests[pl.n] || []).push(row);
    }
  }
  for (const p of players) {
    const h = hist[p.tag];
    p.hist = h;
    p.histN = h.length;
    if (h.length) {
      p.recentRating = h.slice(0, 5).reduce((s, x) => s + x.r, 0) / Math.min(5, h.length);
      p.best = h.slice().sort((a, b) => b.r - a.r)[0];
      p.histG = h.reduce((s, x) => s + x.g, 0);
      p.histA = h.reduce((s, x) => s + x.a, 0);
    }
  }

  const team = teamFromMatches(matches);
  const withWithout = impactTable(players, matches);
  const chemistry = chemistryMatrix(players, matches);

  return { club, players, byTag, matches, team, withWithout, chemistry, guests, fetchedAt: snap.fetchedAt, source: snap.source };
}

function teamFromMatches(ms) {
  const t = { n: ms.length };
  if (!ms.length) return t;
  const chrono = ms.slice().reverse();
  t.form = ms.slice(0, 10).map((m) => m.res);
  let best = 0, cur = 0, unb = 0, curU = 0;
  for (const m of chrono) {
    cur = m.res === "W" ? cur + 1 : 0; best = Math.max(best, cur);
    curU = m.res !== "L" ? curU + 1 : 0; unb = Math.max(unb, curU);
  }
  t.bestStreak = best; t.bestUnbeaten = unb;
  t.streakNow = (() => { let s = 0; const r0 = ms[0].res; for (const m of ms) { if (m.res === r0) s++; else break; } return { res: r0, n: s }; })();
  t.biggestWin = ms.filter((m) => m.res === "W").sort((a, b) => (b.gf - b.ga) - (a.gf - a.ga) || b.gf - a.gf)[0] || null;
  t.mostGoals = ms.slice().sort((a, b) => b.gf - a.gf)[0];
  t.w = ms.filter((m) => m.res === "W").length;
  t.d = ms.filter((m) => m.res === "D").length;
  t.l = ms.filter((m) => m.res === "L").length;
  const sum = (f) => ms.reduce((s, m) => s + f(m), 0);
  t.gfpm = sum((m) => m.gf) / ms.length;
  t.gapm = sum((m) => m.ga) / ms.length;
  t.shpm = sum((m) => m.us.sh) / ms.length;
  t.oppShpm = sum((m) => m.oppStats ? m.oppStats.sh : 0) / ms.length;
  const pa = sum((m) => m.us.pa), pm = sum((m) => m.us.pm);
  t.passPct = div(pm, pa) * 100;
  t.passpm = pm / ms.length;
  t.conv = div(sum((m) => m.gf), sum((m) => m.us.sh)) * 100;
  t.cleanSheets = ms.filter((m) => m.ga === 0).length;
  t.scoredIn = ms.filter((m) => m.gf > 0).length;
  // Partidos por día (fecha local)
  const days = new Map();
  for (const m of ms) {
    const k = dayKey(m.date);
    const d = days.get(k) || { key: k, date: m.date, list: [], W: 0, D: 0, L: 0, gf: 0, ga: 0 };
    d.list.push(m); d[m.res]++; d.gf += m.gf; d.ga += m.ga;
    days.set(k, d);
  }
  t.days = [...days.values()].sort((a, b) => b.date - a.date);
  // Mapa de calor día de la semana × franja horaria
  const grid = Array.from({ length: 7 }, () => Array.from({ length: 8 }, () => ({ n: 0, w: 0 })));
  for (const m of ms) {
    const wd = (m.date.getDay() + 6) % 7; // lunes = 0
    const slot = Math.floor(m.date.getHours() / 3);
    grid[wd][slot].n++; if (m.res === "W") grid[wd][slot].w++;
  }
  t.heat = grid;
  return t;
}

export function dayKey(d) { return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; }

function impactTable(players, ms) {
  if (ms.length < 3) return [];
  return players.map((p) => {
    const inM = ms.filter((m) => m.players.some((x) => x.n === p.tag));
    const outM = ms.filter((m) => !m.players.some((x) => x.n === p.tag));
    const wr = (list) => (list.length ? (list.filter((m) => m.res === "W").length / list.length) * 100 : null);
    const gd = (list) => (list.length ? list.reduce((s, m) => s + m.gf - m.ga, 0) / list.length : null);
    return { tag: p.tag, pro: p.pro, nIn: inM.length, nOut: outM.length, wrIn: wr(inM), wrOut: wr(outM), gdIn: gd(inM), gdOut: gd(outM) };
  }).filter((x) => x.nIn > 0);
}

function chemistryMatrix(players, ms) {
  const tags = players.map((p) => p.tag);
  const cells = {};
  for (const a of tags) for (const b of tags) cells[a + "|" + b] = { n: 0, w: 0, gd: 0 };
  for (const m of ms) {
    const on = m.players.map((x) => x.n).filter((n) => tags.includes(n));
    for (const a of on) for (const b of on) { const c = cells[a + "|" + b]; c.n++; if (m.res === "W") c.w++; c.gd += m.gf - m.ga; }
  }
  return { tags, cells };
}

// Percentil dentro de la plantilla (0-100) y puesto.
export function standing(players, key, p, higherIsBetter = true) {
  const vals = players.map((x) => x[key]);
  const sorted = vals.slice().sort((a, b) => (higherIsBetter ? b - a : a - b));
  const place = sorted.indexOf(p[key]) + 1;
  const max = Math.max(...vals), min = Math.min(...vals);
  const avg = vals.reduce((s, v) => s + v, 0) / vals.length;
  const norm = (v) => (max === min ? 100 : ((v - min) / (max - min)) * 100);
  return { place, of: vals.length, w: Math.max(4, norm(p[key])), avg: norm(avg), avgRaw: avg };
}

// Métricas para rankings. "pm" = se puede ver por partido.
export const METRICS = [
  { k: "g", label: "Goleadores", unit: "goles", per: "gpm", desc: "Goles marcados con la camiseta del club." },
  { k: "a", label: "Asistidores", unit: "asistencias", per: "apm", desc: "Pases que terminaron en gol." },
  { k: "ga", label: "Goles + asistencias", unit: "G+A", per: "gapm", desc: "Participación directa en goles: los que hizo más los que regaló." },
  { k: "mom", label: "Jugador del partido", unit: "MVP", per: "momRate", perUnit: "de sus partidos", desc: "Veces que EA lo eligió el mejor de la cancha." },
  { k: "rating", label: "Nota promedio", unit: "nota", min: 5, dec: 1, desc: "Calificación media de EA por partido (sobre 10). Mínimo 5 partidos." },
  { k: "share", label: "Peso en el ataque", unit: "de los goles", pct: true, dec: 0, desc: "Porcentaje de todos los goles del club en los que participó (gol o asistencia)." },
  { k: "passes", label: "Pases completados", unit: "pases", per: "passpm", desc: "Pases que llegaron a un compañero." },
  { k: "passPct", label: "Precisión de pase", unit: "", pct: true, min: 5, desc: "De cada 100 pases intentados, cuántos llegaron. Mínimo 5 partidos." },
  { k: "tackles", label: "Entradas", unit: "entradas", per: "tackpm", desc: "Entradas realizadas para recuperar el balón." },
  { k: "tackPct", label: "Efectividad en entradas", unit: "", pct: true, min: 5, desc: "Porcentaje de entradas que terminaron en recuperación. Mínimo 5 partidos." },
  { k: "shotPct", label: "Puntería", unit: "", pct: true, min: 5, desc: "Porcentaje de tiros que terminaron en gol. Mínimo 5 partidos." },
  { k: "wr", label: "Gana cuando juega", unit: "ganados", pct: true, min: 5, desc: "Porcentaje de victorias del club en los partidos que jugó. Mínimo 5 partidos." },
  { k: "pj", label: "Presencia", unit: "partidos", desc: "Partidos jugados con el club." },
  { k: "rc", label: "Tarjetas rojas", unit: "rojas", desc: "Expulsiones. Aquí estar arriba no es un orgullo." },
];

export function roleOf(p, players) {
  if (!players.length) return null;
  const rank = (k) => players.slice().sort((a, b) => b[k] - a[k]).findIndex((x) => x.tag === p.tag);
  const ord = (i) => (i === 0 ? "el que más" : `el ${i + 1}º que más`);
  const cands = [
    { k: "gpm", t: "Definidor", d: (x, i) => `Marca ${fmt.dec(x.gpm, 2)} goles por partido: ${ord(i)} anota por partido en el plantel.` },
    { k: "apm", t: "Creador", d: (x, i) => `Da ${fmt.dec(x.apm, 2)} asistencias por partido: ${ord(i)} asiste del plantel.` },
    { k: "tackpm", t: "Recuperador", d: (x, i) => `Hace ${fmt.dec(x.tackpm, 1)} entradas por partido: ${ord(i)} va al choque.` },
    { k: "passpm", t: "Motor del juego", d: (x, i) => `Completa ${fmt.dec(x.passpm, 1)} pases por partido: ${ord(i)} mueve la pelota.` },
    { k: "passPct", t: "Metrónomo", d: (x) => `Acierta el ${x.passPct}% de sus pases; casi nunca regala la pelota.` },
    { k: "momRate", t: "Decisivo", d: (x) => `Es MVP en el ${fmt.dec(x.momRate, 0)}% de sus partidos.` },
    { k: "rating", t: "Regular", d: (x) => `Su nota media de ${fmt.dec(x.rating, 1)} dice que rinde partido tras partido.` },
    { k: "wr", t: "Amuleto", d: (x) => `El club gana el ${x.wr}% de los partidos en los que él juega.` },
  ];
  const scored = cands.map((c, i) => ({ ...c, place: rank(c.k), r: rank(c.k) + i * 0.01 })).sort((a, b) => a.r - b.r);
  const c = scored[0];
  return { title: c.t, text: c.d(p, c.place) };
}

export const fmt = {
  int: (v) => Math.round(v).toLocaleString("es-CO"),
  dec: (v, d = 1) => (+v).toLocaleString("es-CO", { minimumFractionDigits: d, maximumFractionDigits: d }),
  pct: (v, d = 0) => `${(+v).toLocaleString("es-CO", { maximumFractionDigits: d })}%`,
  sign: (v) => (v > 0 ? `+${v}` : `${v}`),
};
