import copy

import pytest
from pydantic import ValidationError

from app.actions import rank_actions
from app.models import Profile
from app.rules import load_rules
from tests.test_scoring import PERSONAS

BASE = PERSONAS[0]["profile"]


def with_(**edits):
    d = copy.deepcopy(BASE)
    for path, v in edits.items():
        *parents, last = path.split("__")
        node = d
        for k in parents:
            node = node[k]
        node[last] = v
    return d


@pytest.mark.parametrize("edits", [
    {"about__city": "x" * 101},
    {"tax_epf__reliefs_claimed": ["r"] * 21},
    {"tax_epf__reliefs_claimed": ["x" * 101]},
    {"goals": ["g"] * 21},
    {"goals": ["x" * 101]},
    {"debts": [BASE["debts"][0]] * 21},
])
def test_length_limits_reject(edits):
    with pytest.raises(ValidationError):
        Profile.model_validate(with_(**edits))


def test_length_limits_accept_boundary():
    Profile.model_validate(with_(about__city="x" * 100, goals=["x" * 100] * 20, tax_epf__reliefs_claimed=["r"] * 20))


def test_rank_actions_skips_candidates_that_fail_validation():
    # side_monthly at the cap: boost_income would exceed it and must be skipped, not raise
    p = Profile.model_validate(with_(income__side_monthly=10_000_000))
    codes = [a.code for a in rank_actions(p, load_rules())]
    assert "boost_income" not in codes


@pytest.mark.parametrize("key,limit", [("about__months_since_graduation", 600), ("about__dependants", 20)])
def test_about_upper_bounds(key, limit):
    Profile.model_validate(with_(**{key: limit}))
    with pytest.raises(ValidationError):
        Profile.model_validate(with_(**{key: limit + 1}))
