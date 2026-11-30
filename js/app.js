import {
  computeSection, designation, DEFAULT_DENSITY, weightOfLength, lengthFromWeight,
  piecesFromWeight, areaRect, massPerMetre,
} from './calc.js?v=2';
import { defaultRadius, SOURCES, PROCESSES } from './radius-data.js?v=2';
import {
  toMm, fromMm, toM, fromM, toKg, fromKg, kgPerMToLbPerFt, fmt,
} from './units.js?v=2';
import { checkLift, validateChart, parseChartRows, STATUS } from './crane.js?v=2';
import { t, applyI18n } from './i18n.js?v=2';

const $ = (id) => document.getElementById(id);
const num = (id) => {
  const v = $(id).value.trim();
  return v === '' ? NaN : Number(v);
};

const state = {
  type: 'SHS',
  dimUnit: 'mm',
  lenUnit: 'm',
  wUnit: 'kg',
  radiusOverridden: false,
  cvMode: 'l2w',
  lastSection: null, // { spec, kgPerM, radius }
  lastTotalKg: NaN,
};

/* ---------------- helpers ---------------- */
function toast(msg) {
  const el = $('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => el.classList.remove('show'), 2200);
}

function kv(container, rows) {
  container.innerHTML = '';
  for (const [k, v, html] of rows) {
    const dt = document.createElement('dt');
    dt.textContent = k;
    const dd = document.createElement('dd');
    if (html) dd.innerHTML = v;
    else dd.textContent = v;
    container.append(dt, dd);
  }
}

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const badge = (rel) => `<span class="badge ${rel}">${esc(t('cr.rel.' + rel))}</span>`;
const dimDecimals = () => (state.dimUnit === 'in' ? 3 : 2);
const showErrors = (el, keys) => {
  el.textContent = [...new Set(keys)].map(t).join(' ');
};

/* ---------------- section input ---------------- */
function readSpecMm() {
  const u = state.dimUnit;
  const mm = (id) => toMm(num(id), u);
  const spec = { type: state.type, T: mm('T') };
  if (state.type === 'CHS') spec.D = mm('D');
  else {
    spec.B = mm('B');
    spec.H = state.type === 'SHS' ? spec.B : mm('H');
    spec.Ro = mm('Ro');
    spec.Ri = mm('Ri');
  }
  return spec;
}

function currentDefaultRadius() {
  const u = state.dimUnit;
  const T = toMm(num('T'), u);
  const B = toMm(num('B'), u);
  const H = state.type === 'SHS' ? B : toMm(num('H'), u);
  if (!(T > 0)) return null;
  return defaultRadius($('process').value, B, H, T);
}

function fillDefaultRadius() {
  const d = currentDefaultRadius();
  if (!d) return;
  const dec = dimDecimals();
  $('Ro').value = +fromMm(d.ro, state.dimUnit).toFixed(dec);
  $('Ri').value = +fromMm(d.ri, state.dimUnit).toFixed(dec);
  const T = toMm(num('T'), state.dimUnit);
  $('lockRi').checked = Math.abs(d.ri - (d.ro - T)) < 1e-6;
}

function setType(type) {
  state.type = type;
  document.querySelectorAll('#typeSeg button').forEach((b) =>
    b.setAttribute('aria-checked', String(b.dataset.type === type)),
  );
  document.querySelectorAll('.chs-only').forEach((el) => (el.hidden = type !== 'CHS'));
  document.querySelectorAll('.rect-only').forEach((el) => (el.hidden = type === 'CHS'));
  document.querySelectorAll('.rhs-only').forEach((el) => (el.hidden = type !== 'RHS'));
  if (!state.radiusOverridden) fillDefaultRadius();
  update();
}

function setDimUnit(newUnit) {
  const old = state.dimUnit;
  if (old === newUnit) return;
  const dec = newUnit === 'in' ? 3 : 2;
  for (const id of ['D', 'B', 'H', 'T', 'Ro', 'Ri']) {
    const v = num(id);
    if (Number.isFinite(v)) $(id).value = +fromMm(toMm(v, old), newUnit).toFixed(dec);
  }
  state.dimUnit = newUnit;
  update();
}

function setLenUnit(newUnit) {
  const old = state.lenUnit;
  for (const id of ['len', 'cvLen', 'cvPiece']) {
    const v = num(id);
    if (Number.isFinite(v)) $(id).value = +fromM(toM(v, old), newUnit).toFixed(4);
  }
  state.lenUnit = newUnit;
  update();
}

function setWUnit(newUnit) {
  const old = state.wUnit;
  const v = num('cvW');
  if (Number.isFinite(v)) $('cvW').value = +fromKg(toKg(v, old), newUnit).toFixed(4);
  state.wUnit = newUnit;
  update();
}

/* ---------------- cross-section drawing ---------------- */
function roundedRectPath(x, y, w, h, r) {
  r = Math.max(0, Math.min(r, w / 2, h / 2));
  if (r === 0) return `M${x},${y}h${w}v${h}h${-w}Z`;
  return `M${x + r},${y}h${w - 2 * r}a${r},${r} 0 0 1 ${r},${r}v${h - 2 * r}a${r},${r} 0 0 1 ${-r},${r}h${-(w - 2 * r)}a${r},${r} 0 0 1 ${-r},${-r}v${-(h - 2 * r)}a${r},${r} 0 0 1 ${r},${-r}Z`;
}

function drawSection(spec) {
  const svg = $('xsec');
  if (!spec || spec.type === 'CHS') { svg.innerHTML = ''; return; }
  const { B, H, T, Ro, Ri } = spec;
  const max = Math.max(B, H);
  const s = 150 / max;
  const w = B * s, h = H * s;
  const x = (200 - w) / 2, y = (190 - h) / 2;
  const ts = T * s;
  const outer = roundedRectPath(x, y, w, h, Ro * s);
  const inner = roundedRectPath(x + ts, y + ts, w - 2 * ts, h - 2 * ts, Ri * s);
  svg.innerHTML =
    `<path class="steel" d="${outer} ${inner}"/>` +
    `<text x="${x + w / 2}" y="${y + h + 14}" text-anchor="middle">B</text>` +
    `<text x="${x - 10}" y="${y + h / 2 + 4}" text-anchor="middle">H</text>` +
    `<text x="${x + Ro * s + 4}" y="${y + 12}">Ro</text>`;
}

/* ---------------- main update ---------------- */
function update() {
  // unit labels
  document.querySelectorAll('.u-dim').forEach((el) => (el.textContent = `(${state.dimUnit})`));
  document.querySelectorAll('.u-len').forEach((el) => (el.textContent = `(${state.lenUnit})`));
  document.querySelectorAll('.u-w').forEach((el) => (el.textContent = `(${state.wUnit})`));

  const density = num('density');
  const spec = readSpecMm();
  let res = null;
  let errs = [];
  try {
    res = computeSection(spec, density);
  } catch (e) {
    errs = e.errors || ['err.type'];
  }
  showErrors($('secErrors'), errs);

  // radius info
  const def = state.type !== 'CHS' ? currentDefaultRadius() : null;
  renderRadiusInfo(spec, def, density);
  drawSection(res ? spec : null);

  state.lastSection = res ? { spec, kgPerM: res.kgPerM, area: res.area, areaSharp: res.areaSharp, Ix: res.Ix, Iy: res.Iy, def, density } : null;
  renderWeight();
  renderConvert();
}

function renderRadiusInfo(spec, def, density) {
  const info = $('radiusInfo');
  if (state.type === 'CHS' || !def) { info.innerHTML = ''; return; }
  const u = state.dimUnit;
  const d = (mm) => `${fmt(fromMm(mm, u), dimDecimals())} ${u}`;
  const rows = [];
  const rel = state.radiusOverridden ? 'user' : def.reliability;
  rows.push([t('cr.reliability'), badge(rel), true]);
  if (state.radiusOverridden) {
    rows.push([t('cr.userNote'), `Ro = ${d(def.ro)}, Ri = ${d(def.ri)}`]);
  }
  rows.push([t('cr.rule'), def.ruleText]);
  if (def.manufacturerSource) {
    rows.push([t('cr.source'), def.manufacturerSource.title]);
  } else if (def.sourceId) {
    const src = SOURCES[def.sourceId];
    rows.push([t('cr.source'), `<a href="${esc(src.url)}" target="_blank" rel="noopener">${esc(src.title)}</a><br><small>${esc(src.note)}</small>`, true]);
  }
  if (def.rangeMin != null && def.rangeMax != null) {
    rows.push([t('cr.range'), `${def.rangeText} = ${d(def.rangeMin)} – ${d(def.rangeMax)}`]);
    const T = spec.T;
    if (T > 0 && spec.B > 0 && spec.H > 0 && density > 0) {
      const mAt = (ro) => massPerMetre(areaRect(spec.B, spec.H, T, ro, Math.max(ro - T, 0)), density);
      const heavy = mAt(def.rangeMin);
      const light = mAt(def.rangeMax);
      rows.push([t('cr.weightRange'), `${fmt(light, 2)} – ${fmt(heavy, 2)} kg/m (Ri = Ro − T)`]);
    }
  }
  kv(info, rows);
}

function radiusLines(sec) {
  if (sec.spec.type === 'CHS') return [];
  const u = state.dimUnit;
  const d = (mm) => `${fmt(fromMm(mm, u), dimDecimals())} ${u}`;
  const rel = state.radiusOverridden ? 'user' : sec.def?.reliability;
  let source = '';
  if (state.radiusOverridden) source = t('cr.rel.user');
  else if (sec.def?.manufacturerSource) source = `${t('cr.rel.manufacturer')} – ${sec.def.manufacturerSource.title}`;
  else if (sec.def?.sourceId) source = `${t('cr.rel.' + rel)} – ${SOURCES[sec.def.sourceId].title.split(' — ')[0]}`;
  return [
    ['Outer corner radius', `Ro = ${d(sec.spec.Ro)}`],
    ['Inner corner radius', `Ri = ${d(sec.spec.Ri)}`],
    ['Radius source', source],
  ];
}

/** Prominent Ix / Iy values in the result card (cm⁴). */
function renderInertiaHeadline(sec) {
  const ok = sec && Number.isFinite(sec.Ix) && Number.isFinite(sec.Iy);
  $('wIx').textContent = ok ? fmt(sec.Ix / 1e4, 1) : '—';
  $('wIy').textContent = ok ? fmt(sec.Iy / 1e4, 1) : '—';
}

/** Second moments of area, shown in cm⁴ (and in⁴ when dimensions are entered in inches). */
function inertiaLines(sec) {
  if (!Number.isFinite(sec.Ix) || !Number.isFinite(sec.Iy)) return [];
  const v = (mm4) => {
    let s = `${fmt(mm4 / 1e4, 1)} cm⁴`;
    if (state.dimUnit === 'in') s += ` (${fmt(mm4 / 25.4 ** 4, 3)} in⁴)`;
    return s;
  };
  if (sec.spec.type === 'CHS') return [[t('r.inertiaCHS'), v(sec.Ix)]];
  return [
    [t('r.inertiaX'), v(sec.Ix)],
    [t('r.inertiaY'), v(sec.Iy)],
  ];
}

function profileText(sec) {
  let p = designation(sec.spec);
  if (sec.spec.type !== 'CHS') p += ` (${PROCESSES[$('process').value].standard} – ${$('process').value === 'cold' ? 'cold-formed' : 'hot-finished'})`;
  return p;
}

/* ---------------- weight tab ---------------- */
function renderWeight() {
  const sec = state.lastSection;
  const L = toM(num('len'), state.lenUnit);
  const qty = num('qty');
  const errs = [];
  if (!(L > 0)) errs.push('err.length');
  if (!(qty > 0) || !Number.isInteger(qty)) errs.push('err.qty');
  showErrors($('wErrors'), errs);
  $('len').setAttribute('aria-invalid', String(!(L > 0)));

  renderInertiaHeadline(sec);
  if (!sec) {
    $('wKgM').textContent = '—';
    $('wTotal').textContent = '—';
    $('wDetails').innerHTML = '';
    state.lastTotalKg = NaN;
    return;
  }
  const piece = errs.length ? NaN : weightOfLength(sec.kgPerM, L);
  const total = errs.length ? NaN : piece * qty;
  state.lastTotalKg = total;
  $('wKgM').textContent = fmt(sec.kgPerM, 2);
  $('wTotal').textContent = fmt(total, 2);

  const rows = [[t('r.profile'), profileText(sec)]];
  rows.push(...radiusLines(sec));
  rows.push([t('r.area'), `${fmt(sec.area, 1)} mm²`]);
  if (sec.areaSharp) {
    const diff = ((sec.area - sec.areaSharp) / sec.areaSharp) * 100;
    rows.push([t('r.sharpArea'), `${fmt(sec.areaSharp, 1)} mm² (${diff >= 0 ? '+' : ''}${fmt(diff, 2)} %)`]);
  }
  rows.push(...inertiaLines(sec));
  rows.push([t('r.densityUsed'), `${fmt(sec.density, 0)} kg/m³`]);
  let kgm = `${fmt(sec.kgPerM, 3)} kg/m`;
  if (state.wUnit === 'lb' || state.lenUnit === 'ft') kgm += ` (${fmt(kgPerMToLbPerFt(sec.kgPerM), 3)} lb/ft)`;
  rows.push([t('r.kgPerM'), kgm]);
  const extra = (kg) => (state.wUnit !== 'kg' && Number.isFinite(kg) ? ` (${fmt(fromKg(kg, state.wUnit), 3)} ${state.wUnit})` : '');
  rows.push([`${t('r.piece')} (${fmt(fromM(L, state.lenUnit), 3)} ${state.lenUnit})`, `${fmt(piece, 2)} kg${extra(piece)}`]);
  rows.push([`${t('r.total')} (× ${Number.isFinite(qty) ? qty : '—'})`, `${fmt(total, 2)} kg${extra(total)}`]);
  kv($('wDetails'), rows);
}

function copyWeight() {
  const sec = state.lastSection;
  if (!sec) return;
  const lines = [...$('wDetails').querySelectorAll('dt')].map((dt) => `${dt.textContent}: ${dt.nextElementSibling.textContent}`);
  lines.push('', t('r.disclaimer'));
  const text = lines.join('\n');
  (navigator.clipboard?.writeText(text) ?? Promise.reject())
    .then(() => toast('Result copied'))
    .catch(() => {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.append(ta);
      ta.select();
      try { document.execCommand('copy'); toast('Result copied'); } catch { toast('Copy not supported'); }
      ta.remove();
    });
}

/* ---------------- convert tab ---------------- */
function setCvMode(mode) {
  state.cvMode = mode;
  document.querySelectorAll('#cvSeg button').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.mode === mode)));
  document.querySelectorAll('.l2w-only').forEach((el) => (el.hidden = mode !== 'l2w'));
  document.querySelectorAll('.w2l-only').forEach((el) => (el.hidden = mode !== 'w2l'));
  renderConvert();
}

function renderConvert() {
  const sec = state.lastSection;
  const out = $('cvMain');
  const rows = [];
  const errs = [];
  const pieceL = toM(num('cvPiece'), state.lenUnit);
  if (!sec) {
    out.textContent = '—';
    $('cvMainUnit').textContent = '';
    $('cvMainCap').textContent = '';
    $('cvDetails').innerHTML = '';
    showErrors($('cvErrors'), []);
    return;
  }
  rows.push([t('r.profile'), profileText(sec)]);
  rows.push(...radiusLines(sec));
  rows.push([t('r.kgPerM'), `${fmt(sec.kgPerM, 3)} kg/m`]);
  rows.push([t('r.densityUsed'), `${fmt(sec.density, 0)} kg/m³`]);

  let totalLenM = NaN;
  let totalKg = NaN;
  if (state.cvMode === 'l2w') {
    totalLenM = toM(num('cvLen'), state.lenUnit);
    if (!(totalLenM > 0)) errs.push('err.length');
    else totalKg = weightOfLength(sec.kgPerM, totalLenM);
    out.textContent = fmt(fromKg(totalKg, state.wUnit), state.wUnit === 't' ? 3 : 2);
    $('cvMainUnit').textContent = state.wUnit;
    $('cvMainCap').textContent = t('cv.result.weight');
    if (state.wUnit !== 'kg') rows.push([t('cv.result.weight'), `${fmt(totalKg, 2)} kg`]);
    if (pieceL > 0 && totalLenM > 0) {
      const n = totalLenM / pieceL;
      rows.push([t('cv.result.pieces'), `${fmt(Math.floor(n + 1e-9), 0)} × ${fmt(fromM(pieceL, state.lenUnit), 3)} ${state.lenUnit}`]);
    }
  } else {
    totalKg = toKg(num('cvW'), state.wUnit);
    if (!(totalKg > 0)) errs.push('err.weight');
    else totalLenM = lengthFromWeight(sec.kgPerM, totalKg);
    out.textContent = fmt(fromM(totalLenM, state.lenUnit), 3);
    $('cvMainUnit').textContent = state.lenUnit;
    $('cvMainCap').textContent = t('cv.result.length');
    if (state.lenUnit !== 'm') rows.push([t('cv.result.length'), `${fmt(totalLenM, 3)} m`]);
    if (pieceL > 0 && totalKg > 0) {
      const p = piecesFromWeight(sec.kgPerM, totalKg, pieceL);
      rows.push([t('cv.result.pieces'), `${fmt(p.fullPieces, 0)} × ${fmt(fromM(pieceL, state.lenUnit), 3)} ${state.lenUnit}`]);
      rows.push([t('cv.result.remainder'), `${fmt(fromM(p.remainderLength, state.lenUnit), 3)} ${state.lenUnit} = ${fmt(p.remainderWeight, 2)} kg`]);
    }
  }
  showErrors($('cvErrors'), errs);
  kv($('cvDetails'), rows);
}

/* ---------------- crane tab ---------------- */
const STORE_KEY = 'stwc.craneCharts.v1';

function loadCharts() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    const arr = raw ? JSON.parse(raw) : [];
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

function saveCharts(charts) {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(charts));
    return true;
  } catch {
    toast('Could not save in this browser (storage blocked).');
    return false;
  }
}

let charts = loadCharts();

function chartLabel(c) {
  return `${c.manufacturer} ${c.model} — ${c.configuration}`;
}

function renderChartSelect() {
  const sel = $('crChart');
  const prev = sel.value;
  sel.innerHTML = '';
  const none = document.createElement('option');
  none.value = '';
  none.textContent = t('crane.none');
  sel.append(none);
  for (const c of charts) {
    const o = document.createElement('option');
    o.value = c.id;
    o.textContent = chartLabel(c);
    sel.append(o);
  }
  if (charts.some((c) => c.id === prev)) sel.value = prev;
  else if (charts.length === 1) sel.value = charts[0].id;
}

function renderChartList() {
  const list = $('crList');
  list.innerHTML = '';
  if (!charts.length) {
    list.innerHTML = `<p class="cap">${esc(t('crane.empty'))}</p>`;
    return;
  }
  for (const c of charts) {
    const div = document.createElement('div');
    div.className = 'chart-item';
    const rows = c.rows.map((r) => `<tr><td>${fmt(r.radius, 2)}</td><td>${fmt(r.capacity, 2)}</td></tr>`).join('');
    div.innerHTML = `
      <h3>${esc(c.manufacturer)} ${esc(c.model)}</h3>
      <p class="meta">${esc(c.configuration)}<br>Source: ${esc(c.source)}</p>
      <details><summary>${c.rows.length} rows</summary>
        <div class="table-wrap"><table><thead><tr><th>Radius (m)</th><th>Capacity (t)</th></tr></thead><tbody>${rows}</tbody></table></div>
      </details>
      <div class="actions"><button type="button" class="btn danger" data-del="${esc(c.id)}">${esc(t('crane.delete'))}</button></div>`;
    list.append(div);
  }
}

function renderCrane() {
  const chart = charts.find((c) => c.id === $('crChart').value) || null;
  const res = checkLift({
    chart,
    loadKg: num('crLoad'),
    riggingKg: Number.isFinite(num('crRig')) ? num('crRig') : 0,
    radiusM: num('crRadius'),
  });
  const box = $('crResult');
  const title = `<h2 class="card-title">${esc(t('crane.result'))}</h2>`;
  if (res.status === STATUS.NOT_AVAILABLE) {
    box.innerHTML = `${title}
      <div class="status not_available">${esc(t('crane.status.not_available'))}
        <small>${esc(t(res.reasonKey))}</small>
        <small>${esc(t('crane.naAdvice'))}</small>
      </div>`;
    return;
  }
  const pct = res.utilisation * 100;
  box.innerHTML = `${title}
    <div class="status ${res.status}">${esc(t('crane.status.' + res.status))}</div>
    <div class="util-bar ${res.status}" aria-hidden="true"><span style="inline-size:${Math.min(pct, 100)}%"></span></div>
    <dl class="kv">
      <dt>${esc(t('crane.util'))}</dt><dd>${fmt(pct, 1)} %</dd>
      <dt>${esc(t('crane.total'))}</dt><dd>${fmt(res.totalKg, 0)} kg (${fmt(res.totalKg / 1000, 3)} t)</dd>
      <dt>${esc(t('crane.capacity'))}</dt><dd>${fmt(res.capacityKg / 1000, 2)} t</dd>
      <dt>${esc(t('crane.chartRadius'))}</dt><dd>${fmt(res.chartRadius, 2)} m</dd>
      <dt>Load chart</dt><dd>${esc(chartLabel(chart))}<br><small>Source: ${esc(chart.source)}</small></dd>
    </dl>
    <p class="note">${esc(t('crane.warn'))}</p>`;
}

function openForm(show) {
  $('crForm').hidden = !show;
  if (show) {
    $('crForm').reset();
    $('cfErrors').textContent = '';
    $('cfMan').focus();
  }
}

function submitForm(e) {
  e.preventDefault();
  const { rows, bad } = parseChartRows($('cfRows').value);
  const chart = {
    id: 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    manufacturer: $('cfMan').value.trim(),
    model: $('cfModel').value.trim(),
    configuration: $('cfConfig').value.trim(),
    source: $('cfSource').value.trim(),
    confirmed: $('cfConfirm').checked,
    rows,
    createdAt: new Date().toISOString(),
  };
  const errs = validateChart(chart);
  const msgs = errs.map(t);
  if (bad.length) msgs.push(`Unreadable lines: ${bad.join(' | ')}`);
  if (msgs.length) {
    $('cfErrors').textContent = msgs.join(' ');
    return;
  }
  charts.push(chart);
  saveCharts(charts);
  openForm(false);
  renderChartSelect();
  $('crChart').value = chart.id;
  renderChartList();
  renderCrane();
  toast('Load chart saved');
}

function exportCharts() {
  const blob = new Blob([JSON.stringify({ format: 'stwc-crane-charts', version: 1, charts }, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'crane-load-charts.json';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

function importCharts(file) {
  const reader = new FileReader();
  reader.onload = () => {
    let data;
    try { data = JSON.parse(reader.result); } catch { toast('Invalid JSON file'); return; }
    const list = Array.isArray(data) ? data : Array.isArray(data?.charts) ? data.charts : [];
    let added = 0, rejected = 0;
    for (const raw of list) {
      const c = {
        id: 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
        manufacturer: String(raw?.manufacturer ?? '').trim(),
        model: String(raw?.model ?? '').trim(),
        configuration: String(raw?.configuration ?? '').trim(),
        source: String(raw?.source ?? '').trim(),
        confirmed: raw?.confirmed === true,
        rows: Array.isArray(raw?.rows) ? raw.rows.map((r) => ({ radius: Number(r?.radius), capacity: Number(r?.capacity) })) : [],
        createdAt: raw?.createdAt || new Date().toISOString(),
      };
      if (validateChart(c).length) rejected++;
      else { charts.push(c); added++; }
    }
    saveCharts(charts);
    renderChartSelect();
    renderChartList();
    renderCrane();
    toast(`Imported ${added} chart(s)${rejected ? `, rejected ${rejected} invalid` : ''}`);
  };
  reader.readAsText(file);
}

/* ---------------- tabs ---------------- */
const TABS = ['weight', 'convert', 'crane', 'method'];
function showTab(name) {
  if (!TABS.includes(name)) name = 'weight';
  document.querySelectorAll('.tab').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.tab === name)));
  TABS.forEach((n) => ($('tab-' + n).hidden = n !== name));
  $('sectionArea').hidden = !(name === 'weight' || name === 'convert');
  if (location.hash !== '#' + name) history.replaceState(null, '', '#' + name);
}

/* ---------------- wiring ---------------- */
function init() {
  applyI18n();
  $('density').value = DEFAULT_DENSITY;

  document.querySelectorAll('.tab').forEach((b) => b.addEventListener('click', () => showTab(b.dataset.tab)));
  window.addEventListener('hashchange', () => showTab(location.hash.slice(1)));

  document.querySelectorAll('#typeSeg button').forEach((b) => b.addEventListener('click', () => setType(b.dataset.type)));
  document.querySelectorAll('#cvSeg button').forEach((b) => b.addEventListener('click', () => setCvMode(b.dataset.mode)));

  // geometry inputs: refresh default radius unless user overrode it
  for (const id of ['B', 'H', 'T']) {
    $(id).addEventListener('input', () => {
      if (!state.radiusOverridden) fillDefaultRadius();
      else if (id === 'T' && $('lockRi').checked) syncRi();
      update();
    });
  }
  $('process').addEventListener('change', () => {
    if (!state.radiusOverridden) fillDefaultRadius();
    update();
  });
  for (const id of ['D', 'density', 'len', 'qty', 'cvLen', 'cvW', 'cvPiece']) $(id).addEventListener('input', update);

  function syncRi() {
    const ro = num('Ro');
    const T = num('T');
    if (Number.isFinite(ro) && Number.isFinite(T)) $('Ri').value = +Math.max(ro - T, 0).toFixed(dimDecimals());
  }
  $('Ro').addEventListener('input', () => {
    state.radiusOverridden = true;
    if ($('lockRi').checked) syncRi();
    update();
  });
  $('Ri').addEventListener('input', () => {
    state.radiusOverridden = true;
    $('lockRi').checked = false;
    update();
  });
  $('lockRi').addEventListener('change', () => {
    if ($('lockRi').checked) {
      state.radiusOverridden = true;
      syncRi();
    }
    update();
  });
  $('resetR').addEventListener('click', () => {
    state.radiusOverridden = false;
    fillDefaultRadius();
    update();
  });

  $('dimUnit').addEventListener('change', (e) => setDimUnit(e.target.value));
  $('lenUnit').addEventListener('change', (e) => setLenUnit(e.target.value));
  $('wUnit').addEventListener('change', (e) => setWUnit(e.target.value));
  $('copyW').addEventListener('click', copyWeight);

  // crane
  renderChartSelect();
  renderChartList();
  for (const id of ['crChart', 'crLoad', 'crRig', 'crRadius']) {
    $(id).addEventListener('input', renderCrane);
    $(id).addEventListener('change', renderCrane);
  }
  $('crUseW').addEventListener('click', () => {
    if (Number.isFinite(state.lastTotalKg)) {
      $('crLoad').value = +state.lastTotalKg.toFixed(2);
      renderCrane();
    } else toast('No valid weight in the Weight tab');
  });
  $('crAdd').addEventListener('click', () => openForm(true));
  $('cfCancel').addEventListener('click', () => openForm(false));
  $('crForm').addEventListener('submit', submitForm);
  $('crExport').addEventListener('click', exportCharts);
  $('crImport').addEventListener('change', (e) => {
    if (e.target.files[0]) importCharts(e.target.files[0]);
    e.target.value = '';
  });
  $('crList').addEventListener('click', (e) => {
    const id = e.target?.dataset?.del;
    if (!id) return;
    const c = charts.find((x) => x.id === id);
    if (c && confirm(`Delete load chart "${chartLabel(c)}"?`)) {
      charts = charts.filter((x) => x.id !== id);
      saveCharts(charts);
      renderChartSelect();
      renderChartList();
      renderCrane();
    }
  });

  setType('SHS');
  setCvMode('l2w');
  renderCrane();
  showTab(location.hash.slice(1) || 'weight');
}

init();
