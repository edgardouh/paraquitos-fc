// Servidor local para probar el sitio sin Netlify: sirve /public y ejecuta las funciones.
import http from "node:http";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url))); // raíz del proyecto
process.env.PQ_LOCAL_STORE ||= path.join(root, ".store");
process.env.LINEUP_PIN ||= "1234";
process.env.SYNC_KEY ||= "dev-key";
const routes = { "/api/data": "data", "/api/pulse": "pulse", "/api/lineup": "lineup", "/api/ingest": "ingest" };
const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".woff2": "font/woff2", ".webmanifest": "application/manifest+json" };

http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost");
  if (routes[url.pathname]) {
    const mod = await import(pathToFileURL(path.join(root, "netlify/functions", routes[url.pathname] + ".mjs")));
    const body = ["GET", "HEAD"].includes(req.method) ? undefined : await new Promise((ok) => { let b = ""; req.on("data", (c) => (b += c)); req.on("end", () => ok(b)); });
    const r = await mod.default(new Request(url, { method: req.method, headers: req.headers, body }), {});
    res.writeHead(r.status, Object.fromEntries(r.headers));
    return res.end(await r.text());
  }
  let p = path.join(root, "public", url.pathname === "/" ? "index.html" : url.pathname);
  try { const data = await fs.readFile(p); res.writeHead(200, { "content-type": types[path.extname(p)] || "application/octet-stream" }); res.end(data); }
  catch { res.writeHead(404); res.end("no"); }
}).listen(process.env.PORT || 8787, () => console.log("http://localhost:" + (process.env.PORT || 8787)));
