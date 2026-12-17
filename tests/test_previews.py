
import json
import re

from themes_studio import build as builder

PREVIEWS = builder.STUDIO / "previews"


def test_preview_navigation(tmp_path, monkeypatch):
    monkeypatch.setattr(builder, "OUTPUT", tmp_path / "site")
    site = builder.build()

    for route, name, target in (
        ("vscode", "editor-sample", "editor"),
        ("vscode/editor", "editor-sample", "editor"),
        ("vscode/markdown", "markdown-sample", "markdown"),
        ("vscode/mermaid", "mermaid-sample", "mermaid"),
    ):
        page = (
            site / route / "index.html"
        ).read_text(encoding="utf-8")

        assert page.count('class="studio-tabs"') == 1
        assert re.search(
            (
                r'class="panel-heading preview-heading">\s*'
                r'<h2>[^<]+</h2>\s*'
                r'<nav class="studio-tabs"'
            ),
            page,
        )
        navigation = re.search(
            r'<nav class="studio-tabs"[^>]*>(.*?)</nav>',
            page, re.S,
        )
        assert navigation is not None
        links = re.findall(r'href="([^"]+)"', navigation[1])
        assert len(links) == 3
        assert re.search(
            rf'vscode/{target}/" aria-current="page"',
            navigation[1],
        )
        data = re.search(
            rf'<script id="{name}" type="application/json">(.*?)</script>',
            page, re.S,
        )
        assert data is not None
        assert json.loads(data[1])
