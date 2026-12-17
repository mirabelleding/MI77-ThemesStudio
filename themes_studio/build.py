import json
import os
import shutil
import tempfile
from hashlib import sha256
from pathlib import Path

from jinja2 import Environment, FileSystemLoader, StrictUndefined

from themes_studio.preview import editor_sample, markdown_sample

ROOT = Path(__file__).resolve().parents[1]
STUDIO = ROOT / "themes_studio"
OUTPUT = ROOT / "build" / "website"
MARKER = ".themes-studio"
PAGES = (
    ("terminal/", "terminal", "terminal.html.j2"),
    ("vscode/", "editor", "vscode.html.j2"),
    ("vscode/editor/", "editor", "vscode.html.j2"),
    ("vscode/markdown/", "markdown", "markdown.html.j2"),
    ("vscode/mermaid/", "mermaid", "mermaid.html.j2"),
)


def build() -> Path:
    env = Environment(
        loader=FileSystemLoader(STUDIO / "templates"),
        autoescape=True,
        undefined=StrictUndefined,
        keep_trailing_newline=True,
    )
    themes = {
        name: json.loads(
            (STUDIO / "themes" / f"{name}.json")
            .read_text(encoding="utf-8")
        )
        for name in ("terminal", "vscode", "markdown", "mermaid")
    }
    editor_lines = editor_sample(
        STUDIO / "previews/main.py"
    )
    markdown_html = markdown_sample(
        STUDIO / "previews/document.md"
    )
    mermaid_source = (
        STUDIO / "previews/diagram.mmd"
    ).read_text(encoding="utf-8")
    stylesheet = (
        ROOT / "vscode" / "markdown" / "mi77.css"
    ).read_text(encoding="utf-8")

    versions = {
        path.name: sha256(path.read_bytes()).hexdigest()[:12]
        for directory in ("styles", "scripts")
        for path in (STUDIO / directory).iterdir()
        if path.is_file()
    }

    if OUTPUT.exists() and (
        not OUTPUT.is_dir()
        or (
            any(OUTPUT.iterdir())
            and not (OUTPUT / MARKER).is_file()
        )
    ):
        raise ValueError(f"Refusing to replace unowned output: {OUTPUT}")

    OUTPUT.parent.mkdir(parents=True, exist_ok=True)

    with tempfile.TemporaryDirectory(dir=OUTPUT.parent) as temporary:
        staging = Path(temporary) / "website"
        staging.mkdir()
        shutil.copytree(
            STUDIO / "styles",
            staging / "assets/css",
        )
        shutil.copytree(
            STUDIO / "scripts",
            staging / "assets/js",
        )
        shutil.copytree(
            ROOT / "vscode/markdown",
            staging / "vscode/markdown",
            ignore=shutil.ignore_patterns("index.html", "__pycache__"),
        )

        for route, page, template in PAGES:
            destination = staging / route / "index.html"
            destination.parent.mkdir(parents=True, exist_ok=True)
            base = "../" * len(Path(route).parts)
            name = "vscode" if page == "editor" else page

            html = env.get_template(template).render(
                base=base,
                page=page,
                route=route,
                data=themes[name],
                stylesheet=stylesheet,
                versions=versions,
                editor_lines=editor_lines,
                markdown_html=markdown_html,
                mermaid_source=mermaid_source,
                canonical=(
                    "vscode/editor/"
                    if page == "editor" else route
                ),
            )
            destination.write_text(html, encoding="utf-8")

        (staging / "index.html").write_text(
            env.get_template("index.html.j2").render(),
            encoding="utf-8",
        )
        (staging / ".nojekyll").touch()
        (staging / MARKER).touch()
        backup = Path(temporary) / "previous"

        if OUTPUT.exists():
            os.replace(OUTPUT, backup)

        try:
            os.replace(staging, OUTPUT)

        except OSError:
            if backup.exists():
                os.replace(backup, OUTPUT)

            raise

    return OUTPUT


if __name__ == "__main__":
    print(f"Built {build()}")
