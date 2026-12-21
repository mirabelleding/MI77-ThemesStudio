const el = id => document.getElementById(id);
const theme = JSON.parse(el('studio-data').textContent);
const source = JSON.parse(el('mermaid-sample').textContent);
const classNames = new Map(
    Object.keys(theme.classes).map(name => [name, name]),
);

const reservedNames = new Set([
    'default', 'end', 'class', 'classdef', 'style', 'subgraph',
    'direction', 'click', 'linkstyle', 'graph', 'flowchart',
    'td', 'tb', 'bt', 'lr', 'rl', 'call', 'href', 'acctitle',
    'accdescr', 'interpolate',
]);
let mode = 'dark';
let revision = 0;
let timer;
let pending = Promise.resolve();
let engine;
const view = { zoom: 1, x: 0, y: 0 };
let disposeViewer;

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
    const renamed = name => classNames.get(name) ?? name;
    const sample = source
        .replace(/"([^"]+)"/g, (_, name) => `"${renamed(name)}"`)
        .replace(/:::([\w-]+)/g, (_, name) => `:::${renamed(name)}`)
        .replace(
            /^([ \t]*class[ \t]+\S+[ \t]+)([\w-]+)/gm,
            (_, prefix, name) => prefix + renamed(name),
        );

    return `${sample.trimEnd()}\n\n${classDefinitions()}\n`;
}

function renameClass(key, name) {
    const previous = classNames.get(key);

    if (name === previous) return '';

    if (!/^[a-z][a-z0-9_]*$/i.test(name)) {
        return 'Start with a letter; use letters, digits or underscores.';
    }

    if (reservedNames.has(name.toLowerCase())) {
        return 'Choose a name other than a reserved Mermaid keyword.';
    }

    if (Object.hasOwn(theme.classes, name)) {
        return 'Class names must be unique.';
    }

    theme.classes = Object.fromEntries(
        Object.entries(theme.classes).map(([current, style]) => [
            current === previous ? name : current, style,
        ]),
    );
    classNames.set(key, name);

    return '';
}

function exportContent() {
    if (el('exportFormat').value === 'classes') {
        return {
            name: `mi77-mermaid.mmd`,
            text: classDefinitions() + '\n',
            mime: 'text/plain',
        };
    }

    return {
        name: `mi77-mermaid.json`,
        text: JSON.stringify(theme, null, 4) + '\n',
        mime: 'application/json',
    };
}

function renderOutput() {
    el('output').textContent = exportContent().text;
    el('download').textContent = (
        el('exportFormat').value === 'json'
        ? 'Download JSON'
        : 'Download MMD'
    );
}

function enableDiagramViewer(preview) {
    const svg = preview.querySelector('svg');

    if (!svg?.hasAttribute('viewBox')) return;

    const { x, y, width, height } = svg.viewBox.baseVal;

    if (width <= 0 || height <= 0) return;

    const bounds = { x, y, width, height };
    const maxZoom = 8;
    let fit = bounds;
    const viewer = document.createElement('div');
    const viewport = document.createElement('div');
    const toolbar = document.createElement('div');
    viewer.className = 'diagram-viewer';
    viewport.className = 'diagram-viewport';
    viewport.tabIndex = 0;
    viewport.setAttribute('role', 'group');
    viewport.setAttribute('aria-label', 'Mermaid diagram');
    toolbar.className = 'diagram-toolbar';
    toolbar.setAttribute('role', 'group');
    toolbar.setAttribute('aria-label', 'Diagram zoom controls');
    svg.style.aspectRatio = `${width} / ${height}`;
    viewport.append(svg);
    viewer.append(viewport, toolbar);
    preview.replaceChildren(viewer);

    function button(label, title, action) {
        const element = document.createElement('button');
        element.type = 'button';
        element.textContent = label;
        element.title = title;
        element.setAttribute('aria-label', title);
        element.addEventListener('click', action);
        toolbar.append(element);
        return element;
    }

    const plus = button('+', 'Zoom in', () => zoomBy(1.25));
    const minus = button('−', 'Zoom out', () => zoomBy(1 / 1.25));

    function updateView() {
        const limit = 1 - 1 / view.zoom;
        view.x = Math.max(0, Math.min(limit, view.x));
        view.y = Math.max(0, Math.min(limit, view.y));
        svg.setAttribute('viewBox', [
            fit.x + view.x * fit.width,
            fit.y + view.y * fit.height,
            fit.width / view.zoom,
            fit.height / view.zoom,
        ].join(' '));
        viewport.dataset.zoomed = String(view.zoom > 1);
        minus.disabled = view.zoom <= 1;
        plus.disabled = view.zoom >= maxZoom;
    }

    function fitViewport() {
        const rect = svg.getBoundingClientRect();

        if (!rect.width || !rect.height) return;

        const ratio = rect.width / rect.height;
        const w = Math.max(bounds.width, bounds.height * ratio);
        const h = w / ratio;
        fit = {
            x: bounds.x + (bounds.width - w) / 2,
            y: bounds.y + (bounds.height - h) / 2,
            width: w,
            height: h,
        };
        updateView();
    }

    function resetView() {
        Object.assign(view, { zoom: 1, x: 0, y: 0 });
        updateView();
    }

    function center() {
        const rect = svg.getBoundingClientRect();
        return {
            x: rect.left + rect.width / 2,
            y: rect.top + rect.height / 2,
        };
    }

    function transform(zoom, from, to = from) {
        const matrix = svg.getScreenCTM();

        if (!matrix) return;

        const inverse = matrix.inverse();
        const a = new DOMPoint(from.x, from.y).matrixTransform(inverse);
        const b = new DOMPoint(to.x, to.y).matrixTransform(inverse);
        const next = Math.max(1, Math.min(maxZoom, zoom));
        const ratio = view.zoom / next;
        const left = fit.x + view.x * fit.width;
        const top = fit.y + view.y * fit.height;
        view.x = (a.x - fit.x - (b.x - left) * ratio) / fit.width;
        view.y = (a.y - fit.y - (b.y - top) * ratio) / fit.height;
        view.zoom = next;
        updateView();
    }

    function zoomBy(factor, point = center()) {
        transform(view.zoom * factor, point);
    }

    function point(event) {
        return { x: event.clientX, y: event.clientY };
    }

    viewport.addEventListener('wheel', event => {
        // Preserve ordinary page scrolling.
        if (!event.ctrlKey && !event.metaKey) return;

        event.preventDefault();
        const unit = event.deltaMode === 1 ? 16
            : event.deltaMode === 2 ? viewport.clientHeight : 1;
        zoomBy(Math.exp(-event.deltaY * unit * .002), point(event));
    }, { passive: false });

    const pointers = new Map();

    function midpoint(a, b) {
        return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    }

    function distance(a, b) {
        return Math.hypot(a.x - b.x, a.y - b.y);
    }

    viewport.addEventListener('pointerdown', event => {
        if (event.pointerType === 'mouse' && event.button !== 0) return;
        if (event.pointerType === 'mouse' && view.zoom === 1) return;
        if (pointers.size >= 2) return;

        pointers.set(event.pointerId, point(event));
        viewport.setPointerCapture(event.pointerId);

        if (event.pointerType === 'mouse') {
            viewport.focus({ preventScroll: true });
            event.preventDefault();
        }

        if (view.zoom > 1 || pointers.size === 2) {
            viewport.classList.add('is-dragging');
        }
    });

    viewport.addEventListener('dragstart', event => {
        if (view.zoom > 1) event.preventDefault();
    });

    viewport.addEventListener('pointermove', event => {
        if (!pointers.has(event.pointerId)) return;

        const before = [...pointers.values()];
        pointers.set(event.pointerId, point(event));
        const after = [...pointers.values()];

        if (after.length === 2) {
            const previousDistance = distance(...before);

            if (previousDistance > 0) {
                const zoom = view.zoom * distance(...after)
                    / previousDistance;
                transform(zoom, midpoint(...before), midpoint(...after));
            }
        } else if (view.zoom > 1) {
            transform(view.zoom, before[0], after[0]);
        }
    });

    function endPointer(event) {
        pointers.delete(event.pointerId);
        if (!pointers.size) viewport.classList.remove('is-dragging');
    }

    for (const name of [
        'pointerup', 'pointercancel', 'lostpointercapture',
    ]) {
        viewport.addEventListener(name, endPointer);
    }

    viewport.addEventListener('keydown', event => {
        if (event.ctrlKey || event.metaKey || event.altKey) return;
        if (view.zoom === 1 && event.key.startsWith('Arrow')) return;

        const step = .1 / view.zoom;

        switch (event.key) {
            case '+': case '=': zoomBy(1.25); break;
            case '-': zoomBy(1 / 1.25); break;
            case '0': case 'Home': resetView(); break;
            case 'ArrowLeft': view.x -= step; updateView(); break;
            case 'ArrowRight': view.x += step; updateView(); break;
            case 'ArrowUp': view.y -= step; updateView(); break;
            case 'ArrowDown': view.y += step; updateView(); break;
            default: return;
        }
        event.preventDefault();
    });

    fitViewport();
    const observer = new ResizeObserver(fitViewport);
    observer.observe(svg);
    return () => observer.disconnect();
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
                    disposeViewer?.();
                    preview.innerHTML = svg;
                    disposeViewer = enableDiagramViewer(preview);
                }
            } catch (error) {
                if (ticket === revision) {
                    disposeViewer?.();
                    disposeViewer = undefined;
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

function colour(parent, name, label, value, change) {
    const description = `${name} ${label}`;
    const picker = document.createElement('input');
    picker.type = 'color';
    picker.value = value;
    picker.setAttribute('aria-label', description);
    picker.dataset.fieldLabel = label;
    const hex = document.createElement('input');
    hex.type = 'text';
    hex.className = 'hex-value';
    hex.maxLength = 7;
    hex.value = value.toUpperCase();
    hex.spellcheck = false;
    hex.setAttribute('aria-label', `${description} HEX`);
    hex.dataset.fieldLabel = `${label} HEX`;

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

function number(parent, name, label, value, bounds, change) {
    const [min, max, step] = bounds;
    const input = document.createElement('input');
    Object.assign(input, {
        type: 'number', min, max, step, value,
    });
    input.setAttribute('aria-label', `${name} ${label}`);
    input.dataset.fieldLabel = label;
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

function classControls(parent, key, style) {
    let name = classNames.get(key);
    const card = document.createElement('div');
    card.className = 'class-card';
    const swatch = document.createElement('input');
    Object.assign(swatch, {
        type: 'text',
        className: 'class-swatch',
        value: name,
        spellcheck: false,
        autocomplete: 'off',
        title: 'Edit class name',
    });
    swatch.setAttribute('aria-label', `Class name: ${name}`);
    const error = document.createElement('p');
    error.className = 'class-name-error';
    error.setAttribute('role', 'status');
    error.hidden = true;
    const update = () => {
        swatch.style.backgroundColor = style.fill;
        swatch.style.borderColor = style.stroke;
        swatch.style.color = style.text;
        swatch.style.borderWidth = `${style.strokeWidth}px`;
    };
    update();
    card.append(swatch);
    parent.append(card);

    for (const [key, label] of [
        ['fill', 'Fill'], ['stroke', 'Stroke'], ['text', 'Text'],
    ]) {
        colour(card, name, label, style[key], value => {
            style[key] = value;
            update();
        });
    }

    number(
        card, name, 'Width', style.strokeWidth,
        [0.5, 5, 0.5], value => {
            style.strokeWidth = value;
            update();
        },
    );
    card.append(error);

    swatch.addEventListener('input', () => {
        error.hidden = true;
    });
    swatch.addEventListener('change', () => {
        const next = swatch.value.trim();
        const message = renameClass(key, next);

        if (message) {
            swatch.value = name;
            error.textContent = message;
            error.hidden = false;
            return;
        }

        name = next;
        swatch.value = name;
        error.hidden = true;
        swatch.setAttribute('aria-label', `Class name: ${name}`);

        for (const input of card.querySelectorAll('[data-field-label]')) {
            input.setAttribute(
                'aria-label', `${name} ${input.dataset.fieldLabel}`,
            );
        }

        render();
    });
    swatch.addEventListener('keydown', event => {
        if (event.key === 'Enter') {
            event.preventDefault();
            swatch.blur();
        } else if (event.key === 'Escape') {
            swatch.value = name;
            error.hidden = true;
            swatch.blur();
        }
    });
}

function controls() {
    el('controls').replaceChildren();
    const classes = fieldset('Colour classes');

    for (const [key, name] of classNames) {
        classControls(classes, key, theme.classes[name]);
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
