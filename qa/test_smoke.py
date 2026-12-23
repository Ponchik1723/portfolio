import pytest

pytestmark = pytest.mark.smoke


@pytest.mark.parametrize("path", ["/", "/posts", "/users"])
def test_responds(api, path):
    assert api.get(path).status_code < 500


def test_unknown_404(api):
    assert api.get("/definitely-not-existing-42").status_code in (400, 404, 405)


def test_time_budget(api):
    assert api.get("/posts").elapsed_ms < 3000


def test_json_content_type(api):
    r = api.get("/posts")
    assert "application/json" in r.headers.get("Content-Type", "")