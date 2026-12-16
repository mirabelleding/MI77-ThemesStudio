# MI77-ThemesStudio

A collection of themes and configurations for development environments, by MI77-LAB.

### [Launch Studio](https://mirabelleding.github.io/MI77-ThemesStudio/terminal/)

A configuration studio for customizing development environments, with real-time previews, configurable appearance, and exportable settings.

Supports Bash terminal prompts and VS Code editor themes, with additional stylesheets for Markdown previews.

---

### Studios

- [Terminal](https://mirabelleding.github.io/MI77-ThemesStudio/terminal/)
- [VS Code Editor](https://mirabelleding.github.io/MI77-ThemesStudio/vscode/editor/)
- [Markdown Preview](https://mirabelleding.github.io/MI77-ThemesStudio/vscode/markdown/)

### Documentation

- **[VS Code](./vscode/)** — Interface color customization, semantic tokens, TextMate scopes, and Markdown preview styling.
- **[Terminal](./terminal/)** — Bash prompt configuration, ANSI color sequences, and shell variables.

## Development

Generate the static website and serve it locally:

```bash
uv sync
uv run python -m studio.build
uv run python -m http.server 8000 --directory build/website
```

The generated website is deployed through GitHub Pages. Templates, styles, scripts and presets are maintained in `studio/`.

The editor preview is generated from `studio/previews/main.py` using
static Python analysis. Edit the source and rebuild to update the preview.
The demonstration script is not executed.

## License

MIT License © MI77-LAB