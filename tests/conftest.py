from pathlib import Path

import pytest

from themes_studio import build as builder


@pytest.fixture
def site(tmp_path, monkeypatch) -> Path:
    monkeypatch.setattr(builder, "OUTPUT", tmp_path / "site")

    return builder.build()
