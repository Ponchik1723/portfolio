import os
import time
import uuid

import pytest
import requests

BASE_URL = os.getenv("BASE_URL", "https://jsonplaceholder.typicode.com").rstrip("/")
RESOURCE = os.getenv("RESOURCE_PATH", "/posts")
TIMEOUT = float(os.getenv("TIMEOUT", "10"))
MAX_MS = int(os.getenv("MAX_RESPONSE_MS", "3000"))
PROTECTED = os.getenv("PROTECTED", "0") == "1"
BABY_URL = os.getenv("BABY_URL", "")


class ApiClient:
    def __init__(self, base, token=""):
        self.base = base
        self.s = requests.Session()
        if token:
            self.s.headers["Authorization"] = "Bearer %s" % token

    def request(self, m, p, **kw):
        kw.setdefault("timeout", TIMEOUT)
        t = time.perf_counter()
        r = self.s.request(m, self.base + p, **kw)
        r.elapsed_ms = (time.perf_counter() - t) * 1000
        return r

    def get(self, p, **kw):
        return self.request("GET", p, **kw)

    def post(self, p, **kw):
        return self.request("POST", p, **kw)

    def put(self, p, **kw):
        return self.request("PUT", p, **kw)

    def patch(self, p, **kw):
        return self.request("PATCH", p, **kw)

    def delete(self, p, **kw):
        return self.request("DELETE", p, **kw)


@pytest.fixture(scope="session")
def api():
    return ApiClient(BASE_URL, os.getenv("AUTH_TOKEN", ""))


@pytest.fixture(scope="session")
def anon():
    return ApiClient(BASE_URL, "")


@pytest.fixture(scope="session")
def baby():
    if not BABY_URL:
        pytest.skip("BABY_URL не задан: локальный контур baby-tracker не поднят")
    return ApiClient(BABY_URL.rstrip("/"), os.getenv("BABY_TOKEN", ""))


@pytest.fixture
def new_payload():
    tag = uuid.uuid4().hex[:8]
    return {"title": "auto-%s" % tag, "body": "x", "userId": 1}