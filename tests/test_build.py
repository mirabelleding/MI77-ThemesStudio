import json
from hashlib import sha256
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit

import pytest
from themes_studio import build as builder


class PageParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.urls = []
        self.studio_links = []
        self.in_studio_nav = False
        self.ids = []
        self.copy_targets = []
        self.data = []
        self.read_data = False

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)

        if tag in {"link", "script", "a", "img", "iframe"}:
            url = attrs.get("href") or attrs.get("src")

            if url:
                self.urls.append(url)

        if tag == "button" and "data-copy-command" in attrs:
            self.copy_targets.append(attrs["data-copy-command"])

        if tag == "nav" and attrs.get("id") == "studioNav":
            self.in_studio_nav = True

        if tag == "a" and self.in_studio_nav:
            self.studio_links.append(attrs)

        if "id" in attrs:
            self.ids.append(attrs["id"])

        if tag == "script" and attrs.get("id") == "studio-data":
            self.read_data = True

    def handle_data(self, data):
        if self.read_data:
            self.data.append(data)

    def handle_endtag(self, tag):
        if tag == "nav":
            self.in_studio_nav = False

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
    assert "studioNav" in parser.ids
    assert len(parser.studio_links) == 3
    assert set(parser.copy_targets).issubset(parser.ids)

    destinations = {
        (path.parent / link["href"]).resolve()
        for link in parser.studio_links
    }
    assert destinations == {
        site / "terminal",
        site / "editor/vscode",
        site / "beyond",
    }

    active = [
        (
            path.parent / link["href"]
        ).resolve()
        for link in parser.studio_links
        if link.get("aria-current") == "true"
    ]
    expected = (
        site / {
            "terminal": "terminal",
            "beyond": "beyond",
        }.get(page, "editor/vscode")
    )
    assert active == [expected]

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
        assert "JSON Property Name" in data["fallback"]

    elif page == "terminal":
        assert data["presets"]

    elif page == "markdown":
        assert {"dark", "light", "typography"}.issubset(data)

    elif page == "mermaid":
        assert data["name"]
        assert data["classes"]

        for style in data["classes"].values():
            assert set(style) == {
                "fill", "stroke",
                "text", "strokeWidth",
            }

        source = (
            builder.STUDIO / "previews/diagram.mmd"
        ).read_text(encoding="utf-8")

        for name in data["classes"]:
            assert (
                f":::{name}" in source
                or f"class {name} {name}" in source
            )

        assert "palette" not in parser.ids
        assert "activeTheme" not in parser.ids

    elif page == "beyond":
        assert data["projects"]
        assert len(parser.copy_targets) == len(data["projects"])

        for project in data["projects"]:
            assert project["repository"] in parser.urls
            assert project["package"] in parser.urls
            assert project["preview"] in parser.urls
            assert (
                site / "assets/previews" / project["thumbnail"]
            ).is_file()

    if page in {"markdown", "mermaid"}:
        assert "reset" not in parser.ids


@pytest.mark.parametrize(
    "route", ("editor/markdown", "vscode/markdown"),
)
def test_static_stylesheet_preserved(site, route):
    for name in ("mi77.css", "preview.png"):
        source = builder.ROOT / "vscode/markdown" / name
        destination = site / route / name

        assert destination.read_bytes() == source.read_bytes()


def test_redirects(site):
    assert builder.REDIRECTS[""] == "editor/vscode/"

    for route, target in builder.REDIRECTS.items():
        path = site / route / "index.html"
        page = path.read_text(encoding="utf-8")
        base = "../" * len(Path(route).parts)

        assert f'content="0; url={base}{target}"' in page
        assert f'href="{base}{target}"' in page
        assert (path.parent / base / target / "index.html").is_file()


def test_rebuild(site):
    assert builder.build() == site
    assert (
        site / "editor/vscode/index.html"
    ).is_file()


def test_beyond_preview_assets(site):
    source = builder.STUDIO / "previews/beyond"

    for path in source.iterdir():
        destination = site / "assets/previews" / path.name

        assert destination.read_bytes() == path.read_bytes()


def test_refresh_preview(tmp_path, monkeypatch):
    monkeypatch.setattr(builder, "OUTPUT", tmp_path / "site")

    refreshed = b"updated thumbnail"
    pages = ("cvrender-1.jpg", "cvrender-2.jpg")

    def refresh(directory: Path) -> None:
        for name in pages:
            (directory / name).write_bytes(refreshed)

    monkeypatch.setattr(builder, "refresh_cv_thumbnails", refresh)
    site = builder.build(refresh_previews=True)

    version = sha256(refreshed).hexdigest()[:12]
    page = (site / "beyond/index.html").read_text(encoding="utf-8")

    for name in pages:
        assert (
            site / "assets/previews" / name
        ).read_bytes() == refreshed

        assert f"{name}?v={version}" in page


def test_unowned_output(tmp_path, monkeypatch):
    output = tmp_path / "site"
    output.mkdir()
    (output / "keep.txt").write_text("Keep")

    monkeypatch.setattr(builder, "OUTPUT", output)

    with pytest.raises(ValueError, match="unowned"):
        builder.build()

    assert (output / "keep.txt").read_text() == "Keep"
