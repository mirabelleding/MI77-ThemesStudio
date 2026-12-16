import html
import io
import keyword
import re
import tokenize
from pathlib import Path

import mistune
from pygments import lex
from pygments.lexers import PythonLexer
from pygments.token import Token

from themes_studio.semantic import semantic_roles


def editor_sample(path: Path) -> list[str]:
    source = path.read_text(encoding="utf-8").rstrip("\n")
    lines = source.split("\n")
    roles = semantic_roles(source, path)
    pieces = [[] for _ in lines]

    tokens = tokenize.generate_tokens(
        io.StringIO(source).readline
    )

    for token in tokens:
        kind, text, start, end, line = token
        role = None

        if kind == tokenize.NAME:
            if keyword.iskeyword(text):
                role = "keyword"

            else:
                role = roles.get(start)

        elif kind == tokenize.STRING:
            role = "string"

        elif kind == tokenize.NUMBER:
            role = "number"

        elif kind == tokenize.COMMENT:
            role = "comment"

        elif kind == tokenize.OP:
            role = (
                "decoratorAt"
                if text == "@" and line.lstrip().startswith("@")
                else "operator"
            )

        if role is None:
            continue

        for row in range(start[0], end[0] + 1):
            left = start[1] if row == start[0] else 0
            right = (
                end[1] if row == end[0]
                else len(lines[row - 1])
            )
            pieces[row - 1].append(
                (left, right, role)
            )

    rendered = []

    for line, spans in zip(lines, pieces):
        parts = []
        cursor = 0

        for left, right, role in spans:
            parts.append(html.escape(line[cursor:left]))
            text = html.escape(line[left:right])
            token = html.escape(role, quote=True)

            parts.append(f'<span data-token="{token}">{text}</span>')
            cursor = right

        parts.append(html.escape(line[cursor:]))
        rendered.append("".join(parts))

    return rendered


HIGHLIGHT_CLASSES = (
    (Token.Comment, "hljs-comment"),
    (Token.Keyword, "hljs-keyword"),
    (Token.Literal.String, "hljs-string"),
    (Token.Literal.Number, "hljs-number"),
    (Token.Name.Class, "hljs-title class_"),
    (Token.Name.Function, "hljs-title function_"),
    (Token.Name.Builtin, "hljs-built_in"),
    (Token.Name.Decorator, "hljs-meta"),
)


class PreviewRenderer(mistune.HTMLRenderer):

    def block_code(self, code: str, info: str | None = None) -> str:
        language = (info or "").split()

        if (
            not language or language[0]
            not in {"python", "py", "py3"}
        ):
            return super().block_code(code, info)

        parts = []

        lexer = PythonLexer(ensurenl=False, stripnl=False)

        for kind, value in lex(code, lexer):
            css = next(
                (
                    name for token, name
                    in HIGHLIGHT_CLASSES if kind in token
                ),
                None,
            )
            text = html.escape(value)
            parts.append(
                f'<span class="{css}">{text}</span>'
                if css else text
            )

        return (
            '<pre class="hljs"><code class="language-python">'
            + "".join(parts)
            + "</code></pre>\n"
        )

    def heading(
        self,
        text: str,
        level:
        int, **attrs
    ) -> str:
        plain = html.unescape(re.sub(r"<[^>]*>", "", text))
        slug = re.sub(r"[^\w-]+", "-", plain.lower()).strip("-")
        attrs.setdefault("id", slug)

        return super().heading(text, level, **attrs)


def markdown_sample(path: Path) -> str:
    render = mistune.create_markdown(
        renderer=PreviewRenderer(escape=False),
        plugins=["table"],
    )

    return render(path.read_text(encoding="utf-8"))
