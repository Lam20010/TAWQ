"""TAWQ server: serves the reporter app and the rescue portal, and keeps the shared list of reports.

No dependencies (Python 3 standard library only). Run locally with `python server.py` and open http://localhost:8000.

API
  GET   /health                 -> ok
  GET   /api/reports            -> all reports, newest first
  POST  /api/reports            -> add or replace one report (JSON body, needs "id")
  PATCH /api/reports/<id>       -> merge fields into one report
  GET   /api/stream             -> Server-Sent Events: {"type":"all","reports":[...]} then {"type":"upsert","report":{...}}
  POST  /api/reset              -> back to the demo cases (header X-Tawq-Admin must match TAWQ_ADMIN_KEY)
"""
import json
import os
import queue
import re
import threading
import time
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

ROOT = os.path.dirname(os.path.abspath(__file__))
DATA = os.environ.get("TAWQ_DATA", os.path.join(ROOT, "reports.json"))
SEED = os.path.join(ROOT, "data", "seed.json")
ADMIN = os.environ.get("TAWQ_ADMIN_KEY", "")
ION_TOKEN = os.environ.get("TAWQ_ION_TOKEN", "")  # Cesium ion token for the Google 3D drone view (set it on the host, never in the repo)
MAX_REPORTS = 500
MAX_BODY = 512 * 1024
ID_RE = re.compile(r"^[A-Za-z0-9_\-]{3,40}$")

lock = threading.Lock()
listeners = set()
reports = {}


def load():
    global reports
    for path in (DATA, SEED):
        try:
            with open(path, encoding="utf-8") as f:
                items = json.load(f)
            reports = {r["id"]: r for r in items if isinstance(r, dict) and r.get("id")}
            if path == SEED and reports:
                shift_to_now()
            return
        except (OSError, ValueError, KeyError):
            continue
    reports = {}


def shift_to_now():
    """Demo cases keep their spacing but end a few minutes ago, so they look current."""
    newest = max((r.get("createdAt") or 0) for r in reports.values())
    delta = int(time.time() * 1000) - 6 * 60 * 1000 - newest
    for r in reports.values():
        for k in ("createdAt", "updatedAt", "lastSeenAt"):
            if isinstance(r.get(k), (int, float)):
                r[k] += delta
        for lst in ("updates", "chat"):
            for e in r.get(lst) or []:
                if isinstance(e, dict) and isinstance(e.get("t"), (int, float)):
                    e["t"] += delta


def save():
    try:
        tmp = DATA + ".tmp"
        with open(tmp, "w", encoding="utf-8") as f:
            json.dump(list(reports.values()), f, ensure_ascii=False)
        os.replace(tmp, DATA)
    except OSError:
        pass  # disk is optional (Render free tier storage is temporary)


def ordered():
    return sorted(reports.values(), key=lambda r: r.get("createdAt") or 0, reverse=True)


def broadcast(msg):
    data = json.dumps(msg, ensure_ascii=False)
    for q in list(listeners):
        try:
            q.put_nowait(data)
        except queue.Full:
            pass


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=ROOT, **kw)

    def log_message(self, fmt, *args):
        if os.environ.get("TAWQ_LOG"):
            super().log_message(fmt, *args)

    def end_headers(self):
        self.send_header("X-Content-Type-Options", "nosniff")
        # microphone and location are allowed for the app itself
        self.send_header("Permissions-Policy", "microphone=(self), geolocation=(self)")
        super().end_headers()

    # ---------- helpers ----------
    def _json(self, code, obj):
        body = json.dumps(obj, ensure_ascii=False).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def _body(self):
        n = int(self.headers.get("Content-Length") or 0)
        if n <= 0 or n > MAX_BODY:
            return None
        try:
            return json.loads(self.rfile.read(n).decode("utf-8"))
        except ValueError:
            return None

    # ---------- routes ----------
    def do_GET(self):
        path = self.path.split("?", 1)[0]
        if path == "/health":
            return self._json(200, {"ok": True, "reports": len(reports)})
        if path == "/api/reports":
            with lock:
                return self._json(200, ordered())
        if path == "/api/stream":
            return self._stream()
        if path == "/api/config":
            return self._json(200, {"ionToken": ION_TOKEN})
        if path in ("/", ""):
            self.path = "/index.html"
        if path.endswith((".py", ".json")) and path.startswith(("/server", "/reports")):
            return self._json(404, {"error": "not found"})
        return super().do_GET()

    def do_POST(self):
        path = self.path.split("?", 1)[0]
        if path == "/api/reports":
            r = self._body()
            if not isinstance(r, dict) or not ID_RE.match(str(r.get("id", ""))):
                return self._json(400, {"error": "report needs an id"})
            with lock:
                reports[r["id"]] = r
                if len(reports) > MAX_REPORTS:
                    for old in ordered()[MAX_REPORTS:]:
                        reports.pop(old["id"], None)
                save()
            broadcast({"type": "upsert", "report": r})
            return self._json(200, {"ok": True})
        if path == "/api/reset":
            if not ADMIN or self.headers.get("X-Tawq-Admin") != ADMIN:
                return self._json(403, {"error": "forbidden"})
            with lock:
                try:
                    os.remove(DATA)
                except OSError:
                    pass
                load()
                items = ordered()
            broadcast({"type": "all", "reports": items})
            return self._json(200, {"ok": True})
        return self._json(404, {"error": "not found"})

    def do_PATCH(self):
        m = re.match(r"^/api/reports/([A-Za-z0-9_\-]{3,40})$", self.path.split("?", 1)[0])
        if not m:
            return self._json(404, {"error": "not found"})
        data = self._body()
        if not isinstance(data, dict):
            return self._json(400, {"error": "bad body"})
        with lock:
            r = reports.get(m.group(1))
            if not r:
                return self._json(404, {"error": "no such report"})
            data.pop("id", None)
            r.update(data)
            save()
        broadcast({"type": "upsert", "report": r})
        return self._json(200, {"ok": True})

    def _stream(self):
        self.send_response(200)
        self.send_header("Content-Type", "text/event-stream")
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Accel-Buffering", "no")
        self.end_headers()
        q = queue.Queue(maxsize=200)
        with lock:
            first = json.dumps({"type": "all", "reports": ordered()}, ensure_ascii=False)
        listeners.add(q)
        try:
            self.wfile.write(f"data: {first}\n\n".encode("utf-8"))
            self.wfile.flush()
            while True:
                try:
                    msg = q.get(timeout=20)
                    self.wfile.write(f"data: {msg}\n\n".encode("utf-8"))
                except queue.Empty:
                    self.wfile.write(b": ping\n\n")  # keeps proxies from closing the stream
                self.wfile.flush()
        except (BrokenPipeError, ConnectionResetError, OSError):
            pass
        finally:
            listeners.discard(q)


if __name__ == "__main__":
    load()
    port = int(os.environ.get("PORT", "8000"))
    srv = ThreadingHTTPServer(("0.0.0.0", port), Handler)
    srv.daemon_threads = True
    print(f"TAWQ running on http://localhost:{port}  ({len(reports)} reports)")
    srv.serve_forever()
