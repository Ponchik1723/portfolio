"""Трассируемые автотесты F1-F11 против локального baby-tracker (BABY_URL)."""
import pytest


@pytest.mark.req("F1")
def test_sleep_create(baby):
    r = baby.post("/sleep", json={"start": "22:10", "end": "06:40", "day": "2026-11-20"})
    assert r.status_code == 201
    assert r.json()["id"]


@pytest.mark.req("F2")
def test_sleep_update(baby):
    rid = baby.post("/sleep", json={"start": "22:10", "end": "06:40", "day": "2026-11-20"}).json()["id"]
    r = baby.patch("/sleep/%s" % rid, json={"end": "07:10"})
    assert r.status_code == 200


@pytest.mark.req("F3")
def test_sleep_delete(baby):
    rid = baby.post("/sleep", json={"start": "22:10", "end": "06:40", "day": "2026-11-20"}).json()["id"]
    assert baby.delete("/sleep/%s" % rid).status_code == 204
    assert baby.get("/sleep/%s" % rid).status_code == 404


@pytest.mark.req("F4")
def test_day_list(baby):
    rows = baby.get("/sleep", params={"day": "2026-11-20"}).json()
    assert all(r["day"] == "2026-11-20" for r in rows)


@pytest.mark.req("F5")
def test_week_stats(baby):
    s = baby.get("/stats/week").json()
    assert abs(s["total"] - sum(s["days"])) < 1


@pytest.mark.req("F6")
def test_csv_export(baby):
    r = baby.get("/export.csv", params={"from": "2026-11-01"})
    assert r.headers["Content-Type"].startswith("text/csv")


@pytest.mark.req("F8")
def test_type_filter(baby):
    rows = baby.get("/entries", params={"type": "feed"}).json()
    assert rows and all(r["type"] == "feed" for r in rows)


@pytest.mark.req("F9")
def test_invalid_interval(baby):
    r = baby.post("/sleep", json={"start": "08:00", "end": "06:00", "day": "2026-11-20"})
    assert r.status_code == 422


@pytest.mark.req("F10")
def test_backup_restore(baby):
    baby.post("/admin/backup")
    assert baby.post("/admin/restore").status_code == 200


@pytest.mark.req("F11")
def test_theme_persist(baby):
    baby.post("/prefs", json={"theme": "dark"})
    assert baby.get("/prefs").json()["theme"] == "dark"