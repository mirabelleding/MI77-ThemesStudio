
# VS Code Color Settings

## Setup

1. Open the Command Palette using `Cmd+Shift+P` (macOS) or `Ctrl+Shift+P` (Windows/Linux).
2. Select `Preferences: Open User Settings (JSON)`.
3. Incorporate the relevant configuration below into `settings.json`.

---

### Editor Theme

**[MI77 Editor Studio](https://mirabelleding.github.io/MI77-ThemesStudio/vscode/)**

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
    "https://mirabelleding.github.io/MI77-ThemesStudio/vscode/markdown/mi77.css"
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