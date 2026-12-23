import pytest

pytestmark = pytest.mark.contract


def test_list_shape(api):
    body = api.get("/posts").json()
    assert isinstance(body, list) or "items" in body


def test_pagination_does_not_break(api):
    assert api.get("/posts", params={"_page": 1, "_limit": 5}).status_code == 200


def test_error_body_is_structured(api):
    r = api.get("/posts/999999999")
    if r.status_code == 404:
        assert r.headers.get("Content-Type", "").startswith("application/json") or r.text in ("", "{}")