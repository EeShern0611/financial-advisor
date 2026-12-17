from fastapi.testclient import TestClient

from app import ratelimit
from app.main import app
from app.ratelimit import SlidingWindow

BODY = {"profile": {}, "lang": "en"}  # invalid on purpose: 422 still counts as a request, 429 beats it


class Clock:
    def __init__(self):
        self.t = 1000.0

    def __call__(self):
        return self.t


def test_window_allows_limit_then_blocks_then_expires():
    clock = Clock()
    w = SlidingWindow(limit=3, window=60, clock=clock)
    assert [w.allow("a") for _ in range(4)] == [True, True, True, False]
    assert w.allow("b")  # other client unaffected
    clock.t += 59.9
    assert not w.allow("a")
    clock.t += 0.2  # first hits are now older than 60 s
    assert w.allow("a")


def test_window_forgets_idle_clients():
    clock = Clock()
    w = SlidingWindow(limit=2, window=60, clock=clock, sweep_at=2)
    w.allow("a")
    w.allow("b")
    clock.t += 61
    w.allow("c")  # two clients tracked -> sweep drops the expired ones
    assert set(w.hits) == {"c"}


def test_explain_21st_request_is_429():
    client = TestClient(app)
    codes = [client.post("/api/explain", json=BODY).status_code for _ in range(21)]
    assert codes[:20] == [422] * 20 and codes[20] == 429
    r = client.post("/api/explain", json=BODY)
    assert r.status_code == 429 and r.json() == {"detail": "Too many requests"}


def test_other_client_ip_not_limited():
    a, b = TestClient(app, client=("10.0.0.1", 1111)), TestClient(app, client=("10.0.0.2", 2222))
    for _ in range(21):
        a.post("/api/explain", json=BODY)
    assert a.post("/api/explain", json=BODY).status_code == 429
    assert b.post("/api/explain", json=BODY).status_code == 422


def test_other_endpoints_unaffected():
    client = TestClient(app)
    for _ in range(25):
        client.post("/api/explain", json=BODY)
    assert client.get("/api/health").status_code == 200
    assert client.get("/api/personas").status_code == 200
    assert client.post("/api/evaluate", json={}).status_code == 422


def test_state_resets_between_tests():
    assert ratelimit.LIMITER.hits == {}
