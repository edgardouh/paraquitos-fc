# Paraquitos FC · Estadísticas en vivo

Sitio web del club **Paraquitos FC** (EA SPORTS FC · Pro Clubs) que mantiene actualizadas las estadísticas del equipo y de cada jugador, leídas de la API pública de Pro Clubs de EA.

- **Club:** balance histórico, goles, skill rating, momento del equipo y quién lo sostiene.
- **Plantilla y fichas de jugador:** perfil de juego, puesto dentro del plantel en cada estadística, rol en el equipo, club vs. carrera y nota partido a partido.
- **Ranking:** 14 clasificaciones (totales o por partido) y récords en un solo partido.
- **Partidos:** historial con el escudo de cada rival, partidos por día, mapa de calor de horarios, rachas y detalle de cada partido.
- **Análisis:** mapa de calor del aporte, química entre jugadores, efecto de cada uno en el equipo y zonas de la cancha.
- **Duelo:** dos jugadores cara a cara.
- **Alineación del día:** se edita con un PIN y todos la ven cambiar en vivo, en cualquier dispositivo.

Club en EA: **ParaquitosFC** · ID `1530158` · plataforma `common-gen5`.

## Cómo funciona

```
GitHub Actions (cada 10 min)          Netlify
scripts/sync_ea.py  ── lee EA ──►  /api/ingest ──► Netlify Blobs (historial, alineación)
                                          │
                       navegadores ◄── /api/data, /api/pulse (cada pocos segundos)
```

- **Netlify** publica el sitio (`public/`) y corre las funciones (`netlify/functions/`). Los datos se guardan en **Netlify Blobs**, que viene incluido con el sitio. No hay base de datos que crear.
- **GitHub Actions** ejecuta `scripts/sync_ea.py` cada 10 minutos en los servidores de GitHub. Lee EA presentándose como Chrome, porque EA rechaza las lecturas que no parecen de un navegador, y envía los datos al sitio. No necesitas tener tu PC prendida.
- EA solo entrega los últimos 10 partidos de cada tipo. El sitio guarda cada partido que recibe, así que el historial crece solo.
- Los navegadores consultan un "latido" liviano cada 4 a 8 segundos. Cuando llega un partido nuevo o cambia la alineación, la página se actualiza sola y muestra un aviso.

## Estructura

```
public/                 sitio (HTML, CSS, JS, escudo, fuentes, imagen del plantel)
  data/seed.json        datos reales del club para el primer arranque
netlify/functions/      data · pulse · lineup · ingest · sync (programada)
netlify/lib/            lectura de EA, almacenamiento, utilidades
scripts/sync_ea.py      sincronizador EA → sitio (lo usa GitHub Actions)
scripts/dev-server.mjs  servidor local para pruebas
.github/workflows/      sync-ea.yml: la sincronización automática
netlify.toml            configuración de Netlify
```

## Puesta en marcha (una sola vez)

### 1. Subir el proyecto a GitHub
Con [GitHub Desktop](https://desktop.github.com/): *File → Add local repository*, elige esta carpeta y luego *Publish repository*.

Déjalo **público** (desmarca "Keep this code private"). El código no tiene claves: las claves van aparte, en Netlify y GitHub. En repositorios públicos GitHub Actions es gratis e ilimitado. Si lo prefieres privado, cambia en `.github/workflows/sync-ea.yml` el `*/10` por `*/30` para no pasarte de los 2.000 minutos gratis al mes.

### 2. Publicar en Netlify
1. En [app.netlify.com](https://app.netlify.com): *Add new project → Import an existing project → GitHub* y elige el repositorio. Netlify lee `netlify.toml`, así que no hay que configurar nada más. Dale a *Deploy*.
2. Anota la dirección que te da, por ejemplo `https://paraquitos.netlify.app` (puedes cambiarla en *Domain management*).
3. En *Project configuration → Environment variables* crea:

| Variable | Ejemplo | Para qué |
|---|---|---|
| `LINEUP_PIN` | `4821` | PIN para editar la alineación del día |
| `SYNC_KEY` | `paraquitos-oro-2026-k39x` | Llave secreta para que solo tu sincronización pueda enviar datos |

4. Ve a *Deploys → Trigger deploy* para que el sitio tome las variables.

### 3. Activar la sincronización automática en GitHub
En el repositorio: *Settings → Secrets and variables → Actions*.
- Pestaña **Variables** → *New repository variable*: `SITE_URL` = la dirección de Netlify, sin `/` al final.
- Pestaña **Secrets** → *New repository secret*: `SYNC_KEY` = el mismo valor que pusiste en Netlify.

Luego, en *Actions → Sincronizar EA → Run workflow*, lánzalo una vez para probar. Si queda en verde, ya está: correrá solo cada 10 minutos. En el registro verás algo como `EA ok (14 partidos leídos) · nuevos: 14`.

## Si EA bloqueara a GitHub

Es raro, pero EA podría rechazar las lecturas desde los servidores de GitHub. Lo verás porque *Actions* queda en rojo con `EA respondió 403`. En ese caso puedes correr la misma sincronización desde tu PC mientras juegan:

```
pip install -r scripts/requirements.txt
set SITE_URL=https://paraquitos.netlify.app
set SYNC_KEY=tu-llave
python scripts/sync_ea.py --loop
```

Además, Netlify intenta leer EA por su cuenta cada 10 minutos (`netlify/functions/sync.mjs`) y lo omite si GitHub ya sincronizó hace poco.

## Desarrollo local

```
npm install
npm run dev        # http://localhost:8787 · PIN de prueba 1234
```

## Notas

- **Escudos de los rivales:** salen de EA usando el `crestAssetId` de cada club, o su `teamId` si usa un escudo real. Si EA no tiene la imagen, se muestra la inicial del rival.
- **Mapas de calor:** EA no publica en qué parte de la cancha estuvo cada jugador. Los mapas son de aporte estadístico, de horarios y de zonas según la posición de cada uno en EA.
- **"Tiros estimados"** se calculan con los goles y el porcentaje de puntería que reporta EA.
- **Fuentes:** Aerob Sport y la fuente del lema se convirtieron a formato web desde las que tienes instaladas. Confirma que su licencia permita uso en web.
