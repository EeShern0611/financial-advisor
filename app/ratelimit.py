"""Tiny in-memory sliding-window limiter for the AI endpoints (they cost money per call).
Privacy: keys are only used as dict keys; nothing is logged.
shortcut: per-process memory (not shared between workers). Keyed on request.client.host, which behind a reverse
proxy is the proxy's IP, so set TRUST_PROXY=1 there to key on the first X-Forwarded-For hop instead (only safe when
the proxy sets that header itself). Upgrade to a shared store for several workers."""
import os
import threading
import time
from collections import deque

from fastapi import HTTPException, Request

LIMIT = 20
WINDOW_S = 60.0
SWEEP_AT = 10_000  # purge expired clients once this many are tracked, so memory stays bounded


class SlidingWindow:
    def __init__(self, limit: int = LIMIT, window: float = WINDOW_S, clock=time.monotonic, sweep_at: int = SWEEP_AT):
        self.limit, self.window, self.clock, self.sweep_at = limit, window, clock, sweep_at
        self.hits: dict[str, deque[float]] = {}
        self._lock = threading.Lock()  # the dependency is sync, so FastAPI calls it from several threads

    def allow(self, key: str) -> bool:
        with self._lock:
            now = self.clock()
            if len(self.hits) >= self.sweep_at:
                self.hits = {k: q for k, q in self.hits.items() if q and now - q[-1] < self.window}
            q = self.hits.setdefault(key, deque())
            while q and now - q[0] >= self.window:
                q.popleft()
            if len(q) >= self.limit:
                return False
            q.append(now)
            return True

    def reset(self) -> None:
        with self._lock:
            self.hits.clear()


LIMITER = SlidingWindow()


def client_key(request: Request) -> str:
    host = request.client.host if request.client else "unknown"
    if os.environ.get("TRUST_PROXY") == "1":  # opt-in: only behind a proxy that sets X-Forwarded-For itself
        return request.headers.get("x-forwarded-for", "").split(",")[0].strip()[:45] or host
    return host


def rate_limit(request: Request) -> None:
    """FastAPI dependency: 429 once a client exceeds LIMIT requests per WINDOW_S."""
    if not LIMITER.allow(client_key(request)):
        raise HTTPException(429, "Too many requests", headers={"Retry-After": str(int(WINDOW_S))})
