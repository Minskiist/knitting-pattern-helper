// tracker-runs.js – Neulo: silmukkamäärät värijaksoittain aktiivisella kerroksella
// Plain script (no modules / build step). Shares globals with the other files.
//
// Charts drawn in the editor carry their cell data into the tracker (trackRunData), so the
// runs of same-coloured stitches on the active row can be counted exactly, e.g. 2 1 5 1 3.
// The numbers sit over the stitches they belong to, so reading direction follows the chart.
// For uploaded images the cells are read from the picture (tracker-colors.js); then the data also has
// fromImage: true and unsure: [bool], and runs with an unsure stitch get a dashed edge.

const RUNS_KEY = 'kph-runs';
const RUN_LONG = 5;          // knitting: a longer run is marked (float warning threshold); crochet has no floats
const RUN_MIN_FONT = 7;      // px; numbers are never drawn smaller, and not at all when a stitch is narrower than this

let trackRunData = null;     // {cols, rows, cells: Uint8Array (row * cols + stitch), palette: ['#rrggbb', ...]} | null
let showRuns = true;

try { showRuns = localStorage.getItem(RUNS_KEY) !== '0'; } catch (e) { /* storage unavailable */ }

// ── Data ────────────────────────────────────────────────────────────────────
function packRunData(d) {
  return { cols: d.cols, rows: d.rows, cells: Array.from(d.cells, v => v.toString(36)).join(''), palette: d.palette.slice() };
}

// Returns clean run data or null if the stored data is not valid
function unpackRunData(p) {
  if (!p || !Number.isInteger(p.cols) || !Number.isInteger(p.rows) || p.cols < 1 || p.rows < 1) return null;
  if (!Array.isArray(p.palette) || p.palette.length < 2 || p.palette.length > MAX_PALETTE) return null;
  if (!p.palette.every(h => typeof h === 'string' && /^#[0-9a-fA-F]{6}$/.test(h))) return null;
  if (typeof p.cells !== 'string' || p.cells.length !== p.cols * p.rows) return null;
  const cells = new Uint8Array(p.cells.length);
  for (let i = 0; i < p.cells.length; i++) {
    const v = parseInt(p.cells[i], 36);
    if (!(v >= 0 && v < p.palette.length)) return null;
    cells[i] = v;
  }
  return { cols: p.cols, rows: p.rows, cells, palette: p.palette.map(h => h.toLowerCase()) };
}

function setRunData(d) {
  trackRunData = d;
  const btn = document.getElementById('btnRuns');
  btn.hidden = !d;
  btn.classList.toggle('active', showRuns);
  btn.setAttribute('aria-pressed', showRuns);
  if (!d) clearRuns();
  updateRunsBar();
}

// Runs of the given row (0 = first row worked) from left to right as seen in the chart:
// [{start, len, color, unsure}], start = number of stitches to the left of the run
function rowRuns(rowIdx) {
  const d = trackRunData;
  const runs = [];
  if (!d || rowIdx < 0 || rowIdx >= d.rows) return runs;
  let x = 0;
  while (x < d.cols) {
    const color = d.cells[rowIdx * d.cols + (d.cols - 1 - x)];   // stitch 0 is the rightmost
    let len = 1;
    while (x + len < d.cols && d.cells[rowIdx * d.cols + (d.cols - 1 - x - len)] === color) len++;
    const first = rowIdx * d.cols + (d.cols - x - len);
    runs.push({ start: x, len, color, unsure: !!d.unsure && d.unsure.slice(first, first + len).includes(true) });
    x += len;
  }
  return runs;
}

function textColorFor(hex) {
  const n = parseInt(hex.slice(1), 16);
  const lum = (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
  return lum > 0.6 ? '#1b1b1b' : '#ffffff';
}

// ── Drawing ─────────────────────────────────────────────────────────────────
function clearRuns() {
  const el = document.getElementById('runsOverlay');
  el.style.display = 'none';
  el.textContent = '';
}

// Called from updateHighlight() with the pixel geometry of the active row
function drawRuns(areaLeft, areaW, rowTop, rowH) {
  const el = document.getElementById('runsOverlay');
  if (!showRuns || !trackRunData || trackMode !== 'grid' || currentRow >= trackRunData.rows || trackRunData.palette.length < 2) { clearRuns(); return; }
  const d = trackRunData;
  const cellW = areaW / d.cols;
  // Too small to read: show nothing rather than a partial set of numbers (zoom in to see them)
  if (cellW < RUN_MIN_FONT || rowH < RUN_MIN_FONT) { clearRuns(); return; }
  const baseFont = Math.min(rowH * 0.6, 22);

  el.style.display = 'block';
  el.style.left = areaLeft + 'px';
  el.style.top = rowTop + 'px';
  el.style.width = areaW + 'px';
  el.style.height = rowH + 'px';

  const frag = document.createDocumentFragment();
  for (const r of rowRuns(currentRow)) {
    const digits = String(r.len).length;
    const fs = Math.max(RUN_MIN_FONT, Math.min(baseFont, (r.len * cellW * 0.95 - 3) / (digits * 0.6 + 0.3)));   // fits its run, never below the minimum
    const hex = d.palette[r.color];
    const chip = document.createElement('span');
    chip.className = 'run-chip' + (technique !== 'crochet' && r.len > RUN_LONG ? ' long' : '') + (r.unsure ? ' unsure' : '');
    chip.textContent = r.len;
    chip.style.left = ((r.start + r.len / 2) / d.cols * 100) + '%';
    chip.style.fontSize = fs + 'px';
    chip.style.background = hex;
    chip.style.color = textColorFor(hex);
    chip.style.borderColor = textColorFor(hex);
    frag.appendChild(chip);
  }
  el.textContent = '';
  el.appendChild(frag);
}

function toggleRuns() {
  showRuns = !showRuns;
  try { localStorage.setItem(RUNS_KEY, showRuns ? '1' : '0'); } catch (e) { /* ignore */ }
  const btn = document.getElementById('btnRuns');
  btn.classList.toggle('active', showRuns);
  btn.setAttribute('aria-pressed', showRuns);
  updateRunsBar();
  if (document.getElementById('viewer').style.display === 'flex') updateHighlight();
}
