const el = id => document.getElementById(id);
const theme = JSON.parse(el('studio-data').textContent);
const source = JSON.parse(el('mermaid-sample').textContent);
let mode = 'dark';
let revision = 0;
let timer;
let pending = Promise.resolve();
let engine;

function configuration() {
    const dark = mode === 'dark';

    return {
        theme: 'base',
        themeVariables: {
            darkMode: dark,
            background: dark ? '#1a1a1a' : '#fcfaff',
            fontFamily: 'system-ui, sans-serif',
            fontSize: '14px',
        },
        flowchart: {
            nodeSpacing: 24,
            rankSpacing: 28,
        },
        htmlLabels: false,
        themeCSS: `
            .cluster-label text,
            .cluster-label span {
                fill: #f1d9e8 !important;
                color: #f1d9e8 !important;
            }
        `,
    };
}

function classDefinitions() {
    return Object.entries(theme.classes)
        .map(([name, style]) => (
            `    classDef ${name} fill:${style.fill},`
            + `stroke:${style.stroke},color:${style.text},`
            + `stroke-width:${style.strokeWidth}px`
        ))
        .join('\n');
}

function diagram() {
    return `${source.trimEnd()}\n\n${classDefinitions()}\n`;
}

function exportContent() {
    if (el('exportFormat').value === 'classes') {
        return {
            name: `${theme.name}.mmd`,
            text: classDefinitions() + '\n',
            mime: 'text/plain',
        };
    }

    return {
        name: `${theme.name}.json`,
        text: JSON.stringify(theme, null, 4) + '\n',
        mime: 'application/json',
    };
}

function renderOutput() {
    el('output').textContent = exportContent().text;
}

function render() {
    renderOutput();
    const ticket = ++revision;
    const preview = el('diagramPreview');
    const config = structuredClone(configuration());
    const definition = diagram();
    preview.style.backgroundColor = config.themeVariables.background;
    preview.style.color = mode === 'dark' ? '#ededed' : '#302832';
    preview.setAttribute('aria-busy', 'true');
    el('renderStatus').textContent = '';
    clearTimeout(timer);

    // Mermaid uses shared rendering state; serialize asynchronous renders.
    timer = setTimeout(() => {
        pending = pending.then(async () => {
            if (ticket !== revision) return;

            try {
                const mermaid = await engine;

                if (ticket !== revision) return;

                if (!mermaid) {
                    throw new Error('Mermaid runtime unavailable.');
                }

                mermaid.initialize({
                    ...config,
                    startOnLoad: false,
                    securityLevel: 'strict',
                });
                const { svg } = await mermaid.render(
                    `mi77-diagram-${ticket}`, definition,
                );

                if (ticket === revision) {
                    preview.innerHTML = svg;
                }
            } catch (error) {
                if (ticket === revision) {
                    preview.replaceChildren();
                    el('renderStatus').textContent = (
                        'Unable to render Mermaid. '
                        + 'Check the diagram and CDN connection.'
                    );
                    console.error(error);
                }
            } finally {
                if (ticket === revision) {
                    preview.setAttribute('aria-busy', 'false');
                }
            }
        });
    }, 120);
}

function fieldset(name) {
    const field = document.createElement('fieldset');
    field.className = 'control-group';
    const legend = document.createElement('legend');
    legend.textContent = name;
    field.append(legend);
    el('controls').append(field);

    return field;
}

function row(parent, label, ...inputs) {
    const item = document.createElement('div');
    item.className = 'control-row';
    const text = document.createElement('span');
    text.textContent = label;
    const value = document.createElement('span');
    value.className = 'control-value';

    for (const input of inputs) {
        value.append(input);
    }

    item.append(text, value);
    parent.append(item);
}

function colour(parent, label, value, change) {
    const picker = document.createElement('input');
    picker.type = 'color';
    picker.value = value;
    picker.setAttribute('aria-label', label);
    const hex = document.createElement('input');
    hex.type = 'text';
    hex.className = 'hex-value';
    hex.maxLength = 7;
    hex.value = value.toUpperCase();
    hex.spellcheck = false;
    hex.setAttribute('aria-label', `${label} HEX`);

    picker.addEventListener('input', () => {
        hex.value = picker.value.toUpperCase();
        change(picker.value);
        render();
    });
    hex.addEventListener('input', () => {
        if (!/^#[0-9a-f]{6}$/i.test(hex.value)) return;

        picker.value = hex.value;
        change(hex.value);
        render();
    });
    hex.addEventListener('blur', () => {
        hex.value = picker.value.toUpperCase();
    });
    row(parent, label, picker, hex);
}

function number(parent, label, value, bounds, change) {
    const [min, max, step] = bounds;
    const input = document.createElement('input');
    Object.assign(input, {
        type: 'number', min, max, step, value,
    });
    input.setAttribute('aria-label', label);
    let current = value;

    input.addEventListener('input', () => {
        if (!input.validity.valid || input.value === '') return;

        current = Number(input.value);
        change(current);
        render();
    });
    input.addEventListener('blur', () => {
        input.value = current;
    });
    row(parent, label, input);
}

function classControls(parent, name, style) {
    const card = document.createElement('details');
    card.className = 'class-card';
    const summary = document.createElement('summary');
    const swatch = document.createElement('span');
    swatch.className = 'class-swatch';
    swatch.textContent = name;
    const update = () => {
        swatch.style.backgroundColor = style.fill;
        swatch.style.borderColor = style.stroke;
        swatch.style.color = style.text;
        swatch.style.borderWidth = `${style.strokeWidth}px`;
    };
    update();
    summary.append(swatch);
    card.append(summary);
    parent.append(card);

    for (const [key, label] of [
        ['fill', 'Fill'], ['stroke', 'Stroke'], ['text', 'Text'],
    ]) {
        colour(card, `${name} ${label}`, style[key], value => {
            style[key] = value;
            update();
        });
    }

    number(
        card, `${name} stroke width`, style.strokeWidth,
        [0.5, 5, 0.5], value => {
            style.strokeWidth = value;
            update();
        },
    );
}

function controls() {
    el('controls').replaceChildren();
    const classes = fieldset('Colour classes');

    for (const [name, style] of Object.entries(theme.classes)) {
        classControls(classes, name, style);
    }
}

el('previewTheme').addEventListener('click', () => {
    mode = mode === 'dark' ? 'light' : 'dark';
    const toggle = el('previewTheme');
    const next = mode === 'dark' ? 'light' : 'dark';
    const label = `Switch to ${next} preview`;
    toggle.dataset.mode = mode;
    toggle.setAttribute('aria-label', label);
    toggle.title = label;
    render();
});

el('exportFormat').addEventListener('change', renderOutput);

el('copy').addEventListener('click', async () => {
    try {
        await navigator.clipboard.writeText(exportContent().text);
        el('status').textContent = 'Configuration copied.';
    } catch {
        el('status').textContent = (
            'Clipboard unavailable. '
            + 'Download or select the configuration.'
        );
    }
});

el('download').addEventListener('click', () => {
    const { name, text, mime } = exportContent();
    const blob = new Blob([text], { type: mime });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = name;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
});

// Load the renderer independently of the controls and export functions.
engine = import(
    'https://cdn.jsdelivr.net/npm/mermaid@11.17.2/'
    + 'dist/mermaid.esm.min.mjs'
).then(module => module.default).catch(error => {
    console.error(error);
    return null;
});
controls();
render();
