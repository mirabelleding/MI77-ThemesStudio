const segments = [
    {
        key: 'venv',
        label: 'Virtual environment',
        symbol: '(.venv)',
    },
    {
        key: 'user',
        label: 'Username',
        symbol: '\\u',
    },
    {
        key: 'at',
        label: '@ Sign',
        symbol: '@',
    },
    {
        key: 'host',
        label: 'Hostname',
        symbol: '\\h',
    },
    {
        key: 'colon',
        label: ': Sign',
        symbol: ':',
    },
    {
        key: 'path',
        label: 'Working directory',
        symbol: '\\w',
    },
    {
        key: 'dollar',
        label: 'Prompt symbol',
        symbol: '\\$',
    },
];
const { presets } = JSON.parse(
    document.getElementById('studio-data').textContent,
);
const initial = Object.fromEntries(
    segments.map((s, i) => [s.key, presets[0].hex[i]]),
);
const defaultBold = () => Object.fromEntries(
    segments.map(s => [s.key, false]),
);
const state = {
    colors: { ...initial },
    bold: defaultBold(),
    mode: 'hex',
    preset: presets[0].name,
};
const el = id => document.getElementById(id);

const normalizeHex = raw => {
    let v = String(raw).trim().replace(/^#/, '');

    if (/^[0-9a-f]{3}$/i.test(v)) {
        v = v.split('').map(c => c + c).join('');
    }

    return /^[0-9a-f]{6}$/i.test(v) ? '#' + v.toUpperCase() : null;
};
const toRgb = hex => [1, 3, 5].map(
    i => parseInt(hex.slice(i, i + 2), 16),
);
const fromRgb = rgb => '#' + rgb
    .map(v => Math.max(0, Math.min(255, Math.round(Number(v) || 0)))
        .toString(16).padStart(2, '0'))
    .join('')
    .toUpperCase();
const escapeHtml = value => String(value).replace(
    /[&<>"']/g,
    c => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;',
    }[c]),
);

const ansi = (key, content) => {
    const [r, g, b] = toRgb(state.colors[key]);

    return (
        `\\[\\e[${state.bold[key] ? '1;' : ''}38;2;${r};${g};${b}m\\]`
        + `${content}\\[\\e[0m\\]`
    );
};
const generate = () => {
    const parts = ['export VIRTUAL_ENV_DISABLE_PROMPT=1'];
    const venvPrompt = el('venvSpacing').checked
        ? '${VIRTUAL_ENV:+(${VIRTUAL_ENV##*/}) }'
        : '${VIRTUAL_ENV:+(${VIRTUAL_ENV##*/})}';

    if (el('venvMode').value === 'yes') {
        parts.push(`PS1='${ansi('venv', venvPrompt)}'`);
    } else {
        parts.push("PS1=''");
    }

    parts.push(`PS1+='${ansi('user', '\\u')}'`);
    parts.push(`PS1+='${ansi('at', '@')}'`);
    parts.push(`PS1+='${ansi('host', '\\h')}'`);
    parts.push(`PS1+='${ansi('colon', ':')}'`);
    parts.push(
        `PS1+='${ansi(
            'path', el('pathMode').value === 'full' ? '\\w' : '\\W',
        )}'`,
    );
    parts.push(`PS1+='${ansi('dollar', '\\$')} '`);

    return parts.join('\n');
};

const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
const rgbToHsv = ([r, g, b]) => {
    r /= 255;
    g /= 255;
    b /= 255;
    const max = Math.max(r, g, b),
        min = Math.min(r, g, b),
        d = max - min;
    let h = 0;

    if (d) {
        if (max === r) {
            h = ((g - b) / d) % 6;
        } else if (max === g) {
            h = (b - r) / d + 2;
        } else {
            h = (r - g) / d + 4;
        }

        h = (h * 60 + 360) % 360;
    }

    return [h, max === 0 ? 0 : d / max, max];
};
const hsvToRgb = (h, s, v) => {
    const c = v * s,
        x = c * (1 - Math.abs((h / 60) % 2 - 1)),
        m = v - c;
    let rgb;

    if (h < 60) {
        rgb = [c, x, 0];
    } else if (h < 120) {
        rgb = [x, c, 0];
    } else if (h < 180) {
        rgb = [0, c, x];
    } else if (h < 240) {
        rgb = [0, x, c];
    } else if (h < 300) {
        rgb = [x, 0, c];
    } else {
        rgb = [c, 0, x];
    }

    return rgb.map(n => Math.round((n + m) * 255));
};
const picker = {
    key: null,
    h: 0,
    s: 0,
    v: 0,
};
const span = (key, value) => (
    `<span style="color:${state.colors[key]};`
    + `font-weight:${state.bold[key] ? 700 : 500}">`
    + `${escapeHtml(value)}</span>`
);

const renderOutput = () => {
    const path = el('previewPath').value || '~';
    const basename = path.replace(/\/+$/, '').split('/').pop() || '~';
    let html = '';

    if (el('venvMode').value === 'yes' && el('activeVenv').checked) {
        html += span(
            'venv',
            `(${el('previewVenv').value || '.venv'})`
            + `${el('venvSpacing').checked ? ' ' : ''}`,
        );
    }

    html += span('user', el('previewUser').value || 'username');
    html += span('at', '@');
    html += span('host', el('previewHost').value || 'hostname');
    html += span('colon', ':');
    html += span(
        'path', el('pathMode').value === 'full' ? path : basename,
    );
    html += span('dollar', '$');
    el('promptPreview').innerHTML = (
        html + ' <span class="cursor" aria-hidden="true"></span>'
    );
    el('output').textContent = generate();
};
const boldGroups = {
    venv: ['venv'],
    identity: ['user', 'at', 'host', 'colon'],
    directory: ['path', 'dollar'],
};
const renderBoldOptions = () => {
    document.querySelectorAll('[data-bold-group]').forEach(input => {
        const keys = boldGroups[input.dataset.boldGroup];
        input.checked = keys.every(key => state.bold[key]);
        input.onchange = () => {
            keys.forEach(key => state.bold[key] = input.checked);
            renderOutput();
        };
    });
};
const renderPresets = () => {
    el('presets').innerHTML = presets.map(p => (
        `<button type="button" class="preset${
            state.preset === p.name ? ' active' : ''
        }" data-preset="${escapeHtml(p.name)}" `
        + `aria-pressed="${state.preset === p.name}">`
        + `<span>${escapeHtml(p.name)}</span><span class="dots">`
        + [p.hex[0], p.hex[1], p.hex[3], p.hex[5]]
            .map(c => `<span style="background:${c}"></span>`)
            .join('')
        + '</span></button>'
    )).join('');

    el('presets').querySelectorAll('[data-preset]').forEach(
        button => button.addEventListener('click', () => {
            const preset = presets.find(
                p => p.name === button.dataset.preset,
            );
            closePicker();
            state.colors = Object.fromEntries(
                segments.map((s, i) => [s.key, preset.hex[i]]),
            );
            state.preset = preset.name;
            renderPresets();
            renderColors();
            renderOutput();
        }),
    );
};
const syncColorInputs = (key, force = false) => {
    const root = el('colorRows');
    const swatch = root.querySelector(`[data-picker="${key}"]`);

    if (swatch) {
        swatch.style.backgroundColor = state.colors[key];
    }

    const hex = root.querySelector(`[data-input="${key}"]`);

    if (hex && (force || hex !== document.activeElement)) {
        hex.value = state.colors[key];
    }

    root.querySelectorAll(`[data-rgb="${key}"]`).forEach(input => {
        if (force || input !== document.activeElement) {
            input.value = toRgb(state.colors[key])[
                Number(input.dataset.channel)
            ];
        }
    });
};
const setColor = (key, hex, updateHsv = true) => {
    state.colors[key] = hex;
    state.preset = '';
    renderPresets();
    syncColorInputs(key, !updateHsv);
    renderOutput();

    if (picker.key === key) {
        if (updateHsv) {
            const [h, s, v] = rgbToHsv(toRgb(hex));

            if (s > 0) {
                picker.h = h;
            }

            picker.s = s;
            picker.v = v;
        }

        updatePicker(!updateHsv);
    }
};
const renderColors = () => {
    el('colorRows').innerHTML = segments.map(s => {
        const rgb = toRgb(state.colors[s.key]);
        const entry = state.mode === 'hex'
            ? (
                `<input class="hex-field" data-input="${s.key}" `
                + `aria-label="${escapeHtml(s.label)} HEX colour" `
                + `value="${state.colors[s.key]}" maxlength="7" `
                + 'spellcheck="false">'
            )
            : (
                '<div class="rgb-fields">'
                + rgb.map((n, i) => (
                    '<div class="rgb-wrap">'
                    + `<small>${['R', 'G', 'B'][i]}</small>`
                    + '<input class="rgb-field" type="number" '
                    + 'min="0" max="255" step="1" '
                    + `data-rgb="${s.key}" data-channel="${i}" `
                    + `aria-label="${escapeHtml(s.label)} ${
                        ['red', 'green', 'blue'][i]
                    }" value="${n}"></div>`
                )).join('')
                + '</div>'
            );

        return (
            '<div class="color-row"><div class="color-id">'
            + '<button type="button" class="color-picker" '
            + `data-picker="${s.key}" `
            + `aria-label="Open ${escapeHtml(s.label)} `
            + 'gradient picker" '
            + 'aria-haspopup="dialog" '
            + `style="background-color:${state.colors[s.key]}">`
            + '</button>'
            + `<span class="color-label">${escapeHtml(s.label)}`
            + `<small>${escapeHtml(s.symbol)}</small></span></div>`
            + `<div class="color-edit">${entry}</div></div>`
        );
    }).join('');

    el('colorRows').querySelectorAll('[data-picker]').forEach(
        button => button.addEventListener('click', () => {
            if (picker.key === button.dataset.picker) {
                closePicker();
            } else {
                openPicker(button.dataset.picker);
            }
        }),
    );
    el('colorRows').querySelectorAll('[data-input]').forEach(input => {
        input.addEventListener('input', () => {
            const hex = normalizeHex(input.value);

            if (hex) {
                setColor(input.dataset.input, hex);
            }
        });
        input.addEventListener('blur', () => {
            input.value = state.colors[input.dataset.input];
        });
    });
    el('colorRows').querySelectorAll('[data-rgb]').forEach(input => {
        input.addEventListener('input', () => {
            if (input.value.trim() === '') return;

            const key = input.dataset.rgb;
            const rgb = toRgb(state.colors[key]);
            rgb[Number(input.dataset.channel)] = clamp(
                Math.round(Number(input.value) || 0), 0, 255,
            );
            setColor(key, fromRgb(rgb));
        });
        input.addEventListener('blur', () => {
            input.value = toRgb(state.colors[input.dataset.rgb])[
                Number(input.dataset.channel)
            ];
        });
    });
};

const updatePicker = (force = false) => {
    if (!picker.key) return;

    el('svArea').style.backgroundColor = `hsl(${picker.h} 100% 50%)`;
    el('svHandle').style.left = `${picker.s * 100}%`;
    el('svHandle').style.top = `${(1 - picker.v) * 100}%`;
    el('hueHandle').style.top = `${picker.h / 360 * 100}%`;
    el('hueArea').setAttribute(
        'aria-valuenow', String(Math.round(picker.h)),
    );

    const hex = state.colors[picker.key];
    el('pickerCurrent').style.backgroundColor = hex;

    if (force || document.activeElement !== el('pickerHex')) {
        el('pickerHex').value = hex;
    }

    toRgb(hex).forEach((n, i) => {
        const input = el(['pickerR', 'pickerG', 'pickerB'][i]);

        if (force || document.activeElement !== input) {
            input.value = n;
        }
    });
};
const positionPicker = () => {
    if (!picker.key) return;

    const anchor = el('colorRows').querySelector(
        `[data-picker="${picker.key}"]`,
    );

    if (!anchor) return;

    const box = el('pickerPanel'), r = anchor.getBoundingClientRect();
    const left = clamp(
        r.left, 12,
        Math.max(12, window.innerWidth - box.offsetWidth - 12),
    );
    const below = r.bottom + 10,
        above = r.top - box.offsetHeight - 10;
    const top = below + box.offsetHeight + 12 <= window.innerHeight
        ? below
        : above >= 12
            ? above
            : clamp(
                r.top, 12,
                Math.max(
                    12, window.innerHeight - box.offsetHeight - 12,
                ),
            );
    box.style.left = `${left}px`;
    box.style.top = `${top}px`;
};
const openPicker = key => {
    picker.key = key;
    const [h, s, v] = rgbToHsv(toRgb(state.colors[key]));
    picker.h = h;
    picker.s = s;
    picker.v = v;
    el('pickerName').textContent = segments.find(
        s => s.key === key,
    ).label;
    el('pickerPanel').hidden = false;
    updatePicker();
    positionPicker();
};
const closePicker = () => {
    picker.key = null;
    el('pickerPanel').hidden = true;
};
const applyPicker = () => setColor(
    picker.key,
    fromRgb(hsvToRgb(picker.h, picker.s, picker.v)),
    false,
);
const bindGradient = (element, kind) => {
    const adjust = event => {
        if (!picker.key) return;

        const rect = element.getBoundingClientRect();

        if (kind === 'sv') {
            picker.s = clamp(
                (event.clientX - rect.left) / rect.width, 0, 1,
            );
            picker.v = 1 - clamp(
                (event.clientY - rect.top) / rect.height, 0, 1,
            );
        } else {
            picker.h = clamp(
                (event.clientY - rect.top) / rect.height, 0, 1,
            ) * 359.999;
        }

        applyPicker();
    };
    element.addEventListener('pointerdown', event => {
        if (event.button !== 0 && event.pointerType === 'mouse') {
            return;
        }

        event.preventDefault();
        element.setPointerCapture(event.pointerId);
        adjust(event);
    });
    element.addEventListener('pointermove', event => {
        if (element.hasPointerCapture(event.pointerId)) {
            adjust(event);
        }
    });
    element.addEventListener('keydown', event => {
        const delta = event.shiftKey ? .1 : .01;

        if (kind === 'sv') {
            if (event.key === 'ArrowLeft') {
                picker.s = clamp(picker.s - delta, 0, 1);
            } else if (event.key === 'ArrowRight') {
                picker.s = clamp(picker.s + delta, 0, 1);
            } else if (event.key === 'ArrowUp') {
                picker.v = clamp(picker.v + delta, 0, 1);
            } else if (event.key === 'ArrowDown') {
                picker.v = clamp(picker.v - delta, 0, 1);
            } else {
                return;
            }
        } else {
            const step = event.shiftKey ? 10 : 1;

            if (event.key === 'ArrowUp') {
                picker.h = (picker.h - step + 360) % 360;
            } else if (event.key === 'ArrowDown') {
                picker.h = (picker.h + step) % 360;
            } else if (event.key === 'Home') {
                picker.h = 0;
            } else if (event.key === 'End') {
                picker.h = 359;
            } else {
                return;
            }
        }

        event.preventDefault();
        applyPicker();
    });
};

bindGradient(el('svArea'), 'sv');
bindGradient(el('hueArea'), 'hue');
el('pickerClose').addEventListener('click', closePicker);
document.addEventListener('pointerdown', event => {
    if (
        picker.key
        && !el('pickerPanel').contains(event.target)
        && !event.target.closest('[data-picker]')
    ) {
        closePicker();
    }
});
document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && picker.key) {
        closePicker();
        event.preventDefault();
    }
});
window.addEventListener('resize', positionPicker);
window.addEventListener('scroll', positionPicker, true);
el('pickerHex').addEventListener('input', event => {
    const hex = normalizeHex(event.target.value);

    if (hex && picker.key) {
        setColor(picker.key, hex);
    }
});
el('pickerHex').addEventListener('blur', () => {
    if (picker.key) {
        el('pickerHex').value = state.colors[picker.key];
    }
});
['pickerR', 'pickerG', 'pickerB'].forEach((id, i) => {
    const input = el(id);
    input.addEventListener('input', () => {
        if (!picker.key || input.value.trim() === '') return;

        const rgb = toRgb(state.colors[picker.key]);
        rgb[i] = clamp(Math.round(Number(input.value) || 0), 0, 255);
        setColor(picker.key, fromRgb(rgb));
    });
    input.addEventListener('blur', () => {
        if (picker.key) {
            input.value = toRgb(state.colors[picker.key])[i];
        }
    });
});

const setMode = mode => {
    closePicker();
    state.mode = mode;
    el('hexMode').classList.toggle('active', mode === 'hex');
    el('rgbMode').classList.toggle('active', mode === 'rgb');
    el('hexMode').setAttribute('aria-pressed', mode === 'hex');
    el('rgbMode').setAttribute('aria-pressed', mode === 'rgb');
    renderColors();
};
const setInstallMode = mode => {
    const linux = mode === 'linux';
    el('macOSMode').classList.toggle('active', !linux);
    el('linuxMode').classList.toggle('active', linux);
    el('macOSMode').setAttribute('aria-pressed', String(!linux));
    el('linuxMode').setAttribute('aria-pressed', String(linux));

    const file = linux ? '~/.bashrc' : '~/.bash_profile';
    el('editCommand').textContent = `nano ${file}`;
    el('reloadCommand').textContent = `source ${file}`;
};
el('macOSMode').addEventListener(
    'click', () => setInstallMode('macos'),
);
el('linuxMode').addEventListener(
    'click', () => setInstallMode('linux'),
);
el('hexMode').addEventListener('click', () => setMode('hex'));
el('rgbMode').addEventListener('click', () => setMode('rgb'));
[
    'pathMode', 'venvMode', 'previewUser', 'previewHost',
    'previewPath', 'previewVenv', 'activeVenv', 'venvSpacing',
].forEach(id => el(id).addEventListener('input', renderOutput));
el('reset').addEventListener('click', () => {
    closePicker();
    state.colors = { ...initial };
    state.bold = defaultBold();
    state.preset = presets[0].name;
    el('pathMode').value = 'full';
    el('venvMode').value = 'yes';
    el('previewUser').value = 'username';
    el('previewHost').value = 'hostname';
    el('previewPath').value = '~/projects/repository';
    el('previewVenv').value = '.venv';
    el('activeVenv').checked = true;
    el('venvSpacing').checked = true;
    setMode('hex');
    renderPresets();
    renderBoldOptions();
    renderOutput();
});

const feedback = message => {
    el('status').textContent = message;
};
const copyText = async text => {
    try {
        await navigator.clipboard.writeText(text);

        return true;
    } catch {
        const temp = document.createElement('textarea');
        temp.value = text;
        temp.style.position = 'fixed';
        temp.style.opacity = '0';
        document.body.append(temp);
        temp.select();
        const success = document.execCommand('copy');
        temp.remove();

        return success;
    }
};
el('copy').addEventListener('click', async () => feedback(
    await copyText(generate())
        ? 'Configuration copied to clipboard.'
        : 'Copy unavailable. Select the code manually.',
));
document.querySelectorAll('[data-copy-command]').forEach(button => {
    const original = button.innerHTML;
    button.addEventListener('click', async () => {
        if (!await copyText(
            el(button.dataset.copyCommand).textContent,
        )) {
            return;
        }

        button.innerHTML = (
            '<svg viewBox="0 0 24 24" aria-hidden="true">'
            + '<path d="m5 12 4 4L19 6"></path></svg>'
        );
        button.classList.add('copied');
        button.title = 'Copied';
        clearTimeout(button.copyFeedbackTimer);
        button.copyFeedbackTimer = setTimeout(() => {
            button.innerHTML = original;
            button.classList.remove('copied');
            button.title = 'Copy command';
        }, 1300);
    });
});
el('download').addEventListener('click', () => {
    const blob = new Blob(
        [generate() + '\n'], { type: 'text/x-shellscript' },
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'mi77-prompt.sh';
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 500);
    feedback('Downloaded mi77-prompt.sh.');
});

renderPresets();
renderColors();
renderBoldOptions();
renderOutput();
