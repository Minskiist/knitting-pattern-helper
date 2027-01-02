// editor.js – Suunnittele-välilehden kaavioeditori: ruudukko, värit, maalaus, täyttö
// Plain script (no modules / build step). Shares globals with the other files.
//
// Coordinates follow knitting chart convention:
//   stitch 1 is the RIGHTMOST column, row 1 is the BOTTOM row.
// cells[row * cols + stitch] holds a palette index (0 = white / background).

// ── Palette ─────────────────────────────────────────────────────────────────
const PALETTE = [
  { key: 'colWhite',     hex: '#ffffff' },
  { key: 'colLightGray', hex: '#c9c9c9' },
  { key: 'colDarkGray',  hex: '#6e6e6e' },
  { key: 'colBlack',     hex: '#1f1f1f' },
  { key: 'colRed',       hex: '#d1342f' },
  { key: 'colBlue',      hex: '#2357b8' },
  { key: 'colYellow',    hex: '#f2c230' },
  { key: 'colGreen',     hex: '#2f8f46' },
];

// PALETTE is only the default palette. The chart's actual palette lives in
// editor.palette: [{ hex, name, yarn }]. `name` is null until the user names the colour; the
// default colours then get their label from the I18N key (see paletteLabel). `yarn` is free
// text or null (color-list.js).
const MAX_PALETTE = 36;   // one base36 digit per cell in the chart file

function defaultPalette() {
  return PALETTE.map(p => ({ hex: p.hex, name: null, yarn: null }));
}

function paletteLabel(i) {
  const p = editor.palette[i];
  if (!p) return '';
  if (p.name) return p.name;
  const def = PALETTE.find(d => d.hex === p.hex);
  return def ? t(def.key) : p.hex;
}

const EDITOR_MAX = 300;   // max stitches / rows
const HISTORY_MAX = 50;   // undo steps

// ── State ───────────────────────────────────────────────────────────────────
const editor = {
  cols: 0,
  rows: 0,
  cells: null,      // Uint8Array
  palette: defaultPalette(),
  cellAspect: 1,    // cell height / cell width (= stitches per 10 cm / rows per 10 cm)
  technique: 'knit',      // 'knit' | 'crochet'
  construction: 'round',  // 'round' (in the round) | 'flat' (back and forth)
  tool: 'paint',    // 'paint' | 'fill' | 'move'
  color: 3,         // black
  history: [],
  cell: 20,         // px per cell width (computed)
  painting: false,
  stroke: null,     // latest pointerdown that drew: {time, changed}, see abortStroke
};

// Cell height in px for a given cell width (cells may be rectangular)
function cellHeight(cs) {
  return Math.max(1, Math.round(cs * editor.cellAspect));
}

const edCanvas = document.getElementById('edCanvas');
const edCtx = edCanvas.getContext('2d');

// Space for row numbers (right) and stitch numbers (bottom)
const ED_NUM_RIGHT = 30;
const ED_NUM_BOTTOM = 22;

// ── Grid creation ───────────────────────────────────────────────────────────
function clampSize(v) {
  const n = Math.round(Number(v));
  return Number.isFinite(n) ? Math.min(EDITOR_MAX, Math.max(1, n)) : null;
}

function editorHasDrawing() {
  return !!editor.cells && editor.cells.some(v => v !== 0);
}

// Creates an empty grid. Asks before throwing away an existing drawing.
// opts.cellAspect / technique / construction override the current settings
// (a new grid is square unless told otherwise).
function createGrid(cols, rows, opts = {}) {
  cols = clampSize(cols); rows = clampSize(rows);
  if (!cols || !rows) return false;
  if (editorHasDrawing() && !confirm(t('edConfirmReplace'))) return false;
  editor.cols = cols;
  editor.rows = rows;
  editor.cells = new Uint8Array(cols * rows);
  editor.cellAspect = opts.cellAspect || 1;
  if (opts.technique) editor.technique = opts.technique;
  if (opts.construction) editor.construction = opts.construction;
  editor.history = [];
  resetEditorZoom();
  document.getElementById('edCols').value = cols;
  document.getElementById('edRows').value = rows;
  document.getElementById('edWorkspace').hidden = false;
  document.getElementById('edEmpty').hidden = true;
  updateEditorUI();
  drawEditor();
  return true;
}

function createGridFromInputs() {
  createGrid(document.getElementById('edCols').value, document.getElementById('edRows').value, { technique, construction: knitMethod });
}

// Called from the calculator's "Tee kaavio" button
function makeChartFromCalculator() {
  if (chosenSt == null || chosenRow == null) return;
  if (createGrid(chosenSt, chosenRow, { technique, construction: knitMethod })) {
    document.getElementById('editorPanel').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}

// ── Drawing ─────────────────────────────────────────────────────────────────
// Call when the chart, its size or the space around it changes.
// Zoom and scrolling are in editor-view.js.
function drawEditor() {
  if (!editor.cells) return;
  if (layoutEditorView()) renderEditorView();
  updateColorList();
  if (typeof scheduleAutosave === 'function') scheduleAutosave();
}

// Draws the chart (cells, grid lines, numbers) with its top-left corner at 0,0.
// `cs` is the cell width in px; the cell height follows editor.cellAspect.
// Shared by the on-screen editor, the PNG export and the tracker image.
// `view` ({x, y, w, h} in chart px) limits drawing to the visible part.
function renderChart(ctx, cs, view) {
  const { cols, rows, cells, palette } = editor;
  const ch = cellHeight(cs);
  const gw = cols * cs, gh = rows * ch;

  // Stitches c0…c1-1 and rows r0…r1-1 are visible
  let c0 = 0, c1 = cols, r0 = 0, r1 = rows;
  if (view) {
    c0 = Math.max(0, cols - Math.ceil((view.x + view.w) / cs));
    c1 = Math.min(cols, cols - Math.floor(view.x / cs));
    r0 = Math.max(0, rows - Math.ceil((view.y + view.h) / ch));
    r1 = Math.min(rows, rows - Math.floor(view.y / ch));
  }

  // Cells
  for (let r = r0; r < r1; r++) {
    for (let c = c0; c < c1; c++) {
      ctx.fillStyle = palette[cells[r * cols + c]].hex;
      ctx.fillRect((cols - 1 - c) * cs, (rows - 1 - r) * ch, cs, ch);
    }
  }

  // Grid lines: thin every cell, stronger every 10th (counted from stitch 1 / row 1).
  // In tiny cells the thin lines would cover the colours, so only the strong ones are drawn.
  const thin = cs >= 5;
  ctx.lineWidth = 1;
  for (let i = c0; i <= c1; i++) {
    if (!thin && i % 10 !== 0) continue;
    const x = gw - i * cs + 0.5;
    ctx.strokeStyle = i % 10 === 0 ? '#555' : '#bdb3bb';
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, gh); ctx.stroke();
  }
  for (let i = r0; i <= r1; i++) {
    if (!thin && i % 10 !== 0) continue;
    const y = gh - i * ch + 0.5;
    ctx.strokeStyle = i % 10 === 0 ? '#555' : '#bdb3bb';
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(gw, y); ctx.stroke();
  }

  // Numbers: rows on the right (bottom → top), stitches below (right → left)
  const everyCol = cs >= 18 ? 1 : cs >= 5 ? 5 : cs >= 3 ? 10 : 20;
  const everyRow = ch >= 18 ? 1 : ch >= 3 ? 5 : 10;
  const show = (n, max, every) => n === 1 || n === max || n % every === 0;
  ctx.fillStyle = '#6b5568';
  ctx.font = `${Math.min(11, Math.max(9, Math.min(cs, ch) - 8))}px system-ui, sans-serif`;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  for (let r = r0 + 1; r <= r1; r++) {
    if (show(r, rows, everyRow)) ctx.fillText(String(r), gw + 5, gh - (r - 0.5) * ch);
  }
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  for (let c = c0 + 1; c <= c1; c++) {
    if (show(c, cols, everyCol)) ctx.fillText(String(c), gw - (c - 0.5) * cs, gh + 5);
  }
}

// ── Pointer → cell ──────────────────────────────────────────────────────────
function cellAt(e) {
  const { x, y } = chartPoint(e.clientX, e.clientY);
  const cs = editor.cell, ch = cellHeight(cs);
  const colFromLeft = Math.floor(x / cs), rowFromTop = Math.floor(y / ch);
  if (colFromLeft < 0 || colFromLeft >= editor.cols || rowFromTop < 0 || rowFromTop >= editor.rows) return null;
  return { c: editor.cols - 1 - colFromLeft, r: editor.rows - 1 - rowFromTop };
}

function pushHistory() {
  editor.history.push(editor.cells.slice());
  if (editor.history.length > HISTORY_MAX) editor.history.shift();
  updateEditorUI();
}

function paintCell(pos) {
  const i = pos.r * editor.cols + pos.c;
  if (editor.cells[i] === editor.color) return;
  editor.cells[i] = editor.color;
  renderEditorView();
  scheduleAutosave();
}

// Fills the connected area (up/down/left/right) that has the same colour
function floodFill(pos) {
  const { cols, rows, cells } = editor;
  const target = cells[pos.r * cols + pos.c];
  const color = editor.color;
  if (target === color) return false;
  const stack = [[pos.c, pos.r]];
  while (stack.length) {
    const [c, r] = stack.pop();
    if (c < 0 || c >= cols || r < 0 || r >= rows) continue;
    const i = r * cols + c;
    if (cells[i] !== target) continue;
    cells[i] = color;
    stack.push([c + 1, r], [c - 1, r], [c, r + 1], [c, r - 1]);
  }
  return true;
}

edCanvas.addEventListener('pointerdown', e => {
  const pos = cellAt(e);
  if (!pos) return;
  e.preventDefault();
  if (editor.tool === 'fill') {
    const before = editor.cells.slice();
    const changed = floodFill(pos);
    editor.stroke = { time: Date.now(), changed };
    if (changed) {
      editor.history.push(before);
      if (editor.history.length > HISTORY_MAX) editor.history.shift();
      updateEditorUI();
      drawEditor();
    }
    return;
  }
  pushHistory();
  editor.stroke = { time: Date.now(), changed: true };
  editor.painting = true;
  edCanvas.setPointerCapture(e.pointerId);
  paintCell(pos);
});

edCanvas.addEventListener('pointermove', e => {
  const pos = cellAt(e);
  updateCellInfo(pos);
  if (!editor.painting || !pos) return;
  paintCell(pos);
});

const stopPainting = () => {
  if (!editor.painting) return;
  editor.painting = false;
  updateColorList();
  // Drop the history entry if the stroke changed nothing
  const last = editor.history[editor.history.length - 1];
  if (last && last.every((v, i) => v === editor.cells[i])) { editor.history.pop(); updateEditorUI(); }
};

// A second finger means "move or zoom the view", not drawing. What the first finger
// drew just before it is taken back; a longer stroke is kept.
function abortStroke() {
  const s = editor.stroke;
  editor.stroke = null;
  if (s && s.changed && Date.now() - s.time < 300 && editor.history.length) {
    editor.painting = false;
    undoEditor();
  } else {
    stopPainting();
  }
}
edCanvas.addEventListener('pointerup', stopPainting);
edCanvas.addEventListener('pointercancel', stopPainting);
edCanvas.addEventListener('pointerleave', () => updateCellInfo(null));

// ── Tools, colours, undo ────────────────────────────────────────────────────
function setEditorTool(tool) {
  editor.tool = tool;
  updateEditorUI();
}

function setEditorColor(idx) {
  editor.color = idx;
  updateEditorUI();
}

function undoEditor() {
  const prev = editor.history.pop();
  if (!prev) return;
  editor.cells = prev;
  updateEditorUI();
  drawEditor();
}

function clearEditor() {
  if (!editorHasDrawing()) return;
  pushHistory();
  editor.cells.fill(0);
  drawEditor();
}

function updateCellInfo(pos) {
  const el = document.getElementById('edCellInfo');
  el.textContent = pos ? t('edCellInfo').replace('{s}', pos.c + 1).replace('{r}', pos.r + 1) : '';
}

function buildPalette() {
  const wrap = document.getElementById('edPalette');
  wrap.innerHTML = '';
  editor.palette.forEach((p, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'swatch';
    b.style.background = p.hex;
    b.dataset.idx = i;
    b.setAttribute('role', 'radio');
    b.onclick = () => setEditorColor(i);
    wrap.appendChild(b);
  });
}

// Refresh button states and translated labels (also called on language change)
function updateEditorUI() {
  document.querySelectorAll('#edPalette .swatch').forEach(b => {
    const i = Number(b.dataset.idx);
    const on = i === editor.color;
    b.classList.toggle('selected', on);
    b.setAttribute('aria-checked', on);
    b.title = paletteLabel(i);
    b.setAttribute('aria-label', paletteLabel(i));
  });
  document.getElementById('edToolPaint').classList.toggle('active', editor.tool === 'paint');
  document.getElementById('edToolFill').classList.toggle('active', editor.tool === 'fill');
  document.getElementById('edToolMove').classList.toggle('active', editor.tool === 'move');
  edCanvas.classList.toggle('tool-move', editor.tool === 'move');
  document.getElementById('edUndo').disabled = editor.history.length === 0;
  const size = document.getElementById('edSizeInfo');
  size.textContent = editor.cells ? t('edSizeInfo').replace('{s}', editor.cols).replace('{r}', editor.rows) : '';
  updateColorList();
  if (typeof setSaveStatus === 'function') setSaveStatus(saveStatusKey);
  const btn = document.getElementById('calcMakeChart');
  if (btn) btn.disabled = chosenSt == null || chosenRow == null;
}

// Ctrl/Cmd+Z undo on the design tab
document.addEventListener('keydown', e => {
  if (activeTab !== 'design') return;
  if (['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); undoEditor(); }
});

let edResizeTimer = null;
window.addEventListener('resize', () => {
  clearTimeout(edResizeTimer);
  edResizeTimer = setTimeout(drawEditor, 100);
});

buildPalette();
