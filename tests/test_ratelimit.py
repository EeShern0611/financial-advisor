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


def test_allow_is_thread_safe():
    import sys
    import threading

    clock = Clock()  # fixed: nothing expires, so exactly `limit` calls may be admitted
    w = SlidingWindow(limit=20, window=60, clock=clock)
    errors, allowed, start = [], [], threading.Barrier(8)

    def hammer():
        start.wait()
        try:
            allowed.extend(w.allow("same-ip") for _ in range(50))
        except Exception as e:  # noqa: BLE001 - the test is about any exception escaping allow()
            errors.append(e)

    old = sys.getswitchinterval()
    sys.setswitchinterval(1e-6)  # force frequent thread switches inside allow()
    try:
        threads = [threading.Thread(target=hammer) for _ in range(8)]
        [t.start() for t in threads]
        [t.join() for t in threads]
    finally:
        sys.setswitchinterval(old)
    assert errors == []
    assert sum(allowed) == 20 and len(allowed) == 400
    assert w.allow("other-ip")  # other keys unaffected


def test_allow_is_thread_safe_while_entries_expire():
    import sys
    import threading

    class Ticking:  # every read advances time, so popleft/sweep paths run under contention
        def __init__(self):
            self.t, self.lock = 0.0, threading.Lock()

        def __call__(self):
            with self.lock:
                self.t += 0.05
                return self.t

    w = SlidingWindow(limit=5, window=1, clock=Ticking(), sweep_at=3)
    errors, start = [], threading.Barrier(8)

    def hammer(i):
        start.wait()
        try:
            for n in range(120):
                w.allow(f"k{(i + n) % 6}")
        except Exception as e:  # noqa: BLE001
            errors.append(e)

    old = sys.getswitchinterval()
    sys.setswitchinterval(1e-6)
    try:
        threads = [threading.Thread(target=hammer, args=(i,)) for i in range(8)]
        [t.start() for t in threads]
        [t.join() for t in threads]
    finally:
        sys.setswitchinterval(old)
    assert errors == []


# ---- I6: TRUST_PROXY opt-in, Retry-After ---------------------------------------------------------------------
import pytest  # noqa: E402


def hit(client, n, **headers):
    return [client.post("/api/explain", json=BODY, headers=headers).status_code for _ in range(n)]


def test_429_carries_retry_after():
    client = TestClient(app)
    hit(client, 20)
    r = client.post("/api/explain", json=BODY)
    assert r.status_code == 429 and r.headers["retry-after"] == "60"


def test_x_forwarded_for_ignored_by_default():
    client = TestClient(app)
    assert hit(client, 20, **{"X-Forwarded-For": "1.1.1.1"}) == [422] * 20
    assert hit(client, 1, **{"X-Forwarded-For": "2.2.2.2"}) == [429]  # still one budget: header not trusted


def test_trust_proxy_keys_on_first_forwarded_hop(monkeypatch):
    monkeypatch.setenv("TRUST_PROXY", "1")
    client = TestClient(app)
    assert hit(client, 20, **{"X-Forwarded-For": " 1.1.1.1 , 10.0.0.9"}) == [422] * 20
    assert hit(client, 1, **{"X-Forwarded-For": "1.1.1.1, 10.9.9.9"}) == [429]  # same first hop
    assert hit(client, 1, **{"X-Forwarded-For": "2.2.2.2"}) == [422]  # another user behind the proxy


@pytest.mark.parametrize("header", ["", "   ", ","])
def test_trust_proxy_falls_back_to_client_host_when_header_blank(monkeypatch, header):
    monkeypatch.setenv("TRUST_PROXY", "1")
    client = TestClient(app)
    hit(client, 20, **({"X-Forwarded-For": header} if header else {}))
    assert hit(client, 1) == [429]  # keyed on the socket address, same as no header at all


def test_trust_proxy_key_is_capped_at_45_chars(monkeypatch):
    monkeypatch.setenv("TRUST_PROXY", "1")
    monkeypatch.setattr(ratelimit.LIMITER, "limit", 1)
    client = TestClient(app)
    hit(client, 1, **{"X-Forwarded-For": "a" * 100})
    assert list(ratelimit.LIMITER.hits) == ["a" * 45]


def test_trust_proxy_off_unless_exactly_one(monkeypatch):
    monkeypatch.setenv("TRUST_PROXY", "0")
    client = TestClient(app)
    hit(client, 20, **{"X-Forwarded-For": "1.1.1.1"})
    assert hit(client, 1, **{"X-Forwarded-For": "2.2.2.2"}) == [429]
