import os

import pytest

from app.retrieval import SourceChunk, search_sources

DOC = "---\nurl: {url}\ntitle: {title}\nas_of: 2026-12-17\n---\n{body}\n"


def make_dir(tmp_path, files):
    for name, (url, title, body) in files.items():
        (tmp_path / name).write_text(DOC.format(url=url, title=title, body=body), encoding="utf-8")
    return tmp_path


def test_emergency_fund_returns_cited_chunk():
    res = search_sources("emergency fund months")
    assert res and all(isinstance(c, SourceChunk) for c in res)
    assert res[0].url.startswith("http") and res[0].title and res[0].as_of
    assert "emergency" in res[0].text.lower()


def test_nonsense_returns_empty():
    assert search_sources("xqzvbn plorf wibble") == []


def test_only_stop_words_returns_empty():
    assert search_sources("the of and to a") == []


def test_k_respected_and_best_first(tmp_path):
    d = make_dir(tmp_path, {
        "a.md": ("http://a", "A", "cats cats cats\n\ncats dogs\n\ncats and a lot of other filler words here\n\nbirds"),
    })
    assert len(search_sources("cats", k=2, sources_dir=d)) == 2
    assert len(search_sources("cats", k=1, sources_dir=d)) == 1
    assert len(search_sources("cats", k=10, sources_dir=d)) == 3  # only 3 chunks match
    assert search_sources("cats", k=1, sources_dir=d)[0].text == "cats cats cats"


def test_missing_url_raises(tmp_path):
    (tmp_path / "bad.md").write_text("---\ntitle: T\nas_of: 2026-12-17\n---\nbody text\n", encoding="utf-8")
    with pytest.raises(ValueError):
        search_sources("body", sources_dir=tmp_path)


def test_default_dir_independent_of_cwd(tmp_path):
    old = os.getcwd()
    os.chdir(tmp_path)
    try:
        assert search_sources("emergency fund months")
    finally:
        os.chdir(old)
