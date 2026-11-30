// Lectura de la API pública de Pro Clubs de EA y compactación de partidos.
export const CLUB_ID = process.env.EA_CLUB_ID || "1530158";
export const PLATFORM = process.env.EA_PLATFORM || "common-gen5";
const BASE = "https://proclubs.ea.com/api/fc";

const HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  Accept: "application/json, text/plain, */*",
  "Accept-Language": "es-ES,es;q=0.9,en;q=0.8",
  Referer: "https://www.ea.com/",
  Origin: "https://www.ea.com",
};

async function get(path) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 12000);
  try {
    const r = await fetch(`${BASE}/${path}`, { headers: HEADERS, signal: ctrl.signal });
    if (!r.ok) throw Object.assign(new Error(`EA ${r.status}`), { status: r.status });
    return await r.json();
  } finally {
    clearTimeout(t);
  }
}

export const MATCH_TYPES = { leagueMatch: "liga", playoffMatch: "playoff", friendlyMatch: "amistoso" };

// Descarga todo lo que necesita el sitio. Lanza error si EA bloquea.
export async function fetchAll() {
  const q = `platform=${PLATFORM}`;
  const [overall, members, career, ...matchLists] = await Promise.all([
    get(`clubs/overallStats?${q}&clubIds=${CLUB_ID}`),
    get(`members/stats?${q}&clubId=${CLUB_ID}`),
    get(`members/career/stats?${q}&clubId=${CLUB_ID}`),
    ...Object.keys(MATCH_TYPES).map((t) =>
      get(`clubs/matches?${q}&clubIds=${CLUB_ID}&matchType=${t}&maxResultCount=10`).catch(() => [])
    ),
  ]);
  const matches = {};
  Object.keys(MATCH_TYPES).forEach((t, i) => (matches[t] = matchLists[i] || []));
  return { overall, members, career, matches };
}

const n = (v) => (v === undefined || v === null || v === "" ? 0 : Number(v));

// Convierte un partido crudo de EA (≈12 KB) en uno compacto (≈1 KB) centrado en nuestro club.
export function compactMatch(raw, type, clubId = CLUB_ID) {
  const id = String(raw.matchId);
  const clubs = raw.clubs || {};
  const us = clubs[clubId];
  if (!us) return null;
  const oppId = Object.keys(clubs).find((k) => k !== String(clubId));
  const opp = clubs[oppId] || {};
  const gf = n(us.goals);
  const ga = n(us.goalsAgainst);
  const players = Object.entries((raw.players || {})[clubId] || {}).map(([pid, p]) => ({
    n: p.playername,
    pos: p.pos,
    r: n(p.rating),
    g: n(p.goals),
    a: n(p.assists),
    sh: n(p.shots),
    pa: n(p.passattempts),
    pm: n(p.passesmade),
    ta: n(p.tackleattempts),
    tm: n(p.tacklesmade),
    mom: n(p.mom),
    rc: n(p.redcards),
    sv: n(p.saves),
    cs: n(p.cleansheetsany),
    sec: n(p.secondsPlayed),
  }));
  const oppAgg = (raw.aggregate || {})[oppId] || {};
  return {
    id,
    ts: n(raw.timestamp) || n(us.date),
    type: MATCH_TYPES[type] || type,
    opp: {
      id: oppId || null,
      name: (opp.details && opp.details.name) || "Rival",
      crest: (opp.details && opp.details.customKit && opp.details.customKit.crestAssetId) || null,
      team: (opp.details && opp.details.teamId) || null,
    },
    gf,
    ga,
    res: gf > ga ? "W" : gf < ga ? "L" : "D",
    dnf: n(us.winnerByDnf) === 1 || n(opp.winnerByDnf) === 1,
    players,
    oppStats: {
      sh: n(oppAgg.shots),
      pa: n(oppAgg.passattempts),
      pm: n(oppAgg.passesmade),
      ta: n(oppAgg.tackleattempts),
      tm: n(oppAgg.tacklesmade),
      r: n(oppAgg.rating),
      np: Object.keys(((raw.players || {})[oppId]) || {}).length,
    },
  };
}

export function compactAll(matchesByType, clubId = CLUB_ID) {
  const out = [];
  for (const [type, list] of Object.entries(matchesByType || {})) {
    for (const raw of Array.isArray(list) ? list : []) {
      const m = compactMatch(raw, type, clubId);
      if (m) out.push(m);
    }
  }
  return out;
}

export function slimSnapshot(payload) {
  const overall = Array.isArray(payload.overall) ? payload.overall[0] || {} : payload.overall || {};
  return {
    overall,
    members: (payload.members && payload.members.members) || [],
    positionCount: (payload.members && payload.members.positionCount) || {},
    career: (payload.career && payload.career.members) || [],
  };
}
