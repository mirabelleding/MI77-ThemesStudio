import json
import os
import shutil
import tempfile
from hashlib import sha256
from pathlib import Path

from jinja2 import Environment, FileSystemLoader, StrictUndefined

from themes_studio.beyond import PROJECTS, refresh_cv_thumbnails
from themes_studio.preview import editor_sample, markdown_sample

ROOT = Path(__file__).resolve().parents[1]
STUDIO = ROOT / "themes_studio"
OUTPUT = ROOT / "build" / "website"
MARKER = ".themes-studio"
PAGES = (
    ("terminal/", "terminal", "terminal.html.j2"),
    ("editor/vscode/", "editor", "vscode.html.j2"),
    ("editor/markdown/", "markdown", "markdown.html.j2"),
    ("editor/mermaid/", "mermaid", "mermaid.html.j2"),
    ("beyond/", "beyond", "beyond.html.j2"),
)
REDIRECTS = {
    "": "editor/vscode/",
    "editor/": "editor/vscode/",
    "vscode/": "editor/vscode/",
    "vscode/editor/": "editor/vscode/",
    "vscode/markdown/": "editor/markdown/",
    "vscode/mermaid/": "editor/mermaid/",
}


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
        thumbnails = staging / "assets/previews"
        shutil.copytree(STUDIO / "previews/beyond", thumbnails)

        refresh_cv_thumbnails(thumbnails)

        cv_pages = [
            path.name
            for path in sorted(
                thumbnails.glob("cvrender-*.svg"),
                key=lambda path: int(path.stem.rsplit("-", 1)[-1]),
            )
        ]

        if not cv_pages:
            raise RuntimeError("No CVRender preview pages generated.")

        versions.update({
            path.name: sha256(path.read_bytes()).hexdigest()[:12]
            for path in thumbnails.iterdir()
            if path.is_file()
        })

        for route in ("editor/markdown", "vscode/markdown"):
            shutil.copytree(
                ROOT / "vscode/markdown",
                staging / route,
                ignore=shutil.ignore_patterns(
                    "index.html", "__pycache__",
                ),
            )

        for route, page, template in PAGES:
            destination = staging / route / "index.html"
            destination.parent.mkdir(parents=True, exist_ok=True)
            base = "../" * len(Path(route).parts)
            name = "vscode" if page == "editor" else page
            data = (
                {"projects": PROJECTS} if page == "beyond"
                else themes[name]
            )

            html = env.get_template(template).render(
                base=base,
                page=page,
                route=route,
                data=data,
                cv_pages=cv_pages,
                stylesheet=stylesheet,
                versions=versions,
                editor_lines=editor_lines,
                markdown_html=markdown_html,
                mermaid_source=mermaid_source,
                canonical=route,
            )
            destination.write_text(html, encoding="utf-8")

        for route, target in REDIRECTS.items():
            destination = staging / route / "index.html"
            destination.parent.mkdir(parents=True, exist_ok=True)
            base = "../" * len(Path(route).parts)
            html = env.get_template("index.html.j2").render(
                target=base + target,
            )
            destination.write_text(html, encoding="utf-8")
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