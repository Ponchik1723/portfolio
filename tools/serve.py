"""Локальный сервер витрины и админки портфолио. Только stdlib, только 127.0.0.1."""
import base64
import json
import os
import re
import threading
import datetime
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlparse, unquote

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
WEB = os.path.join(ROOT, "web")
DATA = os.path.join(WEB, "data", "projects.json")
PREV = os.path.join(WEB, "assets", "previews")
LOCK = threading.Lock()
PORT = int(os.environ.get("PORT", "8765"))
MIME_EXT = {"image/png": ".png", "image/jpeg": ".jpg", "image/svg+xml": ".svg", "image/webp": ".webp"}


def now():
    return datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def read_store():
    with open(DATA, encoding="utf-8") as f:
        return json.load(f)


def write_store(obj):
    tmp = DATA + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(obj, f, ensure_ascii=False, indent=2)
    if os.path.exists(DATA):
        os.replace(DATA, DATA + ".bak")
    os.replace(tmp, DATA)


def slug(text):
    s = re.sub(r"[^a-z0-9]+", "-", (text or "").lower()).strip("-")
    return s or "project"


def docs_list():
    p = os.path.join(WEB, "data", "docs.json")
    try:
        with open(p, encoding="utf-8") as f:
            return json.load(f).get("docs", [])
    except Exception:
        return []


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=WEB, **kw)

    def log_message(self, fmt, *args):
        pass

    def end_headers(self):
        p = urlparse(self.path).path
        if p.startswith("/api/") or p.startswith("/data/"):
            self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def _json(self, code, obj):
        body = json.dumps(obj, ensure_ascii=False).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def _body(self):
        n = int(self.headers.get("Content-Length", 0) or 0)
        if not n:
            return {}
        try:
            return json.loads(self.rfile.read(n).decode("utf-8"))
        except Exception:
            return {}

    def do_GET(self):
        p = urlparse(self.path).path
        if p in ("/admin", "/admin/"):
            self.path = "/admin.html"
            return super().do_GET()
        if p == "/api/projects":
            with LOCK:
                store = read_store()
            return self._json(200, {"projects": store.get("projects", []), "docs": docs_list()})
        if p == "/api/backup":
            with LOCK:
                store = read_store()
            body = json.dumps(store, ensure_ascii=False, indent=2).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Disposition", 'attachment; filename="projects-backup.json"')
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return
        if p.startswith("/api/"):
            return self._json(404, {"error": "unknown endpoint"})
        return super().do_GET()

    def do_POST(self):
        p = urlparse(self.path).path
        b = self._body()
        with LOCK:
            store = read_store()
            projects = store.get("projects", [])
            if p == "/api/projects":
                name = (b.get("name") or "").strip()
                if not name:
                    return self._json(400, {"error": "name обязателен"})
                pid = slug(b.get("id") or name)
                base = pid
                i = 2
                while any(x["id"] == pid for x in projects):
                    pid = base + "-" + str(i)
                    i += 1
                proj = {
                    "id": pid, "name": name, "tag": b.get("tag") or "ПРОЕКТ",
                    "desc": b.get("desc") or "", "stack": b.get("stack") or [],
                    "status": b.get("status") if b.get("status") in ("private", "public") else "private",
                    "accent": b.get("accent") if b.get("accent") in ("teal", "info", "mag", "warn") else "teal",
                    "docs": b.get("docs") or [], "tests": int(b.get("tests") or 0),
                    "repo": b.get("repo") or "", "demo": b.get("demo") or "",
                    "preview": b.get("preview") or "assets/previews/baby-tracker.svg",
                    "featured": bool(b.get("featured")), "updatedAt": now(),
                }
                projects.append(proj)
                store["projects"] = projects
                write_store(store)
                return self._json(201, {"project": proj})
            if p == "/api/projects/bulk-delete":
                ids = b.get("ids") or []
                removed = [x for x in projects if x["id"] in ids]
                store["projects"] = [x for x in projects if x["id"] not in ids]
                write_store(store)
                return self._json(200, {"removed": removed})
            if p == "/api/reorder":
                ids = b.get("ids") or []
                by = {x["id"]: x for x in projects}
                ordered = [by[i] for i in ids if i in by]
                ordered += [x for x in projects if x["id"] not in ids]
                store["projects"] = ordered
                write_store(store)
                return self._json(200, {"ok": True})
            if p == "/api/snapshot":
                lst = b.get("projects")
                if not isinstance(lst, list):
                    return self._json(400, {"error": "projects должен быть массивом"})
                store["projects"] = lst
                write_store(store)
                return self._json(200, {"ok": True, "count": len(lst)})
            if p == "/api/upload":
                pid = b.get("id")
                data = b.get("dataUrl") or ""
                m = re.match(r"^data:([^;]+);base64,(.+)$", data, re.S)
                if not m:
                    return self._json(400, {"error": "ожидается dataUrl"})
                mime, raw = m.group(1), m.group(2)
                ext = MIME_EXT.get(mime)
                if not ext:
                    return self._json(400, {"error": "допустимы png/jpg/svg/webp"})
                try:
                    blob = base64.b64decode(raw, validate=True)
                except Exception:
                    return self._json(400, {"error": "битый base64"})
                if len(blob) > 3 * 1024 * 1024:
                    return self._json(400, {"error": "файл больше 3 МБ"})
                target = next((x for x in projects if x["id"] == pid), None)
                if not target:
                    return self._json(404, {"error": "проект не найден"})
                os.makedirs(PREV, exist_ok=True)
                fname = slug(pid) + ext
                with open(os.path.join(PREV, fname), "wb") as f:
                    f.write(blob)
                rel = "assets/previews/" + fname + "?v=" + str(int(datetime.datetime.now().timestamp()))
                target["preview"] = rel
                target["updatedAt"] = now()
                write_store(store)
                return self._json(200, {"preview": rel})
        return self._json(404, {"error": "unknown endpoint"})

    def do_PUT(self):
        p = urlparse(self.path).path
        m = re.match(r"^/api/projects/([^/]+)$", p)
        if not m:
            return self._json(404, {"error": "unknown endpoint"})
        pid = unquote(m.group(1))
        b = self._body()
        with LOCK:
            store = read_store()
            target = next((x for x in store.get("projects", []) if x["id"] == pid), None)
            if not target:
                return self._json(404, {"error": "проект не найден"})
            for k in ("name", "tag", "desc", "stack", "status", "accent", "docs", "tests", "repo", "demo", "featured"):
                if k in b:
                    target[k] = b[k]
            target["updatedAt"] = now()
            write_store(store)
        return self._json(200, {"project": target})

    def do_DELETE(self):
        p = urlparse(self.path).path
        m = re.match(r"^/api/projects/([^/]+)$", p)
        if not m:
            return self._json(404, {"error": "unknown endpoint"})
        pid = unquote(m.group(1))
        with LOCK:
            store = read_store()
            projects = store.get("projects", [])
            removed = next((x for x in projects if x["id"] == pid), None)
            if not removed:
                return self._json(404, {"error": "проект не найден"})
            store["projects"] = [x for x in projects if x["id"] != pid]
            write_store(store)
        return self._json(200, {"removed": removed})


if __name__ == "__main__":
    os.makedirs(PREV, exist_ok=True)
    srv = ThreadingHTTPServer(("127.0.0.1", PORT), Handler)
    print("Витрина:  http://127.0.0.1:%d/" % PORT)
    print("Админка:  http://127.0.0.1:%d/admin" % PORT)
    print("Стоп: Ctrl+C")
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        print("\nОстановлено.")