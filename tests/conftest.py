import pytest

from app import ratelimit


@pytest.fixture(autouse=True)
def fresh_rate_limiter():
    ratelimit.LIMITER.reset()
    yield
    ratelimit.LIMITER.reset()
