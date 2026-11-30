export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const P = {
  club: '<path d="M12 3l7 3v5c0 4.6-3 8.4-7 10-4-1.6-7-5.4-7-10V6l7-3z"/><path d="M9.5 9.5h4a2 2 0 010 4h-4v-4zM9.5 13.5V16"/>',
  squad: '<circle cx="9" cy="8" r="3.2"/><path d="M3.5 19c.6-3.2 2.8-5 5.5-5s4.9 1.8 5.5 5"/><circle cx="17" cy="9" r="2.6"/><path d="M16 14.2c2.4.1 4 1.7 4.5 4.3"/>',
  rank: '<path d="M7 20V11M12 20V5M17 20v-6"/><path d="M4 20h16"/>',
  calendar: '<rect x="3.5" y="5" width="17" height="15" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  lab: '<path d="M4 4h4v4H4zM10 4h4v4h-4zM16 4h4v4h-4zM4 10h4v4H4zM10 10h4v4h-4zM16 10h4v4h-4zM4 16h4v4H4zM10 16h4v4h-4zM16 16h4v4h-4z"/>',
  pitch: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M4 12h16"/><circle cx="12" cy="12" r="2.6"/><path d="M9 3v3h6V3M9 21v-3h6v3"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  back: '<path d="M19 12H5M11 18l-6-6 6-6"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  ball: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5l3.6 2.6-1.4 4.2H9.8l-1.4-4.2L12 7.5z"/>',
  boot: '<path d="M4 15l2-8h5l1 4 7 2.5c1 .4 1.5 1.4 1 2.5H4z"/><path d="M4 18h16"/>',
  star: '<path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.8l-5.2 2.8 1-5.8-4.3-4.1 5.9-.8L12 3.5z"/>',
  shield: '<path d="M12 3l7 3v5c0 4.6-3 8.4-7 10-4-1.6-7-5.4-7-10V6l7-3z"/>',
  trend: '<path d="M4 17l5-5 4 3 7-8"/><path d="M15 7h5v5"/>',
  target: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1"/>',
  flame: '<path d="M12 21c-3.6 0-6-2.4-6-5.6 0-3 2-4.6 3-7.4 1.6 1.2 2.2 2.6 2.2 4 .9-.6 1.6-2 1.6-4.5C16 9.4 18 12.4 18 15.4 18 18.6 15.6 21 12 21z"/>',
  lock: '<rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8 10.5V8a4 4 0 018 0v2.5"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16v4z"/><path d="M13.5 6.5l4 4"/>',
  swap: '<path d="M7 7h12l-3-3M17 17H5l3 3"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  pass: '<path d="M4 16c4-8 12-8 16 0"/><path d="M17 12.5l3 3.5-4 .5"/>',
};
export const icon = (k, cls = "") => `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[k] || ""}</svg>`;

export const CREST = "/assets/escudo.svg";

// Escudos de los rivales: EA los sirve por crestAssetId (escudo creado) o teamId (escudo real).
const CREST_BASE = "https://eafc24.content.easports.com/fifa/fltOnlineAssets/24B23FDE-7835-41C2-87A2-F453DFDB2E82/2024/fcweb/crests/256x256/l";
const crestUrl = (id) => `${CREST_BASE}${encodeURIComponent(id)}.png`;
export function oppCrest(opp, size = 40) {
  const initial = esc(((opp && opp.name) || "?").trim().charAt(0).toUpperCase() || "?");
  const ids = [opp && opp.crest, opp && opp.team].filter(Boolean);
  const img = ids.length ? `<img src="${crestUrl(ids[0])}" data-next="${esc(ids[1] || "")}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="pqCrest(this)">` : "";
  return `<span class="oc" style="--s:${size}px" aria-hidden="true"><b>${initial}</b>${img}</span>`;
}
window.pqCrest = (img) => {
  const next = img.dataset.next;
  if (next) { img.dataset.next = ""; img.src = crestUrl(next); } else img.remove();
};

export function ago(ms) {
  if (!ms) return "sin datos";
  const s = Math.max(0, (Date.now() - ms) / 1000);
  if (s < 50) return "hace un momento";
  if (s < 3600) return `hace ${Math.round(s / 60)} min`;
  if (s < 86400) return `hace ${Math.round(s / 3600)} h`;
  const d = Math.round(s / 86400);
  return d === 1 ? "ayer" : `hace ${d} días`;
}
const DAYS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
const MONTHS = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
export function dayLabel(d) {
  const t = new Date(); const y = new Date(); y.setDate(t.getDate() - 1);
  const same = (a, b) => a.toDateString() === b.toDateString();
  if (same(d, t)) return "Hoy";
  if (same(d, y)) return "Ayer";
  return `${DAYS[d.getDay()][0].toUpperCase() + DAYS[d.getDay()].slice(1)} ${d.getDate()} de ${MONTHS[d.getMonth()]}`;
}
export const shortDate = (d) => `${d.getDate()} ${MONTHS[d.getMonth()]}`;
export const hour = (d) => d.toLocaleTimeString("es-CO", { hour: "numeric", minute: "2-digit" });

// Animaciones de entrada: aparición escalonada, conteo de números y barras.
let io;
export function enhance(root) {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  io && io.disconnect();
  io = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting) { reveal(e.target, reduce); io.unobserve(e.target); }
  }, { rootMargin: "0px 0px -8% 0px" });
  root.querySelectorAll(".rv").forEach((el, i) => { if (!el.style.getPropertyValue("--i")) el.style.setProperty("--i", String(i % 8)); io.observe(el); });
  root.querySelectorAll("path.draw, polyline.draw").forEach((p) => { try { p.style.setProperty("--len", String(Math.ceil(p.getTotalLength()))); } catch {} });
}
function reveal(el, reduce) {
  el.classList.add("in");
  el.querySelectorAll("[data-count]").forEach((n) => countUp(n, reduce));
}
export function countUp(el, reduce) {
  const to = parseFloat(el.dataset.count);
  const dec = +(el.dataset.dec || 0);
  const suf = el.dataset.suf || "";
  const show = (v) => (el.textContent = v.toLocaleString("es-CO", { minimumFractionDigits: dec, maximumFractionDigits: dec }) + suf);
  if (reduce || !isFinite(to)) return show(to || 0);
  const t0 = performance.now(), dur = 1100;
  const step = (t) => { const k = Math.min(1, (t - t0) / dur); show(to * (1 - Math.pow(1 - k, 4))); if (k < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}
export const cnt = (v, dec = 0, suf = "") => `<span data-count="${v}" data-dec="${dec}" data-suf="${suf}">0</span>`;

export function storage(key, val) {
  try {
    if (val === undefined) return localStorage.getItem(key);
    if (val === null) localStorage.removeItem(key); else localStorage.setItem(key, val);
  } catch { return null; }
}
