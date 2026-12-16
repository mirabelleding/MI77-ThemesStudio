import json
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit

import pytest
from themes_studio import build as builder


class PageParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.urls = []
        self.ids = []
        self.data = []
        self.read_data = False

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)

        if tag in {"link", "script", "a"}:
            url = attrs.get("href") or attrs.get("src")

            if url:
                self.urls.append(url)

        if "id" in attrs:
            self.ids.append(attrs["id"])

        if tag == "script" and attrs.get("id") == "studio-data":
            self.read_data = True

    def handle_data(self, data):
        if self.read_data:
            self.data.append(data)

    def handle_endtag(self, tag):
        if tag == "script":
            self.read_data = False


@pytest.fixture
def site(tmp_path, monkeypatch):
    monkeypatch.setattr(builder, "OUTPUT", tmp_path / "site")

    return builder.build()


@pytest.mark.parametrize("route,page,_", builder.PAGES)
def test_pages(site: Path, route: str, page: str, _: str):
    path = site / route / "index.html"
    parser = PageParser()
    parser.feed(path.read_text(encoding="utf-8"))
    data = json.loads("".join(parser.data))

    assert data
    assert len(parser.ids) == len(set(parser.ids))
    assert "studiosButton" in parser.ids
    assert "studioDropdown" in parser.ids

    for url in parser.urls:
        parsed = urlsplit(url)

        if (
            parsed.scheme
            or parsed.netloc
            or not parsed.path
        ):
            continue

        destination = (path.parent / parsed.path).resolve()

        assert destination.is_relative_to(site)
        assert destination.exists(), url

    if page == "editor":
        assert set(data) == {"workbench", "syntax", "fallback"}

    elif page == "terminal":
        assert data["presets"]

    else:
        assert {"dark", "light", "typography"}.issubset(data.keys())


def test_static_stylesheet_preserved(site):
    path = Path("vscode/markdown/mi77.css")

    assert (
        (site / path).read_bytes() == (builder.ROOT / path).read_bytes()
    )
    assert (
        site / "vscode/markdown/preview.png"
    ).is_file()


def test_rebuild(site):
    assert builder.build() == site
    assert (
        site / "vscode/editor/index.html"
    ).is_file()


def test_unowned_output(tmp_path, monkeypatch):
    output = tmp_path / "site"
    output.mkdir()
    (output / "keep.txt").write_text("Keep")

    monkeypatch.setattr(builder, "OUTPUT", output)

    with pytest.raises(ValueError, match="unowned"):
        builder.build()

    assert (output / "keep.txt").read_text() == "Keep"
