import json
from hashlib import sha256
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import parse_qs, unquote, urlsplit

import pytest
from themes_studio import build as builder


class PageParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.urls = []
        self.ids = []
        self.copy_targets = []
        self.navigation = []
        self.scripts = {}
        self.links = None
        self.script_id = None

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)

        if tag in {"link", "script", "a", "img", "iframe"}:
            url = attrs.get("href") or attrs.get("src")

            if url:
                self.urls.append(url)

        if "id" in attrs:
            self.ids.append(attrs["id"])

        if "data-copy-command" in attrs:
            self.copy_targets.append(attrs["data-copy-command"])

        if tag == "nav":
            self.links = []
            self.navigation.append((attrs, self.links))

        if tag == "a" and self.links is not None:
            self.links.append(attrs)

        if (
            tag == "script"
            and attrs.get("type") == "application/json"
        ):
            self.script_id = attrs["id"]
            self.scripts[self.script_id] = []

    def handle_data(self, data):
        if self.script_id is not None:
            self.scripts[self.script_id].append(data)

    def handle_endtag(self, tag):
        if tag == "nav":
            self.links = None

        if tag == "script":
            self.script_id = None


def parse_page(path: Path) -> PageParser:
    parser = PageParser()
    parser.feed(path.read_text(encoding="utf-8"))
    parser.close()

    return parser


def verify_navigation(
    path: Path,
    links: list[dict],
    expected: set[Path],
    active: Path,
) -> None:
    destinations = [
        (path.parent / link["href"]).resolve()
        for link in links
    ]
    assert len(destinations) == len(set(destinations))
    assert set(destinations) == expected
    assert [
        destination
        for link, destination in zip(links, destinations)
        if link.get("aria-current") in {"true", "page"}
    ] == [active]


@pytest.mark.parametrize("route,page,_", builder.PAGES)
def test_pages(site: Path, route: str, page: str, _: str):
    path = site / route / "index.html"
    parser = parse_page(path)
    data = {
        name: json.loads("".join(content))
        for name, content in parser.scripts.items()
    }

    assert len(parser.ids) == len(set(parser.ids))
    assert set(parser.copy_targets) <= set(parser.ids)
    assert all(data.values())

    if page == "beyond":
        assert data["studio-data"] == {
            "projects": list(builder.PROJECTS),
        }

        for project in builder.PROJECTS:
            assert {
                project["repository"],
                project["package"],
                project["preview"],
            } <= set(parser.urls)

            if thumbnail := project.get("thumbnail"):
                assert any(
                    Path(urlsplit(url).path).name == thumbnail
                    for url in parser.urls
                )

        assert len(parser.copy_targets) == len(builder.PROJECTS)

    else:
        name = "vscode" if page == "editor" else page
        source = builder.STUDIO / "themes" / f"{name}.json"

        assert data["studio-data"] == json.loads(
            source.read_text(encoding="utf-8"),
        )

    for url in parser.urls:
        parsed = urlsplit(url)

        if parsed.scheme or parsed.netloc or not parsed.path:
            continue

        destination = (
            path.parent / unquote(parsed.path)
        ).resolve()

        assert destination.is_relative_to(site), url
        assert destination.exists(), url

        if destination.is_dir():
            assert (destination / "index.html").is_file(), url

        if destination.is_relative_to(site / "assets"):
            version = sha256(
                destination.read_bytes(),
            ).hexdigest()[:12]
            assert parse_qs(parsed.query).get("v") == [version], url


@pytest.mark.parametrize("route,page,_", builder.PAGES)
def test_navigation(
    site: Path,
    route: str,
    page: str,
    _: str
):
    path = site / route / "index.html"
    parser = parse_page(path)
    studios = {
        Path(registered).parts[0] + "/"
        for registered, _, _ in builder.PAGES
    }
    destinations = {
        studio: site / builder.REDIRECTS.get(studio, studio)
        for studio in studios
    }
    studio = Path(route).parts[0] + "/"
    primary = [
        links
        for attrs, links in parser.navigation
        if attrs.get("id") == "studioNav"
    ]

    assert len(primary) == 1
    verify_navigation(
        path,
        primary[0],
        set(destinations.values()),
        destinations[studio],
    )

    members = {
        site / registered
        for registered, _, _ in builder.PAGES
        if registered.startswith(studio)
    }
    tabs = [
        links
        for attrs, links in parser.navigation
        if "studio-tabs" in attrs.get("class", "").split()
    ]

    if len(members) > 1:
        assert len(tabs) == 1
        verify_navigation(path, tabs[0], members, site / route)
        assert f"{page}-sample" in parser.scripts


@pytest.mark.parametrize(
    "route", ("editor/markdown", "vscode/markdown"),
)
def test_stylesheet_assets(site: Path, route: str):
    source = builder.ROOT / "vscode/markdown"

    for path in source.rglob("*"):
        relative = path.relative_to(source)

        if (
            not path.is_file()
            or path.name == "index.html"
            or "__pycache__" in relative.parts
        ):
            continue

        destination = site / route / relative
        assert destination.read_bytes() == path.read_bytes()


def test_redirects(site: Path):
    assert builder.REDIRECTS[""] == "editor/vscode/"

    for route, target in builder.REDIRECTS.items():
        path = site / route / "index.html"
        page = path.read_text(encoding="utf-8")
        base = "../" * len(Path(route).parts)

        assert f'content="0; url={base}{target}"' in page
        assert f'href="{base}{target}"' in page
        assert (path.parent / base / target / "index.html").is_file()


def test_beyond_previews(site: Path, cv_pages):
    source = builder.STUDIO / "previews/beyond"
    previews = site / "assets/previews"

    for path in source.iterdir():
        if path.is_file():
            assert (
                previews / path.name
            ).read_bytes() == path.read_bytes()

    for name, content in cv_pages.items():
        assert (previews / name).read_bytes() == content

    parser = parse_page(site / "beyond/index.html")
    rendered = [
        Path(urlsplit(url).path).name
        for url in parser.urls
        if Path(urlsplit(url).path).name in cv_pages
    ]
    assert rendered == list(cv_pages)


def snapshot(directory: Path) -> dict[Path, bytes]:
    return {
        path.relative_to(directory): path.read_bytes()
        for path in directory.rglob("*")
        if path.is_file()
    }


def test_rebuild(site: Path):
    before = snapshot(site)
    (site / "obsolete.txt").touch()

    assert builder.build() == site
    assert snapshot(site) == before


def test_failed_preview_preserves_output(site: Path, monkeypatch):
    before = snapshot(site)
    monkeypatch.setattr(
        builder, "refresh_cv_thumbnails", lambda directory: None,
    )

    with pytest.raises(RuntimeError, match="No CVRender preview"):
        builder.build()

    assert snapshot(site) == before


def test_unowned_output(tmp_path, monkeypatch):
    output = tmp_path / "site"
    output.mkdir()
    (output / "keep.txt").write_text("Keep", encoding="utf-8")
    before = snapshot(output)
    monkeypatch.setattr(builder, "OUTPUT", output)
    monkeypatch.setattr(
        builder, "refresh_cv_thumbnails",
        lambda directory: pytest.fail("Generated unowned output"),
    )

    with pytest.raises(ValueError, match="unowned"):
        builder.build()

    assert snapshot(output) == before
