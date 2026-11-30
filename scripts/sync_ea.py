"""
Sincroniza las estadísticas de Paraquitos FC desde la API pública de Pro Clubs de EA
hacia el sitio (endpoint /api/ingest).

EA rechaza las peticiones que no parecen de un navegador, por eso se usa curl_cffi,
que se presenta como Chrome. Lo ejecuta GitHub Actions cada 10 minutos
(.github/workflows/sync-ea.yml), así que normalmente no hay que correrlo a mano.

Variables de entorno:
  SITE_URL     dirección del sitio, p. ej. https://paraquitos.netlify.app
  SYNC_KEY     la misma llave configurada en Netlify
  EA_CLUB_ID   (opcional) 1530158
  EA_PLATFORM  (opcional) common-gen5

Uso manual:  python scripts/sync_ea.py            # una vez
             python scripts/sync_ea.py --loop     # cada 2 minutos
"""
import json
import os
import sys
import time
from datetime import datetime

from curl_cffi import requests

SITE = os.environ.get("SITE_URL", "").rstrip("/")
KEY = os.environ.get("SYNC_KEY", "")
CLUB = os.environ.get("EA_CLUB_ID") or "1530158"
PLATFORM = os.environ.get("EA_PLATFORM") or "common-gen5"
BASE = "https://proclubs.ea.com/api/fc"
HEADERS = {"Referer": "https://www.ea.com/", "Accept": "application/json"}
MATCH_TYPES = ["leagueMatch", "playoffMatch", "friendlyMatch"]


def ea(path, tries=3):
    last = None
    for i in range(tries):
        try:
            r = requests.get(f"{BASE}/{path}", headers=HEADERS, impersonate="chrome", timeout=25)
            if r.status_code == 200:
                return r.json()
            last = RuntimeError(f"EA respondió {r.status_code} en {path.split('?')[0]}")
        except Exception as e:  # red inestable
            last = e
        time.sleep(2 * (i + 1))
    raise last


def download():
    q = f"platform={PLATFORM}"
    data = {
        "overall": ea(f"clubs/overallStats?{q}&clubIds={CLUB}"),
        "members": ea(f"members/stats?{q}&clubId={CLUB}"),
        "career": ea(f"members/career/stats?{q}&clubId={CLUB}"),
        "matches": {},
    }
    for t in MATCH_TYPES:
        try:
            data["matches"][t] = ea(f"clubs/matches?{q}&clubIds={CLUB}&matchType={t}&maxResultCount=10")
        except Exception as e:
            print(f"  aviso: no pude leer {t}: {e}")
            data["matches"][t] = []
    return data


def push(data):
    r = requests.post(
        f"{SITE}/api/ingest",
        data=json.dumps(data),
        headers={"content-type": "application/json", "x-sync-key": KEY},
        timeout=40,
    )
    if r.status_code != 200:
        raise RuntimeError(f"El sitio respondió {r.status_code}: {r.text[:200]}")
    return r.json()


def once():
    stamp = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    data = download()
    n = sum(len(v) for v in data["matches"].values())
    res = push(data)
    print(f"[{stamp}] EA ok ({n} partidos leídos) · nuevos: {res.get('added', 0)} · historial: {res.get('total')}")


def main():
    if not SITE or not KEY:
        sys.exit("Faltan SITE_URL y/o SYNC_KEY.")
    if "--loop" in sys.argv:
        while True:
            try:
                once()
            except Exception as e:
                print(f"Error: {e}")
            time.sleep(120)
    once()


if __name__ == "__main__":
    main()
