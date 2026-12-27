"""
Initialize and verify a live, zero-signup CORS-enabled Cloud JSON Top-20 Leaderboard
using data/leaderboard.json, verify HTTP 200 on both read (GET) and replace (PUT/POST),
and automatically inject CLOUD_JSON_URL into js/leaderboard.js.
"""

import json
import re
import sys
import urllib.request
import urllib.error
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SEED_FILE = ROOT / "data" / "leaderboard.json"
LEADERBOARD_JS = ROOT / "js" / "leaderboard.js"

JSONBLOB_API = "https://jsonblob.com/api/jsonBlob"
TEXTDB_LIVE_URL = "https://textdb.dev/api/data/vana-rakshaka-kavantissa-top20-2026"
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"


def try_jsonblob(seed_bytes):
    headers = {
        "Content-Type": "application/json",
        "Accept": "application/json",
        "User-Agent": UA,
    }
    req = urllib.request.Request(JSONBLOB_API, data=seed_bytes, headers=headers, method="POST")
    with urllib.request.urlopen(req, timeout=15) as resp:
        loc = resp.headers.get("Location") or resp.headers.get("location")
        if resp.status not in (200, 201) or not loc:
            raise RuntimeError(f"jsonblob unexpected status={resp.status}")
        blob_url = loc.strip()
        if blob_url.startswith("/"):
            blob_url = "https://jsonblob.com" + blob_url
        elif blob_url.startswith("http://"):
            blob_url = "https://" + blob_url[len("http://"):]

    # Verify GET & PUT
    with urllib.request.urlopen(urllib.request.Request(blob_url, headers={"Accept": "application/json", "User-Agent": UA}), timeout=15) as r_get:
        data = json.loads(r_get.read().decode("utf-8"))
        assert r_get.status == 200 and isinstance(data.get("top"), list)
    with urllib.request.urlopen(urllib.request.Request(blob_url, data=seed_bytes, headers=headers, method="PUT"), timeout=15) as r_put:
        data2 = json.loads(r_put.read().decode("utf-8"))
        assert r_put.status == 200 and isinstance(data2.get("top"), list)
    return blob_url


def init_textdb(seed_bytes):
    # textdb.dev: zero-signup, CORS Access-Control-Allow-Origin: *, POST text/plain replaces stored JSON
    post_headers = {
        "Content-Type": "text/plain",
        "Origin": "https://wdjanuradha.github.io",
        "User-Agent": UA,
    }
    req_post = urllib.request.Request(TEXTDB_LIVE_URL, data=seed_bytes, headers=post_headers, method="POST")
    with urllib.request.urlopen(req_post, timeout=15) as r_post:
        body = r_post.read().decode("utf-8")
        parsed = json.loads(body)
        acao = r_post.headers.get("Access-Control-Allow-Origin")
        print(f"POST replace verify: HTTP {r_post.status}, ACAO={acao}, entries={len(parsed.get('top', []))}")
        if r_post.status != 200 or not isinstance(parsed.get("top"), list):
            raise RuntimeError("textdb POST verification failed")

    # Verify GET returns HTTP 200 + valid JSON + intact Sinhala names
    req_get = urllib.request.Request(TEXTDB_LIVE_URL, headers={"Origin": "https://wdjanuradha.github.io", "User-Agent": UA}, method="GET")
    with urllib.request.urlopen(req_get, timeout=15) as r_get:
        body = r_get.read().decode("utf-8")
        parsed = json.loads(body)
        acao = r_get.headers.get("Access-Control-Allow-Origin")
        print(f"GET verify: HTTP {r_get.status}, ACAO={acao}, entries={len(parsed.get('top', []))}")
        if r_get.status != 200 or len(parsed.get("top", [])) < 8:
            raise RuntimeError("textdb GET verification failed")
    return TEXTDB_LIVE_URL


def main():
    seed_bytes = SEED_FILE.read_bytes()
    seed_data = json.loads(seed_bytes.decode("utf-8"))
    print(f"Loaded seed JSON with {len(seed_data.get('top', []))} benchmark rangers.")

    live_url = None
    try:
        live_url = try_jsonblob(seed_bytes)
        print(f"Created & verified jsonblob endpoint: {live_url}")
    except Exception as exc:
        print(f"jsonblob.com unavailable ({exc}); switching to live CORS-enabled textdb.dev endpoint...")
        live_url = init_textdb(seed_bytes)
        print(f"Initialized & verified live cloud JSON endpoint: {live_url}")

    js_src = LEADERBOARD_JS.read_text(encoding="utf-8")
    new_src, count = re.subn(
        r'export const CLOUD_JSON_URL\s*=\s*"[^"]*";',
        f'export const CLOUD_JSON_URL = "{live_url}";',
        js_src,
        count=1,
    )
    if count != 1:
        print("ERROR: Could not find CLOUD_JSON_URL in js/leaderboard.js", file=sys.stderr)
        sys.exit(1)

    LEADERBOARD_JS.write_text(new_src, encoding="utf-8")
    print(f"Injected CLOUD_JSON_URL into {LEADERBOARD_JS}")
    print(f"LIVE_CLOUD_JSON_URL={live_url}")


if __name__ == "__main__":
    main()
