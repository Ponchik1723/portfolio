import os

import pytest

pytestmark = pytest.mark.negative


def test_double_delete_safe(api):
    api.delete("/posts/1")
    assert api.delete("/posts/1").status_code < 500


def test_unknown_id_not_5xx(api):
    assert api.get("/posts/999999999").status_code in (404, 400)


def test_unsupported_method_safe(api):
    assert api.put("/posts", json={}).status_code in (404, 405, 501, 200)


@pytest.mark.skipif(os.getenv("PROTECTED", "0") != "1", reason="цель без авторизации: негатив auth пропускается")
def test_anon_cannot_read_protected(anon):
    assert anon.get("/posts").status_code in (401, 403)


@pytest.mark.skipif(os.getenv("PROTECTED", "0") != "1", reason="цель без авторизации: негатив auth пропускается")
def test_invalid_token_rejected(anon):
    r = anon.get("/posts", headers={"Authorization": "Bearer invalid-token-123"})
    assert r.status_code in (401, 403)