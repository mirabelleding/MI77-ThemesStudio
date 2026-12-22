import shutil
import subprocess
from pathlib import Path
from urllib.request import urlopen

CV_PDF = (
    "https://raw.githubusercontent.com/mirabelleding/CVRender/"
    "main/examples/previews/custom.pdf"
)
PROJECTS = (
    {
        "id": "websitize",
        "name": "Websitize",
        "description": (
            "Transform Markdown documents into static websites "
            "with configurable navigation, document organization "
            "and visual themes. Generate documentation sites from "
            "a declarative configuration."
        ),
        "command": "pip install websitize",
        "repository": "https://github.com/mirabelleding/Websitize",
        "package": "https://pypi.org/project/websitize/",
        "preview": "https://mirabelleding.github.io/Websitize/",
        "preview_label": "Open website",
        "thumbnail": "websitize.png",   # fall back
    },
    {
        "id": "cvrender",
        "name": "CVRender",
        "description": (
            "Generate professional CVs from structured YAML, "
            "with configurable typography, document layouts "
            "and PDF rendering. Separate content from presentation."
        ),
        "command": "pip install cvrender",
        "repository": "https://github.com/mirabelleding/CVRender",
        "package": "https://pypi.org/project/cvrender/",
        "preview": (
            "https://github.com/mirabelleding/CVRender/blob/"
            "main/examples/previews/custom.pdf"
        ),
        "preview_label": "Open PDF",
    },
)


def refresh_cv_thumbnails(directory: Path) -> None:
    with urlopen(CV_PDF, timeout=30) as response:
        pdf = response.read()

    info = subprocess.run(
        ["pdfinfo", "-"],
        input=pdf,
        capture_output=True,
        check=True,
        timeout=30,
    ).stdout.decode()

    page_count = next(
        int(line.split(":", 1)[1])
        for line in info.splitlines()
        if line.startswith("Pages:")
    )

    for page in range(1, page_count + 1):
        subprocess.run(
            [
                "pdftocairo",
                "-svg",
                "-f", str(page),
                "-l", str(page),
                "-",
                str(directory / f"cvrender-{page}.svg"),
            ],
            input=pdf,
            capture_output=True,
            check=True,
            timeout=30,
        )
