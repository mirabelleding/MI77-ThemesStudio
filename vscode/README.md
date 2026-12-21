# VS Code Color Settings

## Setup

1. Open the Command Palette using `Cmd+Shift+P` (macOS) or `Ctrl+Shift+P` (Windows/Linux).
2. Select `Preferences: Open User Settings (JSON)`.
3. Incorporate the relevant configuration below into `settings.json`.

---

### Editor Theme

**[MI77 Editor Studio](https://mirabelleding.github.io/MI77-ThemesStudio/editor/vscode/)**

A visual editor for configuring interface colours and syntax highlighting.

1. Configure the interface and syntax colours.
2. Copy the generated JSON configuration.
3. Merge the configuration into `settings.json`.

For additional customization options, see the configuration references for
[UI / Editor](#ui--editor),
[Python Semantic Tokens](#python-semantic-tokens), and
[TextMate / Fallback Tokens](#textmate--fallback-tokens).


### Markdown Preview

VS Code supports custom Markdown preview styling through the `markdown.styles` setting.

[mi77.css](./markdown/mi77.css) defines a custom visual theme for rendered Markdown documents *(See [preview](./markdown/preview.png))*.

Include the following configuration in `settings.json`:

```json
"markdown.styles": [
    "https://mirabelleding.github.io/MI77-ThemesStudio/editor/markdown/mi77.css"
]
```
The `markdown.styles` setting accepts HTTPS URLs and workspace-relative
paths to local stylesheets.

After updating `settings.json`, reload the VS Code window to apply the stylesheet:

1. Open the Command Palette (`Cmd+Shift+P` or `Ctrl+Shift+P`).
2. Execute `Developer: Reload Window`.
3. Open the Markdown preview using `Cmd+Shift+V` (macOS) or `Ctrl+Shift+V` (Windows/Linux).

For additional typography, rendering, navigation, mathematical notation,
and diagram configuration options, see the
[Markdown Preview Configuration](#markdown-preview-configuration) reference.

# Configuration Reference

## UI / Editor

Interface and editor colours are defined under `workbench.colorCustomizations`.

```text
editor.background                 → code editor background
sideBar.background                → Explorer / Search sidebar background
activityBar.background            → activity bar background
panel.background                  → bottom panel background
terminal.background               → terminal background
titleBar.activeBackground         → title bar background
statusBar.background              → status bar background

editor.foreground                 → default editor text
editorLineNumber.foreground       → normal line numbers
editorLineNumber.activeForeground → current line number
editorCursor.foreground           → cursor
editor.selectionBackground        → selected text background
editor.lineHighlightBackground    → current line background
```

### Python Semantic Tokens

Semantic token colours are defined under `editor.semanticTokenColorCustomizations`:

```json
"editor.semanticTokenColorCustomizations": {
    "enabled": true,
    "rules": {
        ...
    }
}
```

Token reference:

```text
module:python        → imported Python modules/packages
namespace            → namespaces

class                → class names
type                 → type names
typeParameter        → generic type parameters

function             → functions
member               → methods / members
property             → properties / attributes

parameter            → function/method parameters
selfParameter        → self
clsParameter         → cls

variable             → variables
variable.readonly    → read-only variables

keyword              → keywords
operator             → operators

string               → strings
number               → numbers
comment              → comments

*.decorator:python   → Python decorator names
```

### TextMate / Fallback Tokens

TextMate scope-based colour rules are defined under `editor.tokenColorCustomizations.textMateRules`.

```text
comment                              → comments
string                               → strings
keyword                              → keywords
constant.numeric                     → numbers

support.function.builtin             → built-in functions
support.type.python                  → built-in Python types
support.type.property-name.json      → JSON property names

punctuation.definition.decorator.python
                                     → decorator @ symbol
```

### Token Inspection

Semantic token classifications, TextMate scopes, and applied colour rules can be inspected through the Command Palette:

```text
Developer: Inspect Editor Tokens and Scopes
```

Token information is displayed for the syntax element at the cursor position.


## Markdown Preview

#### Appearance

```text
markdown.styles                         → custom stylesheet paths or URLs
markdown.preview.fontFamily             → font family
markdown.preview.fontSize               → font size in pixels
markdown.preview.lineHeight             → line height relative to font size
```

| Setting | Default |
| --- | --- |
| `markdown.styles` | `[]` |
| `markdown.preview.fontFamily` | System sans-serif |
| `markdown.preview.fontSize` | `14` |
| `markdown.preview.lineHeight` | `1.6` |

Custom CSS may override the typography and appearance settings.

#### Rendering

```text
markdown.preview.breaks                 → render single newlines as line breaks
markdown.preview.linkify                → convert plain URLs into hyperlinks
markdown.preview.typographer            → enable typographic substitutions
markdown.preview.frontMatter            → YAML front matter representation
```

| Setting | Default | Accepted values |
| --- | --- | --- |
| `markdown.preview.breaks` | `false` | Boolean |
| `markdown.preview.linkify` | `true` | Boolean |
| `markdown.preview.typographer` | `false` | Boolean |
| `markdown.preview.frontMatter` | `"table"` | `hide`, `codeBlock`, `table` |

Typographic substitutions include smart quotation marks and other
typographic replacements.

#### Navigation and Synchronization

```text
markdown.preview.scrollPreviewWithEditor    → synchronize preview with editor scrolling
markdown.preview.scrollEditorWithPreview    → synchronize editor with preview scrolling
markdown.preview.markEditorSelection        → indicate the editor selection in the preview
markdown.preview.doubleClickToSwitchToEditor → navigate to source by double-clicking
markdown.preview.openMarkdownLinks          → destination for Markdown document links
```

| Setting | Default |
| --- | --- |
| `markdown.preview.scrollPreviewWithEditor` | `true` |
| `markdown.preview.scrollEditorWithPreview` | `true` |
| `markdown.preview.markEditorSelection` | `false` |
| `markdown.preview.doubleClickToSwitchToEditor` | `false` |
| `markdown.preview.openMarkdownLinks` | `"inPreview"` |

Markdown links can be opened using `inPreview` or `inEditor`.

#### Mathematical Rendering

Mathematical expressions are rendered using KaTeX.

```text
markdown.math.enabled                   → enable mathematical rendering
markdown.math.macros                    → custom LaTeX macro definitions
```

Example:

```json
"markdown.math.enabled": true,
"markdown.math.macros": {
    "\\R": "\\mathbb{R}",
    "\\E": "\\mathbb{E}",
    "\\Var": "\\operatorname{Var}",
    "\\Cov": "\\operatorname{Cov}"
}
```

#### Mermaid Diagrams

```text
markdown-mermaid.lightModeTheme          → diagram theme in light mode
markdown-mermaid.darkModeTheme           → diagram theme in dark mode
markdown-mermaid.languages               → recognized fenced-code language identifiers
markdown-mermaid.maxTextSize             → maximum diagram source length
markdown-mermaid.maxHeight               → maximum initial diagram height
markdown-mermaid.resizable               → enable diagram resizing
markdown-mermaid.mouseNavigation.enabled → mouse-based pan and zoom behaviour
markdown-mermaid.controls.show           → diagram navigation control visibility
```

| Setting | Default |
| --- | --- |
| `markdown-mermaid.lightModeTheme` | `"vscode"` |
| `markdown-mermaid.darkModeTheme` | `"vscode"` |
| `markdown-mermaid.languages` | `["mermaid"]` |
| `markdown-mermaid.maxTextSize` | `50000` |
| `markdown-mermaid.maxHeight` | `""` |
| `markdown-mermaid.resizable` | `true` |
| `markdown-mermaid.mouseNavigation.enabled` | `"alt"` |
| `markdown-mermaid.controls.show` | `"onHoverOrFocus"` |

Supported diagram themes:

- `vscode`
- `base`
- `default`
- `dark`
- `forest`
- `neutral`

Mouse navigation accepts `always`, `alt`, or `never`.

Control visibility accepts `always`, `onHoverOrFocus`, or `never`.

#### Security

Preview security is configurable through the Command Palette:

```text
Markdown: Change Preview Security Settings
```

Security policies govern the loading of external resources and the
execution of scripts within the preview.