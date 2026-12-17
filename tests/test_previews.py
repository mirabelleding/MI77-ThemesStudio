
import json
import re

from themes_studio import build as builder

PREVIEWS = builder.STUDIO / "previews"


def test_preview_navigation(tmp_path, monkeypatch):
    monkeypatch.setattr(builder, "OUTPUT", tmp_path / "site")
    site = builder.build()

    for route in ("vscode", "vscode/editor", "vscode/markdown"):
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
        name = (
            "markdown-sample" if route.endswith("markdown")
            else "editor-sample"
        )
        data = re.search(
            rf'<script id="{name}" type="application/json">(.*?)</script>',
            page, re.S,
        )
        assert data is not None
        assert json.loads(data[1])
