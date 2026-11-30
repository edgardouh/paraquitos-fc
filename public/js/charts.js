// Gráficos en SVG puro (sin librerías).
import { esc } from "./ui.js";

let uid = 0;
const gold = (id) => `<linearGradient id="${id}" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#ffc648" stop-opacity=".45"/><stop offset="1" stop-color="#ffc648" stop-opacity="0"/></linearGradient>`;

// Línea con área. points: [{x:label, y:value, tip}]
export function lineChart(points, { h = 200, yMin, yMax, fmtY = (v) => v, ref } = {}) {
  if (!points.length) return "";
  const narrow = typeof innerWidth !== "undefined" && innerWidth < 640;
  const W = narrow ? 360 : 640, H = narrow ? Math.round(h * 0.78) : h, L = 30, R = 10, T = 14, B = 26;
  const ys = points.map((p) => p.y);
  const lo = yMin ?? Math.min(...ys), hi = yMax ?? Math.max(...ys);
  const span = hi - lo || 1;
  const X = (i) => L + (points.length === 1 ? (W - L - R) / 2 : (i * (W - L - R)) / (points.length - 1));
  const Y = (v) => T + (1 - (v - lo) / span) * (H - T - B);
  const id = "lg" + ++uid;
  const d = points.map((p, i) => `${i ? "L" : "M"}${X(i).toFixed(1)},${Y(p.y).toFixed(1)}`).join("");
  const area = `${d}L${X(points.length - 1)},${H - B}L${X(0)},${H - B}Z`;
  const ticks = [lo, lo + span / 2, hi];
  const every = Math.ceil(points.length / (narrow ? 5 : 8));
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img">
    <defs>${gold(id)}</defs>
    ${ticks.map((t) => `<line class="gridl" x1="${L}" x2="${W - R}" y1="${Y(t)}" y2="${Y(t)}"/><text x="${L - 8}" y="${Y(t) + 4}" text-anchor="end">${fmtY(t)}</text>`).join("")}
    ${ref != null ? `<line x1="${L}" x2="${W - R}" y1="${Y(ref)}" y2="${Y(ref)}" stroke="#fff1c4" stroke-opacity=".35" stroke-dasharray="4 5"/>` : ""}
    <path class="pop" d="${area}" fill="url(#${id})"/>
    <path class="draw" d="${d}" fill="none" stroke="#ffc648" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/>
    ${points.map((p, i) => `<circle class="pop" cx="${X(i)}" cy="${Y(p.y)}" r="3.6" fill="#0d0b08" stroke="#ffc648" stroke-width="2"><title>${esc(p.tip || `${p.x}: ${fmtY(p.y)}`)}</title></circle>`).join("")}
    ${points.map((p, i) => (i % every === 0 || (i === points.length - 1 && i % every >= every / 2 + 0.5) ? `<text x="${X(i)}" y="${H - 6}" text-anchor="middle">${esc(p.x)}</text>` : "")).join("")}
  </svg>`;
}

// Barras apiladas por resultado. days: [{label, W, D, L}]
export function stackBars(days, { h = 210 } = {}) {
  if (!days.length) return "";
  const narrow = typeof innerWidth !== "undefined" && innerWidth < 640;
  const W = narrow ? 360 : 640, H = narrow ? Math.round(h * 0.8) : h, L = 22, R = 6, T = 10, B = 26;
  const max = Math.max(1, ...days.map((d) => d.W + d.D + d.L));
  const bw = Math.min(34, ((W - L - R) / days.length) * 0.62);
  const X = (i) => L + ((i + 0.5) * (W - L - R)) / days.length;
  const Hs = (v) => (v / max) * (H - T - B);
  const cols = { W: "#7fd99a", D: "#e9cf86", L: "#f07a6a" };
  const every = Math.ceil(days.length / (narrow ? 7 : 10));
  const ticks = [...new Set([0, Math.ceil(max / 2), max])];
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img">
    ${ticks.map((t) => `<line class="gridl" x1="${L}" x2="${W - R}" y1="${H - B - Hs(t)}" y2="${H - B - Hs(t)}"/><text x="${L - 8}" y="${H - B - Hs(t) + 4}" text-anchor="end">${t}</text>`).join("")}
    ${days.map((d, i) => {
      let y = H - B; let out = "";
      for (const k of ["W", "D", "L"]) {
        if (!d[k]) continue;
        const hh = Hs(d[k]); y -= hh;
        out += `<rect class="grow" x="${X(i) - bw / 2}" y="${y}" width="${bw}" height="${hh}" rx="4" fill="${cols[k]}" style="transition-delay:${i * 30}ms"><title>${esc(d.label)}: ${d.W} G · ${d.D} E · ${d.L} P</title></rect>`;
      }
      return out + (i % every === 0 ? `<text x="${X(i)}" y="${H - 7}" text-anchor="middle">${esc(d.short || d.label)}</text>` : "");
    }).join("")}
  </svg>`;
}

// Radar. axes: [{label, v (0-100)}], series: [{values:[...], color}]
export function radar(axes, series, { size = 320 } = {}) {
  const c = size / 2, r = size / 2 - 46, n = axes.length;
  const pt = (i, v) => { const a = -Math.PI / 2 + (i * 2 * Math.PI) / n; return [c + Math.cos(a) * r * (v / 100), c + Math.sin(a) * r * (v / 100)]; };
  const ring = (v) => axes.map((_, i) => pt(i, v).join(",")).join(" ");
  return `<svg class="chart" viewBox="0 0 ${size} ${size}" role="img">
    ${[25, 50, 75, 100].map((v) => `<polygon points="${ring(v)}" fill="none" class="gridl" stroke="rgba(255,214,140,.1)"/>`).join("")}
    ${axes.map((a, i) => { const [x, y] = pt(i, 100); const [lx, ly] = pt(i, 122); return `<line x1="${c}" y1="${c}" x2="${x}" y2="${y}" stroke="rgba(255,214,140,.08)"/><text class="lbl-strong" x="${lx}" y="${ly + 4}" text-anchor="middle">${esc(a.label)}</text>`; }).join("")}
    ${series.map((s) => `<polygon class="pop" points="${s.values.map((v, i) => pt(i, Math.max(4, v)).join(",")).join(" ")}" fill="${s.color}" fill-opacity=".18" stroke="${s.color}" stroke-width="2" stroke-linejoin="round"/>`).join("")}
    ${series.map((s) => s.values.map((v, i) => { const [x, y] = pt(i, Math.max(4, v)); return `<circle class="pop" cx="${x}" cy="${y}" r="3.4" fill="${s.color}"/>`; }).join("")).join("")}
  </svg>`;
}

// Color de calor dorado para valor 0..1
export function heatColor(t) {
  if (t <= 0) return "rgba(255,240,210,.05)";
  const stops = [[0, [58, 40, 12]], [0.45, [186, 119, 0]], [0.8, [255, 198, 72]], [1, [255, 241, 196]]];
  let a = stops[0], b = stops[stops.length - 1];
  for (let i = 0; i < stops.length - 1; i++) if (t >= stops[i][0] && t <= stops[i + 1][0]) { a = stops[i]; b = stops[i + 1]; break; }
  const k = (t - a[0]) / (b[0] - a[0] || 1);
  const c = a[1].map((v, i) => Math.round(v + (b[1][i] - v) * k));
  return `rgb(${c.join(",")})`;
}

// Cancha vertical con líneas (para mapa de zonas y alineación).
export const PITCH_LINES = `<svg class="lines" viewBox="0 0 68 100" preserveAspectRatio="none" aria-hidden="true">
  <rect x="3" y="3" width="62" height="94" rx="1"/><line x1="3" y1="50" x2="65" y2="50"/><circle cx="34" cy="50" r="8"/>
  <rect x="17" y="3" width="34" height="15"/><rect x="26" y="3" width="16" height="6"/>
  <rect x="17" y="82" width="34" height="15"/><rect x="26" y="91" width="16" height="6"/>
  <path d="M27 18a8 8 0 0014 0M27 82a8 8 0 0114 0"/></svg>`;
