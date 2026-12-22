# MI77-ThemesStudio

A collection of themes and configurations for development environments, by MI77-LAB.

### [Launch Studio](https://mirabelleding.github.io/MI77-ThemesStudio/)

A configuration studio for customizing development environments, with real-time previews, configurable appearance, and exportable settings.

Supports Bash terminal prompts, VS Code editor themes, Markdown preview styling, and Mermaid diagram customization.

---

### Studios

- [Terminal](https://mirabelleding.github.io/MI77-ThemesStudio/terminal/)
- [VS Code Editor](https://mirabelleding.github.io/MI77-ThemesStudio/editor/vscode/)
- [Markdown](https://mirabelleding.github.io/MI77-ThemesStudio/editor/markdown/)
- [Mermaid](https://mirabelleding.github.io/MI77-ThemesStudio/editor/mermaid/)

### Beyond

- [Beyond](https://mirabelleding.github.io/MI77-ThemesStudio/beyond/) — Websitize and CVRender.

The deployment refreshes the CVRender thumbnail from its upstream PDF.
To refresh it locally with Poppler installed:

```bash
uv run python -m themes_studio.build --refresh-previews
```

### Documentation

- **[VS Code](./vscode/)** — Interface color customization, semantic tokens, TextMate scopes, and Markdown preview styling.
- **[Terminal](./terminal/)** — Bash prompt configuration, ANSI color sequences, and shell variables.

## License

MIT License © MI77-LAB
