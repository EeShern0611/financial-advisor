"""Cited source retrieval: BM25-style keyword search over paragraph chunks of sources/*.md."""
import math
import re
from collections import Counter
from functools import lru_cache
from pathlib import Path

from pydantic import BaseModel

DEFAULT_SOURCES_DIR = Path(__file__).resolve().parent.parent / "sources"
STOP_WORDS = frozenset("a an and are as at be by for from in is it of on or that the to was with".split())
K1, B = 1.5, 0.75


class SourceChunk(BaseModel):
    text: str
    url: str
    title: str
    as_of: str


def _tokens(text: str) -> list[str]:
    return [t for t in re.findall(r"[a-z0-9]+", text.lower()) if t not in STOP_WORDS]


def _parse(path: Path) -> list[SourceChunk]:
    head, sep, body = path.read_text(encoding="utf-8").removeprefix("---").partition("\n---")
    if not sep:
        raise ValueError(f"{path.name}: missing front matter")
    meta = dict(line.split(":", 1) for line in head.splitlines() if ":" in line)
    meta = {k.strip(): v.strip() for k, v in meta.items()}
    if not meta.get("url"):
        raise ValueError(f"{path.name}: front matter has no url")
    # a chunk is a blank-line-separated paragraph, or a single bullet
    parts = re.split(r"\n\s*\n|\n(?=- )", body)
    return [
        SourceChunk(text=p.strip(), url=meta["url"], title=meta.get("title", ""), as_of=meta.get("as_of", ""))
        for p in parts
        if p.strip()
    ]


@lru_cache(maxsize=None)
def _load(sources_dir: Path) -> list[tuple[SourceChunk, Counter]]:
    chunks = [c for f in sorted(sources_dir.glob("*.md")) for c in _parse(f)]
    return [(c, Counter(_tokens(c.text))) for c in chunks]


def search_sources(query: str, k: int = 3, sources_dir: Path | str | None = None) -> list[SourceChunk]:
    docs = _load(Path(sources_dir) if sources_dir else DEFAULT_SOURCES_DIR)
    terms = set(_tokens(query))
    if not docs or not terms:
        return []
    n = len(docs)
    avg_len = sum(sum(tf.values()) for _, tf in docs) / n or 1
    scored = []
    for chunk, tf in docs:
        length = sum(tf.values())
        score = 0.0
        for t in terms:
            if tf[t]:
                df = sum(1 for _, other in docs if other[t])
                idf = math.log(1 + (n - df + 0.5) / (df + 0.5))
                score += idf * tf[t] * (K1 + 1) / (tf[t] + K1 * (1 - B + B * length / avg_len))
        if score > 0:
            scored.append((score, chunk))
    scored.sort(key=lambda s: -s[0])  # stable: ties keep file order
    return [c for _, c in scored[:k]]
