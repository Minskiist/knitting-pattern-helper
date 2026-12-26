// image-chart.js – Suunnittele: kuvasta kaavioksi (lataus, rajaus, asetukset, esikatselu)
// Plain script (no modules / build step). Shares globals with the other files.
//
// The user crops the picture and gives the stitch count. The row count follows from the
// shape of the crop and the gauge of the calculator, so the picture is not stretched in
// the finished work. Giving the row count changes the crop instead.
// Conversion: quantize.js → chart-rules.js → preview → loadChart() (chart-file.js).

const IC_IMG_MAX = 1400;      // the picture is scaled down to this, px
const icEl = id => document.getElementById(id);

const imageChart = {
  data: null,                 // ImageData of the picture
  crop: null,                 // {x, y, w, h} as fractions of the picture
  cols: 60, rows: 60,
  technique: null,            // whose default rules are in the fields
  aspect: 1,                  // cell height / width used for the row count
  result: null,               // {cells, palette, counts}
};
let icDrag = null;
let icFrame = 0;

// ── Picture ─────────────────────────────────────────────────────────────────
icEl('icInput').addEventListener('change', e => {
  const file = e.target.files[0];
  e.target.value = '';                       // allow choosing the same file again
  if (!file) return;
  const url = URL.createObjectURL(file);
  const img = new Image();
  img.onload = () => { URL.revokeObjectURL(url); openChartImage(img, file.name); };
  img.onerror = () => { URL.revokeObjectURL(url); alert(t('icInvalid')); };
  img.src = url;
});

function openChartImage(img, name) {
  const s = Math.min(1, IC_IMG_MAX / Math.max(img.naturalWidth, img.naturalHeight));
  const canvas = icEl('icCanvas');
  canvas.width = Math.max(1, Math.round(img.naturalWidth * s));
  canvas.height = Math.max(1, Math.round(img.naturalHeight * s));
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.fillStyle = '#ffffff';                 // transparent parts become white
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  imageChart.data = ctx.getImageData(0, 0, canvas.width, canvas.height);
  icEl('icFileName').textContent = name;
  icEl('icWork').hidden = false;
  imageChart.aspect = chartGauge().aspect;
  if (chosenSt) imageChart.cols = Math.min(EDITOR_MAX, chosenSt);
  resetImageCrop();
}

function resetImageCrop() {
  imageChart.crop = { x: 0, y: 0, w: 1, h: 1 };
  icRowsFromCrop();
}

// ── Size ────────────────────────────────────────────────────────────────────
// Gauge from the calculator; square cells if it has not been given
function chartGauge() {
  const st = readNumber('calcStGauge'), row = readNumber('calcRowGauge');
  if (!st || !row) return { st: null, row: null, aspect: 1 };
  return { st, row, aspect: Math.min(ASPECT_MAX, Math.max(ASPECT_MIN, st / row)) };
}

// Crop height / width in picture px
function cropShape() {
  const { crop, data } = imageChart;
  return (crop.h * data.height) / (crop.w * data.width);
}

function icRowsFromCrop() {
  const exact = imageChart.cols * cropShape() / imageChart.aspect;
  imageChart.rows = Math.min(EDITOR_MAX, Math.max(1, Math.round(exact)));
  // A tall crop does not fit in the largest chart: use fewer stitches
  if (exact > EDITOR_MAX) imageChart.cols = Math.max(1, Math.round(EDITOR_MAX * imageChart.aspect / cropShape()));
  scheduleImageChart();
}

// Makes the crop narrower or lower, around its middle, so that it fits cols × rows
function icCropFromSize() {
  const { crop } = imageChart;
  const want = imageChart.rows * imageChart.aspect / imageChart.cols, now = cropShape();
  if (want < now) { const h = crop.h * want / now; crop.y += (crop.h - h) / 2; crop.h = h; }
  else            { const w = crop.w * now / want; crop.x += (crop.w - w) / 2; crop.w = w; }
  scheduleImageChart();
}

function icColsChanged() {
  const n = clampSize(icEl('icCols').value || NaN);
  if (!n || !imageChart.data) return;
  imageChart.cols = n;
  icRowsFromCrop();
}

function icRowsChanged() {
  const n = clampSize(icEl('icRows').value || NaN);
  if (!n || !imageChart.data) return;
  imageChart.rows = n;
  icCropFromSize();
}

function icUseCalculator() {
  if (!imageChart.data || chosenSt == null || chosenRow == null) return;
  imageChart.cols = clampSize(chosenSt);
  imageChart.rows = clampSize(chosenRow);
  icCropFromSize();
}

// ── Crop box ────────────────────────────────────────────────────────────────
// Dragging a handle resizes, dragging the box moves it, and dragging outside the box
// (or anywhere while the whole picture is chosen) draws a new one.
const icStage = icEl('icStage');

function icPoint(e) {
  const r = icEl('icCanvas').getBoundingClientRect();
  const clamp = v => Math.min(1, Math.max(0, v));
  return { x: clamp((e.clientX - r.left) / r.width), y: clamp((e.clientY - r.top) / r.height) };
}

icStage.addEventListener('pointerdown', e => {
  if (e.button !== 0 || icDrag || !imageChart.data) return;
  const { crop } = imageChart;
  const dir = e.target.dataset.dir;
  const inside = e.target.closest('#icCrop') && (crop.w < 0.999 || crop.h < 0.999);
  icDrag = { id: e.pointerId, type: dir ? 'resize' : inside ? 'move' : 'draw', dir, start: icPoint(e), orig: { ...crop } };
  icStage.setPointerCapture(e.pointerId);
  e.preventDefault();
});

icStage.addEventListener('pointermove', e => {
  if (!icDrag || e.pointerId !== icDrag.id) return;
  const p = icPoint(e), { type, dir, start, orig } = icDrag;
  const dx = p.x - start.x, dy = p.y - start.y;
  const r = icEl('icCanvas').getBoundingClientRect();
  const minW = Math.min(1, 12 / r.width), minH = Math.min(1, 12 / r.height);
  if (type === 'move') {
    imageChart.crop = {
      ...orig,
      x: Math.min(1 - orig.w, Math.max(0, orig.x + dx)),
      y: Math.min(1 - orig.h, Math.max(0, orig.y + dy)),
    };
    scheduleImageChart();
    return;
  }
  let x0 = orig.x, y0 = orig.y, x1 = orig.x + orig.w, y1 = orig.y + orig.h;
  if (type === 'draw') {
    // A click or a tiny slip does not replace the box
    if (Math.abs(dx) < minW || Math.abs(dy) < minH) return;
    x0 = Math.min(start.x, p.x); x1 = Math.max(start.x, p.x);
    y0 = Math.min(start.y, p.y); y1 = Math.max(start.y, p.y);
  } else {
    if (dir.includes('w')) x0 = Math.max(0, Math.min(x1 - minW, x0 + dx));
    if (dir.includes('e')) x1 = Math.min(1, Math.max(x0 + minW, x1 + dx));
    if (dir.includes('n')) y0 = Math.max(0, Math.min(y1 - minH, y0 + dy));
    if (dir.includes('s')) y1 = Math.min(1, Math.max(y0 + minH, y1 + dy));
  }
  imageChart.crop = { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
  icRowsFromCrop();
});

const endIcDrag = e => { if (icDrag && e.pointerId === icDrag.id) icDrag = null; };
icStage.addEventListener('pointerup', endIcDrag);
icStage.addEventListener('pointercancel', endIcDrag);

function drawImageCrop() {
  const { crop } = imageChart, box = icEl('icCrop'), r = icEl('icCanvas').getBoundingClientRect();
  box.style.left = crop.x * 100 + '%';
  box.style.top = crop.y * 100 + '%';
  box.style.width = crop.w * 100 + '%';
  box.style.height = crop.h * 100 + '%';
  // Handles shrink with a small box so that they do not cover each other
  if (r.width) box.style.setProperty('--room', Math.max(12, Math.floor(Math.min(crop.w * r.width, crop.h * r.height) / 3)) + 'px');
}

// ── Conversion and preview ──────────────────────────────────────────────────
function icNumber(id, min, max, fallback) {
  const n = Math.round(Number(icEl(id).value));
  return icEl(id).value !== '' && Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
}

function scheduleImageChart() {
  if (!imageChart.data || icFrame) return;
  icFrame = requestAnimationFrame(() => { icFrame = 0; updateImageChart(); });
}

// Called when the gauge, technique, work method or language changes (updateCalculator)
function refreshImageChart() {
  if (imageChart.technique !== technique) {
    imageChart.technique = technique;
    icEl('icRowColors').value = CHART_RULES[technique].rowColors;
    icEl('icFloat').value = CHART_RULES[technique].floatMax || '';
    icEl('icFloatField').hidden = !CHART_RULES[technique].floatMax;
  }
  if (!imageChart.data) return;
  const { aspect } = chartGauge();
  if (aspect !== imageChart.aspect) { imageChart.aspect = aspect; icRowsFromCrop(); }
  else scheduleImageChart();
}

function updateImageChart() {
  const { data, crop, cols, rows } = imageChart;
  drawImageCrop();
  const rules = {
    rowColors: icNumber('icRowColors', 1, 12, CHART_RULES[technique].rowColors),
    floatMax: CHART_RULES[technique].floatMax && icNumber('icFloat', 1, EDITOR_MAX, CHART_RULES[technique].floatMax),
  };
  const px = { x: crop.x * data.width, y: crop.y * data.height, w: crop.w * data.width, h: crop.h * data.height };
  const raw = imageToCells(data.data, data.width, data.height, px, cols, rows, icNumber('icColors', 2, 12, 3));
  const clean = removeSpecks(raw.cells, cols, rows, icNumber('icSpecks', 0, 20, 1));
  const limited = limitRowColors(clean, cols, rows, raw.palette.map(hexToLab), rules.rowColors);
  const result = imageChart.result = compactPalette(limited.cells, raw.palette);

  // Do not overwrite the field that is being typed in
  [['icCols', cols], ['icRows', rows]].forEach(([id, v]) => {
    if (document.activeElement !== icEl(id)) icEl(id).value = v;
  });
  drawImagePreview();

  const g = chartGauge();
  icEl('icSize').textContent = t('edSizeInfo').replace('{s}', cols).replace('{r}', rows) +
    (g.st ? ` · ${fmtCm(cols / g.st * 10)} × ${fmtCm(rows / g.row * 10)} cm` : '');
  icEl('icGauge').textContent = g.st
    ? t('icGauge').replace('{s}', g.st.toLocaleString(locale())).replace('{r}', g.row.toLocaleString(locale())) : t('icNoGauge');
  icEl('icUseCalc').disabled = chosenSt == null || chosenRow == null;

  const pal = icEl('icPalette');
  pal.innerHTML = '';
  result.palette.forEach((hex, i) => {
    const s = document.createElement('span');
    s.className = 'ic-color';
    const dot = document.createElement('i');
    dot.style.background = hex;
    s.append(dot, Math.max(1, Math.round(result.counts[i] / (cols * rows) * 100)) + ' %');
    pal.appendChild(s);
  });

  const notes = [];
  if (Math.min(cols, rows) < 10 || raw.loss > 0.15) notes.push(t('icWarnDetail'));
  if (limited.changedRows) notes.push(t('icNoteRowColors').replace('{n}', limited.changedRows).replace('{m}', rules.rowColors));
  const floats = validateChart(result.cells, cols, rows, knitMethod, rules).longFloats.length;
  if (floats) notes.push(t('icWarnFloats').replace('{n}', floats).replace('{m}', rules.floatMax));
  const list = icEl('icNotes');
  list.innerHTML = '';
  notes.forEach(n => { const li = document.createElement('li'); li.textContent = n; list.appendChild(li); });
  list.hidden = !notes.length;
}

// Cells in the proportions of the finished work, without grid lines
function drawImagePreview() {
  const { cols, rows, aspect, result } = imageChart;
  const cw = Math.max(2, Math.min(16, Math.floor(900 / Math.max(cols, rows * aspect))));
  const ch = Math.max(1, Math.round(cw * aspect));
  const canvas = icEl('icPreview');
  canvas.width = cols * cw;
  canvas.height = rows * ch;
  canvas.style.aspectRatio = `${cols} / ${rows * aspect}`;
  const ctx = canvas.getContext('2d');
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      ctx.fillStyle = result.palette[result.cells[r * cols + c]];
      ctx.fillRect((cols - 1 - c) * cw, (rows - 1 - r) * ch, cw, ch);
    }
  }
}

// ── To the editor ───────────────────────────────────────────────────────────
function createChartFromImage() {
  if (!imageChart.data) return;
  updateImageChart();                         // include a change that is still waiting
  if (editorHasDrawing() && !confirm(t('edConfirmReplace'))) return;
  const { cols, rows, aspect, result } = imageChart;
  const palette = result.palette.map(hex => ({ hex, name: null }));
  // The editor needs two colours to draw with
  if (palette.length < 2) palette.push({ hex: labDist2(hexToLab(palette[0].hex), hexToLab('#1f1f1f')) > 900 ? '#1f1f1f' : '#ffffff', name: null });
  loadChart({
    cols, rows, cells: Uint8Array.from(result.cells), palette,
    cellAspect: aspect, technique, construction: knitMethod,
  });
  icEl('editorPanel').scrollIntoView({ behavior: 'smooth', block: 'start' });
}
