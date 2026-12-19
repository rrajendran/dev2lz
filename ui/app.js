'use strict';
const inv = (cmd, args) => window.__TAURI__.core.invoke(cmd, args);
const $ = (id) => document.getElementById(id);
const S = { tools: [], cats: [], themes: [], problems: [], favorites: [], recents: [], theme: 'system', tool: null, cat: null, view: 'tool', collapsed: new Set(), saveTimer: null, lastRender: null };

const E = {};
const LANGS = ['json', 'yaml', 'xml', 'sql', 'html', 'markdown'];
function setupEditors() {
  E.input = CM.createEditor({ parent: $('input'), placeholder: 'Paste or type here…', onChange: () => { schedSave(); clearTimeout(bind.t); bind.t = setTimeout(run, 250); } });
  E.output = CM.createEditor({ parent: $('output'), readOnly: true, placeholder: 'Result appears here' });
}
function setLangs(t) {
  const out = t.id.includes('-to-') ? t.id.split('-to-')[1] : t.mode;
  E.input.setLang(t.id === 'mermaid-diagram' ? '' : t.mode);
  E.output.setLang(t.id === 'mermaid-diagram' ? '' : LANGS.includes(out) ? out : '');
}
const esc = (s) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function toast(msg) { const t = $('toast'); t.textContent = msg; t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => (t.hidden = true), 1600); }

/* ---------- themes ---------- */
const dark = window.matchMedia('(prefers-color-scheme: dark)');
function pickTheme() {
  if (S.theme !== 'system') { const t = S.themes.find((x) => x.id === S.theme); if (t) return t; }
  return S.themes.find((x) => x.id === (dark.matches ? 'glass-dark' : 'glass-light')) || S.themes.find((x) => x.kind === (dark.matches ? 'dark' : 'light')) || S.themes[0];
}
function applyTheme() {
  const t = pickTheme(); if (!t) return;
  const root = document.documentElement.style;
  for (const [k, v] of Object.entries(t.css)) root.setProperty(k.startsWith('--') ? k : '--' + k, v);
  document.body.classList.toggle('dark', t.kind === 'dark');
  renderSwatches();
}
dark.addEventListener('change', () => S.theme === 'system' && applyTheme());
function renderSwatches() {
  const cur = pickTheme(); const box = $('swatches'); box.innerHTML = '';
  const mk = (id, name, sub, bg) => {
    const b = document.createElement('button'); b.className = 'swatch' + (S.theme === id ? ' on' : '');
    b.innerHTML = `<div class="dots" style="background:${bg}"></div><b>${esc(name)}</b><span>${esc(sub)}</span>`;
    b.onclick = async () => { S.theme = id; await inv('set_theme', { id }); applyTheme(); };
    box.appendChild(b);
  };
  mk('system', 'System', cur ? 'Follows OS: ' + cur.name : '', 'linear-gradient(90deg,#dfe8ff 50%,#1a1d33 50%)');
  for (const t of S.themes) {
    const c = t.colors.backdrop; mk(t.id, t.name, (t.builtin ? 'Built-in' : 'Custom') + (t.author ? ' · ' + t.author : ''), `linear-gradient(135deg,${c.join(',')})`);
  }
}
function renderProblems() {
  $('problems').innerHTML = S.problems.map((p) => `<div class="problem"><b>${esc(p.file)}</b><br>${p.errors.map(esc).join('<br>')}</div>`).join('');
}
async function reloadThemes() { const r = await inv('reload_themes'); S.themes = r.themes; S.problems = r.problems; applyTheme(); renderProblems(); }

/* ---------- navigation ---------- */
function groups() {
  const g = [];
  if (S.favorites.length) g.push({ id: '__fav', name: '★ Favourites', tools: S.favorites.map(toolById).filter(Boolean) });
  if (S.recents.length) g.push({ id: '__rec', name: 'Recent', tools: S.recents.map((r) => toolById(r.tool_id)).filter(Boolean).slice(0, 5) });
  for (const c of S.cats) { const tools = S.tools.filter((t) => t.category === c.id); if (tools.length) g.push({ id: c.id, name: c.name, tools }); }
  return g;
}
function renderMenu() {
  const nav = $('menu'); const keep = nav.scrollTop; nav.innerHTML = '';
  for (const g of groups()) {
    const shut = S.collapsed.has(g.id);
    const head = document.createElement('button'); head.className = 'menu-group' + (shut ? ' shut' : '');
    head.innerHTML = `<span>${esc(g.name)}</span><i class="caret"></i>`;
    head.onclick = () => { shut ? S.collapsed.delete(g.id) : S.collapsed.add(g.id); renderMenu(); };
    nav.appendChild(head);
    if (shut) continue;
    for (const t of g.tools) {
      const b = document.createElement('button'); b.className = 'menu-item' + (S.view === 'tool' && S.tool && S.tool.id === t.id && g.id[0] !== '_' ? ' on' : '');
      b.textContent = t.name; b.title = t.description; b.onclick = () => selectTool(t.id); nav.appendChild(b);
    }
  }
  nav.scrollTop = keep;
  $('nav-settings').classList.toggle('on', S.view === 'settings');
}
function setSide(collapsed) {
  document.body.classList.toggle('side-collapsed', collapsed);
  const b = $('side-toggle'); b.textContent = collapsed ? '›' : '‹'; b.setAttribute('aria-expanded', String(!collapsed));
  b.title = (collapsed ? 'Expand' : 'Collapse') + ' menu (Ctrl/Cmd+B)';
  try { localStorage.setItem('side-collapsed', collapsed ? '1' : '0'); } catch (_) {}
}
function showView(v) {
  S.view = v; $('page-tool').hidden = v !== 'tool'; $('page-settings').hidden = v !== 'settings'; renderMenu();
}
const toolById = (id) => S.tools.find((t) => t.id === id);

/* ---------- tool view ---------- */
function paramValues() {
  const o = {};
  for (const p of S.tool.params) {
    const el = document.querySelector(`[data-param="${p.name}"]`); if (!el) continue;
    o[p.name] = p.kind === 'bool' ? el.checked : p.kind === 'number' ? Number(el.value) : el.value;
  }
  return o;
}
const OPT_LABELS = { '  ': '2 spaces', '    ': '4 spaces', '\t': 'Tab' };
const optLabel = (o) => OPT_LABELS[o] || o;
function renderOptions(saved) {
  const box = $('options'); box.innerHTML = '';
  box.hidden = !S.tool.params.length;
  for (const p of S.tool.params) {
    const v = saved && p.name in saved ? saved[p.name] : p.default;
    const l = document.createElement('label'); let c;
    if (p.kind === 'bool') { c = document.createElement('input'); c.type = 'checkbox'; c.checked = !!v; }
    else if (p.kind === 'select') { c = document.createElement('select'); for (const o of p.options) { const e = document.createElement('option'); e.value = o; e.textContent = optLabel(o); c.appendChild(e); } c.value = v; }
    else { c = document.createElement('input'); c.type = p.kind === 'number' ? 'number' : 'text'; c.value = v; if (p.min != null) c.min = p.min; if (p.max != null) c.max = p.max; }
    c.dataset.param = p.name; c.addEventListener('change', () => { schedSave(); if (S.tool.params.length) run(); });
    l.append(c, document.createTextNode(p.label)); if (p.kind === 'bool') l.prepend(c);
    box.appendChild(l);
  }
}
async function selectTool(id, opts = {}) {
  await flushSave();
  const t = toolById(id); if (!t) return;
  S.tool = t; S.cat = t.category; setLangs(t);
  $('tool-name').textContent = t.name; $('tool-desc').textContent = t.description;
  $('fav-btn').textContent = S.favorites.includes(id) ? '★' : '☆';
  const ed = await inv('get_editor', { id });
  renderOptions(ed && ed.params);
  E.input.value = ed ? ed.input : ''; showResult(null);
  showView('tool');
  document.body.classList.toggle('no-input', !!t.no_input);
  inv('set_last_tool', { id }); S.recents = await inv('add_recent', { id }); renderMenu();
  if (E.input.value || t.no_input) run();
  if (!t.no_input) E.input.focus();
}
function showResult(r, error) {
  $('error').hidden = !error; $('error').textContent = error || '';
  E.output.value = r ? r.output : '';
  const pv = $('preview'), exp = $('expand-btn'); S.lastRender = null;
  const kind = S.tool && S.tool.preview;
  const has = r && !error && kind !== 'none' && (r.rendered || kind === 'mermaid');
  pv.hidden = exp.hidden = !has; pv.innerHTML = '';
  if (has) { S.lastRender = r; drawPreview(pv, r); }
}
let mmId = 0;
async function drawPreview(el, r) {
  if (S.tool.preview === 'markdown') { el.innerHTML = r.rendered; el.querySelectorAll('pre.mermaid').forEach(drawMermaid); }
  else drawMermaid(Object.assign(el, { textContent: r.output }));
}
async function drawMermaid(el) {
  if (!window.mermaid) return;
  try {
    const dk = document.body.classList.contains('dark');
    window.mermaid.initialize({ startOnLoad: false, securityLevel: 'strict', theme: dk ? 'dark' : 'default' });
    const { svg } = await window.mermaid.render('mm' + ++mmId, el.textContent);
    el.innerHTML = svg;
  } catch (e) { el.innerHTML = `<div class="error">${esc(String(e.message || e))}</div>`; }
}
async function run() {
  if (!S.tool) return;
  try { showResult(await inv('run_tool', { id: S.tool.id, text: E.input.value, params: paramValues() })); }
  catch (e) { showResult(null, String(e)); }
  schedSave();
}
function schedSave() { clearTimeout(S.saveTimer); S.saveTimer = setTimeout(flushSave, 500); }
async function flushSave() {
  clearTimeout(S.saveTimer); if (!S.tool) return;
  await inv('save_editor', { id: S.tool.id, input: E.input.value, params: paramValues() });
}

/* ---------- overlays ---------- */
const open = (id) => ($(id).hidden = false), close = (id) => ($(id).hidden = true);
let palSel = 0, palItems = [];
function renderPalette() {
  const q = $('palette-input').value.trim().toLowerCase();
  palItems = S.tools.filter((t) => !q || (t.name + ' ' + t.description + ' ' + t.id).toLowerCase().includes(q)).slice(0, 40);
  palSel = Math.min(palSel, Math.max(0, palItems.length - 1));
  $('palette-list').innerHTML = palItems.map((t, i) => `<li class="${i === palSel ? 'on' : ''}" data-i="${i}"><span>${esc(t.name)}</span><small>${esc((S.cats.find((c) => c.id === t.category) || {}).name || '')}</small></li>`).join('');
}
function openPalette() { $('palette-input').value = ''; palSel = 0; renderPalette(); open('palette'); $('palette-input').focus(); }
function pick(i) { const t = palItems[i]; if (t) { close('palette'); selectTool(t.id); } }

/* ---------- events ---------- */
function bind() {
  $('run-btn').onclick = run;
  
  $('clear-btn').onclick = () => { E.input.value = ''; showResult(null); schedSave(); };
  $('copy-btn').onclick = async () => { await navigator.clipboard.writeText(E.output.value); toast('Copied'); };
  $('swap-btn').onclick = () => { E.input.value = E.output.value; run(); };
  $('fav-btn').onclick = async () => { S.favorites = await inv('toggle_favorite', { id: S.tool.id }); $('fav-btn').textContent = S.favorites.includes(S.tool.id) ? '★' : '☆'; renderMenu(); };
  $('open-btn').onclick = async () => { try { const f = await inv('open_text_file'); if (f) { E.input.value = f.text; run(); toast('Opened ' + f.name); } } catch (e) { toast(String(e)); } };
  $('save-btn').onclick = async () => { try { const p = await inv('save_text_file', { suggested: S.tool.id + '.txt', text: E.output.value }); if (p) toast('Saved'); } catch (e) { toast(String(e)); } };
  $('expand-btn').onclick = () => { open('expand'); drawPreview($('expand-body'), S.lastRender); };
  $('expand-close').onclick = () => close('expand');
  $('palette-btn').onclick = openPalette;
  $('side-toggle').onclick = () => setSide(!document.body.classList.contains('side-collapsed'));
  $('nav-settings').onclick = () => showView('settings');
  $('themes-open').onclick = () => inv('open_themes_dir').catch((e) => toast(String(e)));
  $('themes-reload').onclick = async () => { await reloadThemes(); toast('Themes reloaded'); };
  document.querySelectorAll('[data-clear]').forEach((b) => (b.onclick = async () => { await inv('clear_store', { what: b.dataset.clear }); const bs = await inv('bootstrap'); S.favorites = bs.favorites; S.recents = bs.recents; renderMenu(); toast('Cleared'); }));
  document.querySelectorAll('.overlay').forEach((o) => o.addEventListener('mousedown', (e) => e.target === o && (o.hidden = true)));
  $('palette-input').addEventListener('input', () => { palSel = 0; renderPalette(); });
  $('palette-input').addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') { palSel = Math.min(palSel + 1, palItems.length - 1); renderPalette(); e.preventDefault(); }
    else if (e.key === 'ArrowUp') { palSel = Math.max(palSel - 1, 0); renderPalette(); e.preventDefault(); }
    else if (e.key === 'Enter') pick(palSel);
  });
  $('palette-list').addEventListener('click', (e) => { const li = e.target.closest('li'); if (li) pick(+li.dataset.i); });
  window.addEventListener('keydown', (e) => {
    const m = e.metaKey || e.ctrlKey;
    if (e.key === 'Escape') document.querySelectorAll('.overlay').forEach((o) => (o.hidden = true));
    else if (m && e.key === 'Enter') { run(); e.preventDefault(); }
    else if (m && e.key.toLowerCase() === 'k') { openPalette(); e.preventDefault(); }
    else if (m && e.key === ',') { $('nav-settings').click(); e.preventDefault(); }
    else if (m && e.key.toLowerCase() === 'b') { $('side-toggle').click(); e.preventDefault(); }
    else if (m && e.key.toLowerCase() === 'o') { $('open-btn').click(); e.preventDefault(); }
    else if (m && e.key.toLowerCase() === 's') { $('save-btn').click(); e.preventDefault(); }
  });
  window.addEventListener('beforeunload', flushSave);
}

/* ---------- updates (opt-in; the only network use) ---------- */
let pendingUpdate = null;
async function checkUpdates({ auto = false } = {}) {
  const st = $('upd-status'); st.textContent = 'Checking…'; $('upd-install').hidden = true;
  try {
    const u = await inv('check_update');
    if (!u) { st.textContent = 'You are on the latest version.'; return; }
    pendingUpdate = u; st.textContent = `Version ${u.version} is available (you have ${u.current}).`;
    if (auto) return installUpdate();
    $('upd-install').hidden = false;
  } catch (e) { st.textContent = /valid release JSON|404/i.test(String(e)) ? 'No published release found yet, so there is nothing to update to.' : 'Update check failed: ' + e; }
}
async function installUpdate() {
  $('upd-status').textContent = 'Downloading and installing…'; $('upd-install').disabled = true;
  try { await inv('install_update'); } catch (e) { $('upd-status').textContent = 'Install failed: ' + e; $('upd-install').disabled = false; }
}
function bindUpdates() {
  $('upd-check').onclick = () => checkUpdates();
  $('upd-install').onclick = installUpdate;
  const a = $('upd-auto'); a.checked = localStorage.getItem('auto-update') === '1';
  a.onchange = () => localStorage.setItem('auto-update', a.checked ? '1' : '0');
  if (a.checked) checkUpdates({ auto: true });
}

(async function init() {
  const b = await inv('bootstrap');
  Object.assign(S, { tools: b.tools, cats: b.categories, favorites: b.favorites, recents: b.recents, theme: b.theme, themes: b.themes.themes, problems: b.themes.problems });
  document.body.classList.add(b.platform === 'macos' ? 'mac' : b.platform);
  if (b.platform === 'macos' || b.platform === 'windows') document.body.classList.add('native-blur');
  if (b.platform !== 'macos') $('palette-btn').querySelector('kbd').textContent = 'Ctrl K';
  $('themes-dir').textContent = b.themes_dir;
  try { setSide(localStorage.getItem('side-collapsed') === '1'); } catch (_) {}
  setupEditors(); bind(); bindUpdates(); applyTheme(); renderProblems(); renderMenu();
  const first = b.last_tool && toolById(b.last_tool) ? b.last_tool : S.tools[0].id;
  await selectTool(first);
})().catch((e) => { document.body.textContent = 'Failed to start: ' + e; });
