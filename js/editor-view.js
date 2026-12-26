// editor-view.js – kaavioeditorin näkymä: zoom, siirto ja näkyvän osan piirto
// Plain script (no modules / build step). Shares globals with the other files.
//
// #edCanvasWrap scrolls, #edSizer has the size of the whole chart, and the canvas is
// only as big as the visible area: it sticks to the corner of the wrap and is redrawn
// when the wrap scrolls. That keeps a zoomed 300 × 300 chart fast and within the
// maximum canvas size of phones.

const ED_PAD = 8;                 // empty space around the chart, px
const ED_CELL_100 = 20;           // cell width shown as 100 %
const ED_ZOOM_STEPS = [2, 3, 4, 6, 8, 10, 12, 16, 20, 24, 28, 32, 40, 48];
const ED_CELL_MIN = ED_ZOOM_STEPS[0];
const ED_CELL_MAX = ED_ZOOM_STEPS[ED_ZOOM_STEPS.length - 1];

const edWrap = document.getElementById('edCanvasWrap');
const edSizer = document.getElementById('edSizer');

// Cell width used by the view:
//   'auto' = fits the width, but cells stay big enough to draw in (new / opened chart)
//   'fit'  = the whole width is visible, however small the cells get
//   number = chosen by zooming, px
let edZoom = 'auto';

function computeCellSize(viewWidth) {
  if (typeof edZoom === 'number') return edZoom;
  const avail = viewWidth - ED_NUM_RIGHT - 2 * ED_PAD;
  const min = edZoom === 'fit' ? ED_CELL_MIN : 8;
  return Math.max(min, Math.min(28, Math.floor(avail / editor.cols)));
}

// Sets the cell size and the sizes of the scroll area and the canvas.
// Returns false while the design tab is hidden (nothing can be measured then).
function layoutEditorView() {
  if (!editor.cells || !edWrap.clientWidth) return false;
  const apply = cs => {
    editor.cell = cs;
    edSizer.style.width  = editor.cols * cs + ED_NUM_RIGHT + 2 * ED_PAD + 'px';
    edSizer.style.height = editor.rows * cellHeight(cs) + ED_NUM_BOTTOM + 2 * ED_PAD + 'px';
  };
  edCanvas.style.width = edCanvas.style.height = '0px';
  apply(computeCellSize(edWrap.clientWidth));
  // A vertical scrollbar may have appeared or gone and changed the width
  apply(computeCellSize(edWrap.clientWidth));

  const w = Math.min(edWrap.clientWidth, edSizer.offsetWidth);
  const h = Math.min(edWrap.clientHeight, edSizer.offsetHeight);
  const dpr = window.devicePixelRatio || 1;
  edCanvas.width = Math.round(w * dpr);
  edCanvas.height = Math.round(h * dpr);
  edCanvas.style.width = w + 'px';
  edCanvas.style.height = h + 'px';
  updateZoomUI();
  return true;
}

// Draws the visible part of the chart
function renderEditorView() {
  if (!editor.cells || !edWrap.clientWidth) return;
  const dpr = window.devicePixelRatio || 1;
  const w = edCanvas.width / dpr, h = edCanvas.height / dpr;
  const x = edWrap.scrollLeft - ED_PAD, y = edWrap.scrollTop - ED_PAD;
  edCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  edCtx.clearRect(0, 0, w, h);
  edCtx.translate(-x, -y);
  renderChart(edCtx, editor.cell, { x, y, w, h });
}

// Pointer position → position in the chart, px from its top-left corner
function chartPoint(clientX, clientY) {
  const v = viewPoint(clientX, clientY);
  return { x: v.x + edWrap.scrollLeft - ED_PAD, y: v.y + edWrap.scrollTop - ED_PAD };
}

// Pointer position → position in the visible area
function viewPoint(clientX, clientY) {
  const r = edWrap.getBoundingClientRect();
  return { x: clientX - r.left - edWrap.clientLeft, y: clientY - r.top - edWrap.clientTop };
}

// ── Zoom ────────────────────────────────────────────────────────────────────
function resetEditorZoom() {
  edZoom = 'auto';
}

// Changes the zoom so that the chart point under `at` (visible-area px) stays in place
function setEditorZoom(zoom, at) {
  if (!editor.cells) return;
  at = at || { x: edWrap.clientWidth / 2, y: edWrap.clientHeight / 2 };
  const old = editor.cell;
  const col = (edWrap.scrollLeft + at.x - ED_PAD) / old;
  const row = (edWrap.scrollTop + at.y - ED_PAD) / cellHeight(old);
  edZoom = typeof zoom === 'number'
    ? Math.max(ED_CELL_MIN, Math.min(ED_CELL_MAX, Math.round(zoom))) : zoom;
  if (!layoutEditorView()) return;
  edWrap.scrollLeft = col * editor.cell + ED_PAD - at.x;
  edWrap.scrollTop = row * cellHeight(editor.cell) + ED_PAD - at.y;
  renderEditorView();
}

// dir: 1 = one step closer, -1 = one step further
function stepEditorZoom(dir, at) {
  const next = dir > 0
    ? ED_ZOOM_STEPS.find(s => s > editor.cell)
    : ED_ZOOM_STEPS.filter(s => s < editor.cell).pop();
  if (next) setEditorZoom(next, at);
}

function fitEditorZoom() {
  setEditorZoom('fit');
}

function updateZoomUI() {
  document.getElementById('edZoomLabel').textContent = Math.round(editor.cell / ED_CELL_100 * 100) + '%';
  document.getElementById('edZoomOut').disabled = editor.cell <= ED_CELL_MIN;
  document.getElementById('edZoomIn').disabled = editor.cell >= ED_CELL_MAX;
}

let edScrollFrame = 0;
edWrap.addEventListener('scroll', () => {
  if (edScrollFrame) return;
  edScrollFrame = requestAnimationFrame(() => { edScrollFrame = 0; renderEditorView(); });
});

// Ctrl/Cmd + wheel zooms at the pointer (a trackpad pinch arrives as the same event,
// but in many small steps, so they are added up). A plain wheel scrolls as usual.
let edWheelSum = 0;
edWrap.addEventListener('wheel', e => {
  if (!e.ctrlKey && !e.metaKey) return;
  e.preventDefault();
  if (edWheelSum * e.deltaY < 0) edWheelSum = 0;
  edWheelSum += e.deltaMode === 1 ? e.deltaY * 33 : e.deltaY;
  if (Math.abs(edWheelSum) < 30) return;
  stepEditorZoom(edWheelSum < 0 ? 1 : -1, viewPoint(e.clientX, e.clientY));
  edWheelSum = 0;
}, { passive: false });

document.addEventListener('keydown', e => {
  if (activeTab !== 'design' || !editor.cells) return;
  if (e.ctrlKey || e.metaKey || e.altKey) return;      // browser's own zoom
  if (['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;
  if (e.key === '+' || e.key === '=') stepEditorZoom(1);
  else if (e.key === '-') stepEditorZoom(-1);
});

// ── Moving the view: Siirrä tool, middle mouse button, two fingers ──────────
// These listeners run before the drawing listeners of the canvas (capture phase) and
// stop the event when it belongs to moving, so nothing is drawn by accident.
const edTouches = new Map();   // fingers on the canvas: id → {x, y} (client px)
let edPan = null;              // one pointer: {id, x, y, left, top}
let edPinch = null;            // two fingers: {dist, cell, col, row}; kept until all are lifted

function startPinch() {
  const [a, b] = [...edTouches.values()];
  const mid = chartPoint((a.x + b.x) / 2, (a.y + b.y) / 2);
  edPinch = {
    dist: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)),
    cell: editor.cell,
    col: mid.x / editor.cell,
    row: mid.y / cellHeight(editor.cell),
  };
}

function movePinch() {
  const [a, b] = [...edTouches.values()];
  const cell = edPinch.cell * Math.hypot(a.x - b.x, a.y - b.y) / edPinch.dist;
  const next = Math.max(ED_CELL_MIN, Math.min(ED_CELL_MAX, Math.round(cell)));
  if (next !== editor.cell) { edZoom = next; layoutEditorView(); }
  // The chart point that was between the fingers follows them
  const mid = viewPoint((a.x + b.x) / 2, (a.y + b.y) / 2);
  edWrap.scrollLeft = edPinch.col * editor.cell + ED_PAD - mid.x;
  edWrap.scrollTop = edPinch.row * cellHeight(editor.cell) + ED_PAD - mid.y;
  renderEditorView();
}

edWrap.addEventListener('pointerdown', e => {
  if (e.target !== edCanvas) return;
  if (e.pointerType === 'touch') {
    edTouches.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (edTouches.size > 1) {
      e.stopPropagation();
      edCanvas.setPointerCapture(e.pointerId);
      if (edTouches.size === 2 && !edPinch) {
        abortStroke();          // the first finger may already have drawn something
        endPan();
        startPinch();
      }
      return;
    }
  }
  if (editor.tool === 'move' || e.button === 1) {
    e.stopPropagation();
    e.preventDefault();
    edCanvas.setPointerCapture(e.pointerId);
    edPan = { id: e.pointerId, x: e.clientX, y: e.clientY, left: edWrap.scrollLeft, top: edWrap.scrollTop };
    edCanvas.classList.add('panning');
  }
}, true);

edWrap.addEventListener('pointermove', e => {
  if (edTouches.has(e.pointerId)) edTouches.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (edPinch) {
    e.stopPropagation();
    if (edTouches.size === 2) movePinch();
  } else if (edPan && e.pointerId === edPan.id) {
    e.stopPropagation();
    edWrap.scrollLeft = edPan.left - (e.clientX - edPan.x);
    edWrap.scrollTop = edPan.top - (e.clientY - edPan.y);
  }
}, true);

function endPan() {
  edPan = null;
  edCanvas.classList.remove('panning');
}

function endViewPointer(e) {
  edTouches.delete(e.pointerId);
  if (edPan && e.pointerId === edPan.id) endPan();
  if (edTouches.size === 0) edPinch = null;
}
// On window: also when the pointer is lifted outside the canvas
window.addEventListener('pointerup', endViewPointer, true);
window.addEventListener('pointercancel', endViewPointer, true);
