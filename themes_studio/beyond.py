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
        "pdf_url": CV_PDF,
    },
)
