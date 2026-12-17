const deepClone = o => JSON.parse(JSON.stringify(o));
const { workbench, syntax, fallback } = JSON.parse(document.getElementById('studio-data').textContent);
const palette = { workbench, syntax, fallback };
const presets = [{ name: 'MI77-Palette', data: palette }];
let state = deepClone(palette), group = 'syntax', active = 'MI77-Palette', editorFile = 'python';
const el = id => document.getElementById(id);
const fieldLabel = k => ({ 'editor.background': 'Editor background', 'sideBar.background': 'Explorer background', 'activityBar.background': 'Activity bar', 'panel.background': 'Bottom panel', 'terminal.background': 'Terminal background', 'titleBar.activeBackground': 'Title bar', 'statusBar.background': 'Status bar', 'editor.foreground': 'Editor text', 'editorLineNumber.foreground': 'Line numbers', 'editorLineNumber.activeForeground': 'Active line number', 'editorCursor.foreground': 'Cursor', 'editor.selectionBackground': 'Selection', 'editor.lineHighlightBackground': 'Current line', 'class.typeHint:python': 'Class type hint', 'selfParameter': 'self parameter', 'clsParameter': 'cls parameter', 'variable.readonly': 'Readonly variable', '*.decorator': 'Decorator', member: 'Methods & members', property: 'Properties' })[k] || k.replace(/\b\w/g, c => c.toUpperCase());
function isHex(value) { return /^#[a-f0-9]{6}(?:[a-f0-9]{2})?$/i.test(value) }
function setVar(name, value) { el('vscode').style.setProperty(name, value) }
function liveColour(key, fallback = '#e6e6e6') { return state.syntax[key] || state.fallback[key] || fallback }
function highlightJsonLine(line, escapeHtml) {
    return line
        .split(/("(?:\\.|[^"\\])*")/g)
        .map((part, index, parts) => {
            const text = escapeHtml(part);

            if (index % 2 === 0) {
                return text;
            }

            const property = /^\s*:/.test(parts[index + 1]);
            const role = property ? 'JSON Property Name' : 'Strings';

            return `<span data-json-token="${role}">${text}</span>`;
        })
        .join('');
}

function renderEditor() {
  const wb = state.workbench;
  [['--bg', wb['editor.background']], ['--side', wb['sideBar.background']], ['--activity', wb['activityBar.background']], ['--panel', wb['panel.background']], ['--terminal', wb['terminal.background']], ['--title', wb['titleBar.activeBackground']], ['--status', wb['statusBar.background']], ['--fg', wb['editor.foreground']], ['--line', wb['editorLineNumber.foreground']], ['--active-line', wb['editorLineNumber.activeForeground']], ['--selection', wb['editor.selectionBackground']], ['--highlight', wb['editor.lineHighlightBackground']], ['--cursor', wb['editorCursor.foreground']]].forEach(([k, v]) => setVar(k, v));
  const esc = text => String(text).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  const resolve = (type) => {
    if (type === 'importClass') return state.syntax.class || wb['editor.foreground'];
    if (type === 'string') return state.fallback.Strings || wb['editor.foreground'];
    if (type === 'comment') return state.fallback.Comments || wb['editor.foreground'];
    if (type === 'typehint') return state.syntax['class.typeHint:python'] || state.syntax.class || wb['editor.foreground'];
    if (type === 'decoratorAt') return state.fallback['Decorators'] || state.syntax['*.decorator'] || wb['editor.foreground'];
    return state.syntax[type] || wb['editor.foreground'];
  };
  const lines = JSON.parse(el('editor-sample').textContent);
  const generic = wb['editor.foreground'];
  const resolveMarkdown = (type) => {
    if (type === 'comment') return state.fallback.Comments || generic;
    if (type === 'keyword') return state.fallback.Keywords || generic;
    if (type === 'string') return state.fallback.Strings || generic;
    if (type === 'number') return state.fallback.Numbers || generic;
    if (type === 'decoratorAt' || type === '*.decorator') return state.fallback['Decorators'] || generic;
    if (type === 'selfParameter') return state.fallback['Class Attribute'] || generic;
    if (type === 'typehint') return state.fallback.Builtins || generic;
    if (type === 'importClass') return generic;
    if (type === 'class') return state.fallback.Class || generic;
    if (type === 'function' || type === 'member') return state.fallback['Function calls'] || generic;
    if (type === 'namespace') return generic;
    if (type === 'markdownQuote') return state.fallback['Markdown Quotes'] || generic;
    return generic;
  };
  const markdownLines = [
    '<span data-md-token="markdownQuote">&gt; logic with serendipities.</span>',
    '',
    '<span class="fence">&#96;&#96;&#96;python</span>',
    ...lines.map(line => line.replace(/<span data-token="([^"]+)">([\s\S]*?)<\/span>/g, (match, type, text) => `<span data-md-token="${type}">${text}</span>`)),
    '<span class="fence">&#96;&#96;&#96;</span>'
  ];
  const inMarkdown = editorFile === 'markdown';
  const inSettings = editorFile === 'settings';
  const displayLines = inSettings
    ? generate().split('\n').map(line => highlightJsonLine(line, esc))
    : (inMarkdown ? markdownLines : lines);
  if (el('codeArea').dataset.initialized !== editorFile || inSettings) {
    el('codeArea').innerHTML = displayLines.map((line, i) => `<div class="code-line ${i === (inMarkdown ? 19 : 16) ? 'current' : ''}"><span class="line-num">${i + 1}</span><span class="line-code" contenteditable="true" spellcheck="false" aria-label="Editable ${inSettings ? 'JSON' : (inMarkdown ? 'Markdown' : 'Python')} sample line ${i + 1}">${line || ' '}</span></div>`).join('');
    el('codeArea').dataset.initialized = editorFile;
    if (!el('codeArea').dataset.eventsAttached) {
      el('codeArea').addEventListener('focusin', event => {
        const line = event.target.closest('.code-line');
        if (line) { el('codeArea').querySelectorAll('.current').forEach(node => node.classList.remove('current')); line.classList.add('current'); }
      });
      el('codeArea').dataset.eventsAttached = 'true';
    }
  }
  el('codeArea').querySelectorAll('[data-token]').forEach(node => { node.style.color = resolve(node.dataset.token) });
  el('codeArea').querySelectorAll('[data-md-token]').forEach(node => {
    node.style.color = resolveMarkdown(node.dataset.mdToken);
  });
  el('codeArea').querySelectorAll('[data-json-token]').forEach(node => {
    node.style.color = state.fallback[node.dataset.jsonToken] || generic;
  });
  el('codeArea').querySelectorAll('.fence').forEach(node => { node.style.color = generic });
}
const formatKey = k => state.syntax[k];
const fallbackScopes = {
    Comments: ['comment', 'punctuation.definition.comment'],
    Strings: [
        'string', 'string.quoted.single', 'string.quoted.double',
        'string.quoted.docstring',
    ],
    Docstrings: ['string.quoted.docstring'],
    Keywords: [
        'keyword', 'storage.type', 'storage.modifier',
        'keyword.control', 'keyword.other',
    ],
    Numbers: 'constant.numeric',
    Builtins: ['support.type.python'],
    Decorators: [
        'punctuation.definition.decorator.python',
        'meta.function.decorator.python',
        'meta.function.decorator.python support.type.python',
        'entity.name.function.decorator.python',
    ],
    'Function calls': [
        'support.function.builtin', 'meta.function-call.python',
        'entity.name.function.python',
    ],
    Namespace: ['entity.name.type.namespace'],
    Class: [
        'entity.name.type.class', 'entity.other.inherited-class.python',
    ],
    'Class Attribute': ['variable.language.special.self.python'],
    'Markdown Quotes': ['markup.quote.markdown'],
    'JSON Property Name': 'support.type.property-name.json',
};
function generate() {
  const colorRules = {}; Object.keys(state.syntax).forEach(k => { colorRules[k] = formatKey(k) });
  const textMateRules = Object.keys(state.fallback).map(k => ({ name: k, scope: fallbackScopes[k], settings: { foreground: state.fallback[k] } }));
  return JSON.stringify({ 'workbench.colorCustomizations': state.workbench, 'editor.semanticHighlighting.enabled': true, 'editor.semanticTokenColorCustomizations': { enabled: true, rules: colorRules }, 'editor.tokenColorCustomizations': { textMateRules } }, null, 2);
}
function renderOutput() { renderEditor(); el('jsonOutput').textContent = generate() }
function setEditorFile(file) {
  if (file !== editorFile) { editorFile = file; el('codeArea').scrollTop = 0; }
  document.querySelectorAll('[data-editor-file]').forEach(element => {
    const selected = element.dataset.editorFile === editorFile;
    element.classList.toggle('active', selected);
    if (element.tagName === 'BUTTON') element.setAttribute('aria-pressed', String(selected));
  });
  el('previewMode').textContent = editorFile === 'python' ? 'Python · VS Code' : editorFile === 'markdown' ? 'Markdown · Python fence' : 'JSON · Configuration';
  el('editorStatus').innerHTML = editorFile === 'python' ? 'Ln 8, Col 12 &nbsp; UTF-8 &nbsp; Python' : editorFile === 'markdown' ? 'Ln 20, Col 8 &nbsp; UTF-8 &nbsp; Markdown' : 'UTF-8 &nbsp; JSON';
  renderEditor();
}
function renderPresets() { el('presets').innerHTML = presets.map(p => { const cols = [p.data.syntax.keyword, p.data.syntax.function, p.data.syntax.class, p.data.fallback.Strings]; return `<button class="preset ${active === p.name ? 'active' : ''}" data-preset="${p.name}" aria-pressed="${active === p.name}">${p.name}<div class="dots">${cols.map(c => `<i style="background:${c}"></i>`).join('')}</div></button>` }).join(''); el('presets').querySelectorAll('[data-preset]').forEach(b => b.addEventListener('click', () => { const p = presets.find(p => p.name === b.dataset.preset); closePicker(); state = deepClone(p.data); active = p.name; renderPresets(); renderInputs(); renderOutput() })) }
function renderInputs() {
  const items = Object.entries(state[group]);
  el('count').textContent = `${items.length} colours`;
  el('colorList').innerHTML = items.map(([key, hex]) => {
    const encoded = encodeURIComponent(key);
    return `<div class="color-item"><div class="color-name">${fieldLabel(key)}<small>${key}</small></div><button type="button" class="color-input" data-colour="${encoded}" aria-label="Open ${fieldLabel(key)} gradient picker" aria-haspopup="dialog" style="background-color:${hex}"></button><input class="hex-input" data-hex="${encoded}" aria-label="${fieldLabel(key)} HEX" value="${hex}" maxlength="9" spellcheck="false"></div>`;
  }).join('');
  el('colorList').querySelectorAll('[data-colour]').forEach(button => button.addEventListener('click', () => {
    const key = decodeURIComponent(button.dataset.colour);
    if (picker.key === key && picker.group === group) closePicker();
    else openPicker(key);
  }));
  el('colorList').querySelectorAll('[data-hex]').forEach(input => {
    input.addEventListener('input', () => {
      if (isHex(input.value)) updateColour(decodeURIComponent(input.dataset.hex), input.value.toUpperCase());
    });
    input.addEventListener('blur', () => { input.value = state[group][decodeURIComponent(input.dataset.hex)]; });
  });
}
function updateColour(key, hex, updateHsv = true) {
  state[group][key] = hex;
  active = '';
  renderPresets();
  const name = encodeURIComponent(key);
  const input = el('colorList').querySelector(`[data-hex="${name}"]`);
  const swatch = el('colorList').querySelector(`[data-colour="${name}"]`);
  if (input && input !== document.activeElement) input.value = hex;
  if (swatch) swatch.style.backgroundColor = hex;

  if (group === 'fallback' && key === 'JSON Property Name'
      && editorFile !== 'settings') {
    setEditorFile('settings');
  }

  renderOutput();
  if (picker.key === key && picker.group === group) {
    if (updateHsv) {
      const [h, s, v] = rgbToHsv(toRgb(hex));
      if (s > 0) picker.h = h;
      picker.s = s;
      picker.v = v;
    }
    updatePicker(!updateHsv);
  }
}
const toRgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
const fromRgb = rgb => '#' + rgb.map(v => Math.min(255, Math.max(0, Number(v) || 0)).toString(16).padStart(2, '0')).join('').toUpperCase();
const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
const rgbToHsv = ([r, g, b]) => {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
  let h = 0;
  if (d !== 0) {
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h = (h * 60 + 360) % 360;
  }
  return [h, max === 0 ? 0 : d / max, max];
};
const hsvToRgb = (h, s, v) => {
  const c = v * s, x = c * (1 - Math.abs((h / 60) % 2 - 1)), m = v - c;
  let rgb;
  if (h < 60) rgb = [c, x, 0];
  else if (h < 120) rgb = [x, c, 0];
  else if (h < 180) rgb = [0, c, x];
  else if (h < 240) rgb = [0, x, c];
  else if (h < 300) rgb = [x, 0, c];
  else rgb = [c, 0, x];
  return rgb.map(n => Math.round((n + m) * 255));
};
const picker = { key: null, group: null, h: 0, s: 0, v: 0 };
const pickerColor = () => state[picker.group][picker.key];
function updatePicker(force = false) {
  if (!picker.key) return;
  el('svArea').style.backgroundColor = `hsl(${picker.h} 100% 50%)`;
  el('svHandle').style.left = `${picker.s * 100}%`;
  el('svHandle').style.top = `${(1 - picker.v) * 100}%`;
  el('hueHandle').style.top = `${picker.h / 360 * 100}%`;
  el('hueArea').setAttribute('aria-valuenow', String(Math.round(picker.h)));
  const hex = pickerColor();
  el('pickerCurrent').style.backgroundColor = hex;
  if (force || document.activeElement !== el('pickerHex')) el('pickerHex').value = hex;
  toRgb(hex).forEach((n, i) => {
    const input = el(['pickerR', 'pickerG', 'pickerB'][i]);
    if (force || document.activeElement !== input) input.value = n;
  });
}
function positionPicker() {
  if (!picker.key) return;
  const anchor = el('colorList').querySelector(`[data-colour="${encodeURIComponent(picker.key)}"]`);
  if (!anchor) return;
  const box = el('pickerPanel'), r = anchor.getBoundingClientRect();
  const left = clamp(r.left, 12, Math.max(12, window.innerWidth - box.offsetWidth - 12));
  const below = r.bottom + 10, above = r.top - box.offsetHeight - 10;
  const top = below + box.offsetHeight + 12 <= window.innerHeight ? below : above >= 12 ? above : clamp(r.top, 12, Math.max(12, window.innerHeight - box.offsetHeight - 12));
  box.style.left = `${left}px`;
  box.style.top = `${top}px`;
}
function openPicker(key) {
  picker.key = key;
  picker.group = group;
  const [h, s, v] = rgbToHsv(toRgb(pickerColor()));
  picker.h = h; picker.s = s; picker.v = v;
  el('pickerName').textContent = fieldLabel(key);
  el('pickerPanel').hidden = false;
  el('pickerHex').setAttribute('aria-label', `${fieldLabel(key)} HEX colour`);
  updatePicker(true);
  positionPicker();
}
function closePicker() { picker.key = null; picker.group = null; el('pickerPanel').hidden = true; }
function applyPicker() {
  if (!picker.key) return;
  const alpha = pickerColor().length === 9 ? pickerColor().slice(7) : '';
  updateColour(picker.key, fromRgb(hsvToRgb(picker.h, picker.s, picker.v)) + alpha, false);
}
function bindGradient(element, kind) {
  const adjust = event => {
    if (!picker.key) return;
    const rect = element.getBoundingClientRect();
    if (kind === 'sv') {
      picker.s = clamp((event.clientX - rect.left) / rect.width, 0, 1);
      picker.v = 1 - clamp((event.clientY - rect.top) / rect.height, 0, 1);
    } else picker.h = clamp((event.clientY - rect.top) / rect.height, 0, 1) * 359.999;
    applyPicker();
  };
  element.addEventListener('pointerdown', event => {
    if (event.button !== 0 && event.pointerType === 'mouse') return;
    event.preventDefault();
    element.setPointerCapture(event.pointerId);
    adjust(event);
  });
  element.addEventListener('pointermove', event => {
    if (element.hasPointerCapture(event.pointerId)) adjust(event);
  });
  element.addEventListener('keydown', event => {
    const delta = event.shiftKey ? 0.1 : 0.01;
    if (kind === 'sv') {
      if (event.key === 'ArrowLeft') picker.s = clamp(picker.s - delta, 0, 1);
      else if (event.key === 'ArrowRight') picker.s = clamp(picker.s + delta, 0, 1);
      else if (event.key === 'ArrowUp') picker.v = clamp(picker.v + delta, 0, 1);
      else if (event.key === 'ArrowDown') picker.v = clamp(picker.v - delta, 0, 1);
      else return;
    } else {
      const step = event.shiftKey ? 10 : 1;
      if (event.key === 'ArrowUp') picker.h = (picker.h - step + 360) % 360;
      else if (event.key === 'ArrowDown') picker.h = (picker.h + step) % 360;
      else if (event.key === 'Home') picker.h = 0;
      else if (event.key === 'End') picker.h = 359;
      else return;
    }
    event.preventDefault(); applyPicker();
  });
}
bindGradient(el('svArea'), 'sv');
bindGradient(el('hueArea'), 'hue');
el('pickerClose').addEventListener('click', closePicker);
document.addEventListener('pointerdown', event => {
  if (picker.key && !el('pickerPanel').contains(event.target) && !event.target.closest('[data-colour]')) closePicker();
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && picker.key) { closePicker(); event.preventDefault(); }
});
window.addEventListener('resize', positionPicker);
window.addEventListener('scroll', positionPicker, true);
el('pickerHex').addEventListener('input', event => {
  if (isHex(event.target.value) && picker.key) updateColour(picker.key, event.target.value.toUpperCase());
});
el('pickerHex').addEventListener('blur', () => { if (picker.key) el('pickerHex').value = pickerColor(); });
['pickerR', 'pickerG', 'pickerB'].forEach((id, i) => {
  const input = el(id);
  input.addEventListener('input', () => {
    if (!picker.key || input.value.trim() === '') return;
    const rgb = toRgb(pickerColor());
    rgb[i] = clamp(Math.round(Number(input.value) || 0), 0, 255);
    const alpha = pickerColor().length === 9 ? pickerColor().slice(7) : '';
    updateColour(picker.key, fromRgb(rgb) + alpha);
  });
  input.addEventListener('blur', () => { if (picker.key) input.value = toRgb(pickerColor())[i]; });
});
el('copySettingsCommand').addEventListener('click', async () => {
  const button = el('copySettingsCommand');
  const success = await copyText('Preferences: Open User Settings (JSON)');
  if (success) { button.textContent = '✓'; setTimeout(() => button.textContent = '▢', 1200) }
});
el('groups').querySelectorAll('[data-group]').forEach(b => b.addEventListener('click', () => { closePicker(); group = b.dataset.group; el('groups').querySelectorAll('button').forEach(x => x.classList.toggle('active', x === b)); renderInputs(); if (group === 'fallback') setEditorFile('markdown'); else if (group === 'syntax') setEditorFile('python'); else renderEditor() }));

async function copyText(value) { try { await navigator.clipboard.writeText(value); return true } catch { const t = document.createElement('textarea'); t.value = value; t.style.position = 'fixed'; t.style.opacity = '0'; document.body.append(t); t.select(); const ok = document.execCommand('copy'); t.remove(); return ok } }
el('copy').addEventListener('click', async () => { el('message').textContent = await copyText(generate()) ? 'Configuration copied.' : 'Copy unavailable; select the JSON above.' });
el('download').addEventListener('click', () => { const blob = new Blob([generate() + '\n'], { type: 'application/json' }), url = URL.createObjectURL(blob), a = document.createElement('a'); a.href = url; a.download = 'mi77-vscode-settings.json'; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000); el('message').textContent = 'Downloaded mi77-vscode-settings.json.' });
document.querySelectorAll('[data-editor-file]').forEach(element => {
  element.addEventListener('click', () => setEditorFile(element.dataset.editorFile));
  if (element.tagName !== 'BUTTON') element.addEventListener('keydown', event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); setEditorFile(element.dataset.editorFile) } });
});
renderPresets(); renderInputs(); setEditorFile('python'); renderOutput();
