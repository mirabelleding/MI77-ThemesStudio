import json
import re

import pytest

from themes_studio import build as builder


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
