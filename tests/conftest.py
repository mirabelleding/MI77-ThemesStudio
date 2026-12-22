from pathlib import Path

import pytest

from themes_studio import build as builder


@pytest.fixture
def cv_pages() -> dict[str, bytes]:
    return {
        f"cvrender-{page}.svg": (
            '<svg xmlns="http://www.w3.org/2000/svg">'
            f"<title>Page {page}</title></svg>"
        ).encode()
        for page in range(1, 13)
    }


@pytest.fixture
def site(tmp_path, monkeypatch, cv_pages) -> Path:
    def refresh(directory: Path) -> None:
        for name in reversed(cv_pages):
            (directory / name).write_bytes(cv_pages[name])

    monkeypatch.setattr(builder, "OUTPUT", tmp_path / "site")
    monkeypatch.setattr(builder, "refresh_cv_thumbnails", refresh)

    return builder.build()
