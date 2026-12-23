import re

import pytest

pytestmark = pytest.mark.integrity


def test_posts_reference_users(api):
    users = api.get("/users").json()
    posts = api.get("/posts").json()
    ids = {u["id"] for u in users}
    assert all(p["userId"] in ids for p in posts)


def test_comments_reference_posts(api):
    posts = api.get("/posts").json()
    comments = api.get("/comments").json()
    ids = {p["id"] for p in posts}
    assert all(c["postId"] in ids for c in comments)


def test_filter_consistent(api):
    posts = api.get("/posts", params={"userId": 1}).json()
    assert posts and all(p["userId"] == 1 for p in posts)


def test_ids_unique_emails_valid(api):
    users = api.get("/users").json()
    ids = [u["id"] for u in users]
    assert len(ids) == len(set(ids))
    pat = re.compile(r"^[^@\s]+@[^@\s]+\.[A-Za-z]{2,}$")
    assert all(pat.match(u["email"]) for u in users)