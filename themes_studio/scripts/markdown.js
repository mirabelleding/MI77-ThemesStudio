(() => {
    const el = id => document.getElementById(id);
    const defaults = JSON.parse(el('studio-data').textContent);
    const base = JSON.parse(el('markdown-base').textContent);
    const sample = JSON.parse(el('markdown-sample').textContent);
    let state = structuredClone(defaults);
    let mode = 'dark';

    const groups = {
        Surfaces: {
            background: 'Background',
            panel: 'Table header',
            text: 'Body text',
            muted: 'Muted text',
            line: 'Borders',
            code: 'Code background',
            codeBorder: 'Code border',
        },
        Headings: {
            h1: 'H1', h2: 'H2', h3: 'H3',
            h4: 'H4', h5: 'H5', h6: 'H6',
        },
        Accents: {
            link: 'Links / blockquotes',
            accent: 'Inline code / link hover',
        },
        Syntax: {
            keyword: 'Keyword',
            string: 'String',
            number: 'Number',
            comment: 'Comment',
            function: 'Function',
            class: 'Class',
            builtin: 'Built-in',
        },
    };
    const numbers = {
        fontSize: ['Font size (px)', 10, 32, 1],
        lineHeight: ['Line height', 1, 2.5, 0.05],
        h1Size: ['H1 (rem)', 1, 4, 0.05],
        h2Size: ['H2 (rem)', 0.8, 3, 0.05],
        h3Size: ['H3 (rem)', 0.8, 2.5, 0.05],
        codeSize: ['Code size (em)', 0.65, 1.5, 0.01],
        padding: ['Document top padding (px)', 0, 64, 1],
        codePadding: ['Code padding (px)', 0, 40, 1],
        codeRadius: ['Code radius (px)', 0, 30, 1],
        tablePadding: ['Table vertical padding (px)', 0, 24, 1],
        quoteBorder: ['Quote border (px)', 0, 10, 1],
    };
    const fonts = {
        'system-ui': 'system-ui, -apple-system, sans-serif',
        serif: 'Georgia, serif',
        monospace: 'ui-monospace, SFMono-Regular, Consolas, monospace',
    };
    const tokens = {
        keyword: '.hljs-keyword',
        string: '.hljs-string',
        number: '.hljs-number, .hljs-literal',
        comment: '.hljs-comment',
        function: '.hljs-title.function_, .hljs-function .hljs-title',
        class: '.hljs-title.class_, .hljs-class .hljs-title',
        builtin: '.hljs-built_in',
    };

    const exclusion = ':not(.vscode-high-contrast, .vscode-high-contrast-light)';
    const scope = name => `body.vscode-${name}${exclusion}`;
    // Match the original selector specificity without !important.
    const target = name => `body:is(.vscode-${name})${exclusion}`;

    function rule(selector, declarations) {
        const properties = Object.entries(declarations)
            .map(([key, value]) => `  ${key}: ${value};`)
            .join('\n');

        return `${selector} {\n${properties}\n}`;
    }

    function generate() {
        const rules = [];
        const t = state.typography;

        for (const name of ['dark', 'light']) {
            const p = state[name];
            const s = scope(name), q = target(name);

            rules.push(rule(s, {
                '--bg': p.background,
                '--panel': p.panel,
                '--text': p.text,
                '--muted': p.muted,
                '--accent': p.link,
                '--accent-pink': p.accent,
                '--line': p.line,
                '--code': p.code,
                '--code-border': p.codeBorder,
            }));
            rules.push(rule(q, {
                'font-family': fonts[t.font],
                'font-size': `${t.fontSize}px`,
                'line-height': t.lineHeight,
                'padding-top': `${t.padding}px`,
            }));

            // Preserve rem sizing for compatibility with the base CSS.
            for (let i = 1; i <= 6; i++) {
                const properties = { color: p[`h${i}`] };

                if (i <= 3) {
                    properties['font-size'] = `${t[`h${i}Size`]}rem`;
                }

                rules.push(rule(`${q} h${i}`, properties));
            }

            rules.push(rule(`${q} code`, {
                'font-size': `${t.codeSize}em`,
            }));
            rules.push(rule(`${q} pre, ${q} pre:not(.hljs)`, {
                padding: `${t.codePadding}px`,
                'border-radius': `${t.codeRadius}px`,
            }));
            rules.push(rule(`${q} :is(th, td)`, {
                padding: `${t.tablePadding}px 12px`,
            }));
            rules.push(rule(`${q} blockquote`, {
                'border-left-width': `${t.quoteBorder}px`,
            }));

            for (const [key, selectors] of Object.entries(tokens)) {
                const selector = selectors.split(', ')
                    .map(x => `${q} pre ${x}`)
                    .join(', ');
                rules.push(rule(selector, { color: p[key] }));
            }
        }

        return (
            `${base.trimEnd()}\n\n/* Studio configuration */\n`
            + `${rules.join('\n\n')}\n`
        );
    }

    function render() {
        const css = generate();
        el('output').textContent = css;

        // Apply the exported CSS to an isolated document.
        el('preview').srcdoc = (
            '<!DOCTYPE html><html><head><meta charset="utf-8">'
            + '<style>html{font-size:16px}body{margin:0;padding:24px}'
            + '*{box-sizing:border-box}img{max-width:100%}\n'
            + `${css}</style></head>`
            + `<body class="vscode-${mode}">${sample}</body></html>`
        );
    }

    function fieldset(name) {
        const field = document.createElement('fieldset');
        field.className = 'control-group';
        const title = document.createElement('legend');
        title.textContent = name;
        field.append(title);
        el('controls').append(field);

        return field;
    }

    function row(parent, label, input, output) {
        const item = document.createElement('label');
        item.className = 'control-row';
        const text = document.createElement('span');
        text.textContent = label;
        const value = document.createElement('span');
        value.className = 'control-value';
        value.append(input);

        if (output) value.append(output);

        item.append(text, value);
        parent.append(item);
    }

    function controls() {
        el('controls').replaceChildren();

        for (const [name, fields] of Object.entries(groups)) {
            const field = fieldset(name);

            for (const [key, label] of Object.entries(fields)) {
                const input = document.createElement('input');
                const value = document.createElement('output');
                input.type = 'color';
                input.value = state[mode][key];
                value.textContent = input.value.toUpperCase();

                input.addEventListener('input', () => {
                    state[mode][key] = input.value;
                    value.textContent = input.value.toUpperCase();
                    render();
                });
                row(field, label, input, value);
            }
        }

        const field = fieldset('Typography & spacing');
        const font = document.createElement('select');
        const labels = {
            'system-ui': 'System',
            serif: 'Serif',
            monospace: 'Monospace',
        };

        for (const [key, label] of Object.entries(labels)) {
            font.append(new Option(
                label, key, false, state.typography.font === key,
            ));
        }

        font.addEventListener('change', () => {
            state.typography.font = font.value;
            render();
        });
        row(field, 'Font family', font);

        for (const [key, bounds] of Object.entries(numbers)) {
            const [label, min, max, step] = bounds;
            const input = document.createElement('input');
            Object.assign(input, {
                type: 'number', min, max, step,
                value: state.typography[key],
            });

            input.addEventListener('input', () => {
                if (!input.validity.valid || input.value === '') return;

                state.typography[key] = Number(input.value);
                render();
            });
            input.addEventListener('blur', () => {
                input.value = state.typography[key];
            });
            row(field, label, input);
        }
    }

    const themeButton = el('previewTheme');
    themeButton.addEventListener('click', () => {
        mode = mode === 'dark' ? 'light' : 'dark';
        themeButton.dataset.mode = mode;
        const next = mode === 'dark' ? 'light' : 'dark';
        const label = `Switch to ${next} preview`;
        themeButton.setAttribute('aria-label', label);
        themeButton.title = label;
        controls();
        render();
    });
    el('reset').addEventListener('click', () => {
        state = structuredClone(defaults);
        controls();
        render();
    });
    el('copy').addEventListener('click', async () => {
        try {
            await navigator.clipboard.writeText(generate());
            el('status').textContent = 'Stylesheet copied.';
        } catch {
            el('status').textContent = (
                'Clipboard unavailable. Download or select the stylesheet.'
            );
        }
    });
    el('download').addEventListener('click', () => {
        const blob = new Blob([generate()], { type: 'text/css' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = 'mi77-markdown.css';
        document.body.append(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
    });

    controls();
    render();
})();
