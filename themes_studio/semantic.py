import ast
import io
import tokenize
from pathlib import Path

import jedi


Position = tuple[int, int]
SYMBOL_ROLES = {
    "module": "namespace",
    "class": "class",
    "function": "function",
    "param": "parameter",
    "property": "property",
    "instance": "variable",
    "statement": "variable",
}


def _parameter(name: str) -> str:
    return {
        "self": "selfParameter",
        "cls": "clsParameter",
    }.get(name, "parameter")


def _jedi_roles(source: str, path: Path) -> dict[Position, str]:
    script = jedi.Script(code=source, path=path)
    roles = {}

    for name in script.get_names(
        all_scopes=True, definitions=True, references=True,
    ):
        kind = name.type

        if kind == "statement" and not name.is_definition():
            definitions = name.goto(follow_imports=False)
            kinds = {definition.type for definition in definitions}

            if len(kinds) == 1:
                kind = kinds.pop()

        if (
            kind == "module"
            and (name.type == "statement" or name.is_definition())
            and not name.infer()
        ):
            kind = "statement"

        role = (
            _parameter(name.name) if kind == "param"
            else SYMBOL_ROLES.get(kind)
        )

        if role is not None:
            roles[name.line, name.column] = role

    return roles


class Context(ast.NodeVisitor):
    def __init__(self, source: str, roles: dict[Position, str]):
        self.lines = source.splitlines()
        self.roles = roles
        self.tokens = list(tokenize.generate_tokens(
            io.StringIO(source).readline,
        ))

    def position(self, row: int, byte_column: int) -> Position:
        # AST offsets are UTF-8 bytes; Jedi and tokenize use characters.
        prefix = self.lines[row - 1].encode("utf-8")[:byte_column]

        return row, len(prefix.decode("utf-8"))

    def start(self, node: ast.AST) -> Position:
        return self.position(node.lineno, node.col_offset)

    def end(self, node: ast.AST) -> Position:
        return self.position(node.end_lineno, node.end_col_offset)

    def name_position(self, node: ast.Name | ast.Attribute) -> Position:
        if isinstance(node, ast.Name):
            return self.start(node)

        row, column = self.end(node)

        return row, column - len(node.attr)

    def annotation(self, node: ast.expr | None) -> None:
        if node is None:
            return

        for part in ast.walk(node):
            if isinstance(part, (ast.Name, ast.Attribute)):
                position = self.name_position(part)

                if self.roles.get(position) != "namespace":
                    self.roles[position] = "typehint"

    def decorators(self, nodes: list[ast.expr]) -> None:
        for node in nodes:
            target = node.func if isinstance(node, ast.Call) else node

            if isinstance(target, (ast.Name, ast.Attribute)):
                self.roles[self.name_position(target)] = "*.decorator"

    def visit_Attribute(self, node: ast.Attribute) -> None:
        position = self.name_position(node)
        role = self.roles.get(position)

        if role == "function":
            self.roles[position] = "member"
        elif role in (None, "variable"):
            receiver = node.value
            namespace = (
                isinstance(receiver, (ast.Name, ast.Attribute))
                and self.roles.get(self.name_position(receiver))
                == "namespace"
            )
            self.roles[position] = "variable" if namespace else "property"

        self.generic_visit(node)

    def visit_arg(self, node: ast.arg) -> None:
        self.generic_visit(node)
        self.roles[self.start(node)] = _parameter(node.arg)
        self.annotation(node.annotation)

    def visit_keyword(self, node: ast.keyword) -> None:
        self.generic_visit(node)

        if node.arg is not None:
            self.roles[self.start(node)] = "parameter"

    def visit_FunctionDef(self, node: ast.FunctionDef) -> None:
        self.generic_visit(node)
        self.annotation(node.returns)
        self.decorators(node.decorator_list)

    visit_AsyncFunctionDef = visit_FunctionDef

    def visit_ClassDef(self, node: ast.ClassDef) -> None:
        self.generic_visit(node)
        self.decorators(node.decorator_list)

    def visit_AnnAssign(self, node: ast.AnnAssign) -> None:
        self.generic_visit(node)
        self.annotation(node.annotation)

    def visit_ImportFrom(self, node: ast.ImportFrom) -> None:
        # Preserve imported-class context without assuming line numbers.
        for alias in node.names:
            start, end = self.start(alias), self.end(alias)

            for token in self.tokens:
                if not start <= token.start < end:
                    continue

                if self.roles.get(token.start) == "class":
                    self.roles[token.start] = "importClass"


def semantic_roles(source: str, path: Path) -> dict[Position, str]:
    tree = ast.parse(source, filename=str(path))
    roles = _jedi_roles(source, path)
    Context(source, roles).visit(tree)

    return roles
