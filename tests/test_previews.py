import json
import re
from io import BytesIO
from pathlib import Path
from subprocess import CompletedProcess

import pytest

from themes_studio import beyond, build as builder


@pytest.mark.parametrize(
    "name,required",
    (
        ("terminal", {"presets"}),
        ("vscode", {"workbench", "syntax", "fallback"}),
        ("markdown", {"dark", "light", "typography"}),
        ("mermaid", {"name", "classes"}),
    ),
)
def test_configuration_schema(name: str, required: set[str]):
    source = builder.STUDIO / "themes" / f"{name}.json"
    data = json.loads(source.read_text(encoding="utf-8"))

    assert required <= data.keys()
    assert all(data[key] for key in required)


def test_mermaid_class_coverage():
    data = json.loads(
        (builder.STUDIO / "themes/mermaid.json").read_text(
            encoding="utf-8",
        ),
    )
    source = (
        builder.STUDIO / "previews/diagram.mmd"
    ).read_text(encoding="utf-8")
    inline = set(re.findall(r":::([\w-]+)", source))
    assigned = set(re.findall(
        r"^\s*class\s+\S+\s+([\w-]+)\s*;?\s*$",
        source,
        flags=re.MULTILINE,
    ))

    assert data["classes"].keys() <= inline | assigned

    for style in data["classes"].values():
        assert {
            "fill", "stroke", "text", "strokeWidth",
        } <= style.keys()


def test_cv_preview_generation(tmp_path: Path, monkeypatch):
    pdf = b"sample PDF"
    page_count = 3
    rendered = []

    def download(url, *, timeout):
        assert url == beyond.CV_PDF

        return BytesIO(pdf)

    def run(args, *, input, capture_output, check, timeout):
        assert input == pdf
        assert check and capture_output

        if args[0] == "pdfinfo":
            return CompletedProcess(
                args, 0, stdout=f"Pages: {page_count}\n".encode(),
            )

        assert args[0] == "pdftocairo"
        assert "-svg" in args
        first = int(args[args.index("-f") + 1])
        last = int(args[args.index("-l") + 1])
        assert first == last
        rendered.append(first)
        Path(args[-1]).write_text(
            '<svg xmlns="http://www.w3.org/2000/svg"/>',
            encoding="utf-8",
        )

        return CompletedProcess(args, 0, stdout=b"")

    monkeypatch.setattr(beyond, "urlopen", download)
    monkeypatch.setattr(beyond.subprocess, "run", run)
    beyond.refresh_cv_thumbnails(tmp_path)

    assert rendered == list(range(1, page_count + 1))
    assert {path.name for path in tmp_path.iterdir()} == {
        f"cvrender-{page}.svg"
        for page in range(1, page_count + 1)
    }
