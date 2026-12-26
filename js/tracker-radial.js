// tracker-radial.js – Neulo: keskeltä ulospäin etenevä seuranta
// (isoäidinneliöt, pyöreät motiivit). Kerros 1 on sisin.
// Plain script (no modules / build step). Shares globals with the other files.
//
// Geometry is stored as fractions of the image, so it survives zooming and
// restoring the session:
//   radialGeom = { cx, cy, r, bounds }
//   cx, cy   centre, as fractions of the image width / height
//   r        outer radius (circle) or outer half-side (square), as a fraction of the image WIDTH
//   bounds   ring boundaries as fractions of r, increasing, the last one is 1.
//            Ring k (1 = innermost) lies between bounds[k-2] (0 for k = 1) and bounds[k-1].
//
// A circle is measured by distance, a square by max(|dx|, |dy|), so the rings of a
// square are concentric axis-aligned squares. The chart image is never rotated.

let radialShape = 'circle';   // 'circle' | 'square'
let radialGeom  = null;       // see above; null until calibration starts
let radialDrag  = null;       // { kind: 'center' | 'bound', k, id } while a handle is dragged

const RADIAL_MAX_RINGS = 200;
const RADIAL_MIN_R_PX  = 20;     // smallest outer radius while dragging
const RADIAL_MIN_GAP   = 0.0005; // smallest ring thickness, as a fraction of r
const RADIAL_HANDLE_MIN_SPACING = 18; // px; inner handles are hidden when rings are thinner than this

const radialView = document.getElementById('radialView');

// ── Helpers ──────────────────────────────────────────────────────────────
const clampNum = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

function evenBounds(n) {
  return Array.from({ length: n }, (_, i) => (i + 1) / n);
}

function cloneRadialGeom(g) {
  return g ? { cx: g.cx, cy: g.cy, r: g.r, bounds: g.bounds.slice() } : null;
}

// Defensive check for geometry read back from storage
function validRadialGeom(g) {
  if (!g || ![g.cx, g.cy, g.r].every(Number.isFinite) || g.r <= 0) return false;
  if (!Array.isArray(g.bounds) || g.bounds.length < 1 || g.bounds.length > RADIAL_MAX_RINGS) return false;
  let prev = 0;
  for (const f of g.bounds) {
    if (!Number.isFinite(f) || f <= prev) return false;
    prev = f;
  }
  return Math.abs(prev - 1) < 1e-9;
}

// SVG path of a circle or a square, as a closed sub-path
function shapePath(shape, cx, cy, r) {
  const f = n => n.toFixed(2);
  if (shape === 'square') {
    return `M${f(cx - r)} ${f(cy - r)}h${f(2 * r)}v${f(2 * r)}h${f(-2 * r)}Z`;
  }
  return `M${f(cx - r)} ${f(cy)}a${f(r)} ${f(r)} 0 1 0 ${f(2 * r)} 0a${f(r)} ${f(r)} 0 1 0 ${f(-2 * r)} 0Z`;
}

function radialRingCount() {
  const n = parseInt(document.getElementById('calibRowCount').value, 10);
  return clampNum(Number.isFinite(n) ? n : 20, 1, RADIAL_MAX_RINGS);
}

// ── Tracking style (setup panel) ─────────────────────────────────────────
function setTrackMode(mode) {
  trackMode = mode === 'radial' ? 'radial' : 'grid';
  applyTrackModeUI();
}

function setRadialShape(shape) {
  radialShape = shape === 'square' ? 'square' : 'circle';
  applyTrackModeUI();
  if (trackMode === 'radial' && document.getElementById('calibPanel').style.display === 'flex') {
    drawRadialCalib();
    saveRadialDraft();
  }
}

// Shows / hides everything that depends on the tracking style
function applyTrackModeUI() {
  const radial = trackMode === 'radial';
  const setOn = (id, on) => {
    const b = document.getElementById(id);
    b.classList.toggle('active', on);
    b.setAttribute('aria-pressed', on);
  };
  setOn('btnModeGrid', !radial);
  setOn('btnModeRadial', radial);
  setOn('btnShapeCircle', radialShape === 'circle');
  setOn('btnShapeSquare', radialShape === 'square');
  document.getElementById('radialShapeField').hidden = !radial;
  document.getElementById('directionField').hidden = radial;
  document.getElementById('constructionField').hidden = radial;   // rings are always worked outwards
  document.getElementById('calibColField').hidden = radial;
  document.getElementById('radialEvenBtn').hidden = !radial;
  document.getElementById('calibStepsRadial').hidden = !radial;
  document.getElementById('calibStepsGrid').hidden = radial;
  document.getElementById('radialCalib').hidden = !radial;
  document.getElementById('selRect').style.display = radial ? 'none' : '';
  document.getElementById('imageWrapper').classList.toggle('radial', radial);
}

// ── Calibration ──────────────────────────────────────────────────────────
// First view of a new chart: centre in the middle, outline at 80 % of the shorter side
function initRadialCalib() {
  const img = document.getElementById('calibImg');
  const W = img.clientWidth, H = img.clientHeight;
  if (!W || !H) return;
  radialGeom = {
    cx: 0.5, cy: 0.5,
    r: 0.4 * Math.min(W, H) / W,
    bounds: evenBounds(radialRingCount()),
  };
  buildRadialHandles();
  drawRadialCalib();
}

// Re-lay out the calibration overlay (after restoring, language change, resize)
function refreshRadialCalib() {
  if (!validRadialGeom(radialGeom)) { initRadialCalib(); return; }
  buildRadialHandles();
  drawRadialCalib();
}

// Called when the ring count field changes: rings are split evenly again
function radialRingCountChanged() {
  if (!radialGeom) return;
  const n = radialRingCount();
  if (n === radialGeom.bounds.length) return;
  radialGeom.bounds = evenBounds(n);
  buildRadialHandles();
  drawRadialCalib();
}

function radialEvenSplit() {
  if (!radialGeom) return;
  radialGeom.bounds = evenBounds(radialRingCount());
  buildRadialHandles();
  drawRadialCalib();
  saveRadialDraft();
}

function saveRadialDraft() {
  if (!trackerSession || trackerSession.stage !== 'calib' || !radialGeom) return;
  saveTrackerSession({ radialDraft: cloneRadialGeom(radialGeom), shape: radialShape, rows: radialGeom.bounds.length });
}

// One draggable handle for the centre, one per ring boundary (on the line to the right of the centre)
function buildRadialHandles() {
  const wrap = document.getElementById('radialHandles');
  wrap.innerHTML = '';
  const make = (kind, k, cls, label) => {
    const h = document.createElement('div');
    h.className = 'radial-handle ' + cls;
    h.dataset.kind = kind;
    h.dataset.k = k;
    h.title = label;
    h.addEventListener('pointerdown', onRadialHandleDown);
    h.addEventListener('pointermove', onRadialHandleMove);
    h.addEventListener('pointerup', onRadialHandleUp);
    h.addEventListener('pointercancel', onRadialHandleUp);
    wrap.appendChild(h);
  };
  const n = radialGeom.bounds.length;
  for (let k = 0; k < n - 1; k++) make('bound', k, 'inner', t('radialRingHandle').replace('{n}', k + 1));
  make('bound', n - 1, 'outer', t('radialOuterHandle'));
  make('center', 0, 'center', t('radialCenterHandle'));
}

// Handle tooltips follow the language
function refreshRadialLabels() {
  document.querySelectorAll('#radialHandles .radial-handle').forEach(h => {
    const k = Number(h.dataset.k);
    if (h.dataset.kind === 'center') h.title = t('radialCenterHandle');
    else h.title = h.classList.contains('outer') ? t('radialOuterHandle') : t('radialRingHandle').replace('{n}', k + 1);
  });
}

function drawRadialCalib() {
  const img = document.getElementById('calibImg');
  const W = img.clientWidth, H = img.clientHeight;
  if (!W || !H || !radialGeom) return;
  const g = radialGeom;
  const cx = g.cx * W, cy = g.cy * H, R = g.r * W;

  const svg = document.getElementById('radialCalibSvg');
  svg.setAttribute('width', W);
  svg.setAttribute('height', H);
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  const last = g.bounds.length - 1;
  let html = g.bounds.map((f, i) =>
    `<path d="${shapePath(radialShape, cx, cy, R * f)}" fill="none" ` +
    `stroke="${i === last ? '#4fc3f7' : 'rgba(79,195,247,0.6)'}" stroke-width="${i === last ? 2 : 1}"/>`).join('');
  html += `<path d="M${cx - 12} ${cy}H${cx + 12}M${cx} ${cy - 12}V${cy + 12}" stroke="#4fc3f7" stroke-width="2"/>`;
  svg.innerHTML = html;

  // Inner handles are hidden when the rings are too thin to grab them one by one
  let minGap = g.bounds[0];
  for (let i = 1; i < g.bounds.length; i++) minGap = Math.min(minGap, g.bounds[i] - g.bounds[i - 1]);
  const spacing = R * minGap;
  const showInner = spacing >= RADIAL_HANDLE_MIN_SPACING;
  // Finger-sized hit areas on touch screens when there is room for them
  const touch = window.matchMedia('(pointer: coarse)').matches;
  const big = touch && (!showInner || spacing >= 40) ? 44 : 32;
  document.querySelectorAll('#radialHandles .radial-handle').forEach(h => {
    const kind = h.dataset.kind, k = Number(h.dataset.k);
    if (kind === 'center') {
      h.style.setProperty('--hs', big + 'px');
      h.style.left = cx + 'px'; h.style.top = cy + 'px';
    } else {
      h.hidden = h.classList.contains('inner') && !showInner;
      // Thin rings get smaller hit areas so neighbouring handles do not overlap
      h.style.setProperty('--hs', (h.classList.contains('inner') ? Math.min(big, Math.floor(spacing)) : big) + 'px');
      h.style.left = (cx + R * g.bounds[k]) + 'px';
      h.style.top = cy + 'px';
    }
  });
}

function onRadialHandleDown(e) {
  const h = e.currentTarget;
  radialDrag = { kind: h.dataset.kind, k: Number(h.dataset.k), id: e.pointerId, time: Date.now(), orig: cloneRadialGeom(radialGeom) };
  h.setPointerCapture(e.pointerId);
  e.preventDefault();
}

function onRadialHandleMove(e) {
  if (!radialDrag || e.pointerId !== radialDrag.id) return;
  const img = document.getElementById('calibImg');
  const rect = img.getBoundingClientRect();
  const W = img.clientWidth, H = img.clientHeight;
  const x = clampNum(e.clientX - rect.left, 0, W);
  const y = clampNum(e.clientY - rect.top, 0, H);
  const g = radialGeom;
  if (radialDrag.kind === 'center') {
    g.cx = x / W;
    g.cy = y / H;
  } else {
    const k = radialDrag.k, n = g.bounds.length;
    const dx = x - g.cx * W;
    if (k === n - 1) {
      // Outer handle scales the whole chart; the ring proportions stay as they are
      g.r = Math.max(RADIAL_MIN_R_PX, dx) / W;
    } else {
      const lo = (k > 0 ? g.bounds[k - 1] : 0) + RADIAL_MIN_GAP;
      const hi = g.bounds[k + 1] - RADIAL_MIN_GAP;
      g.bounds[k] = clampNum(dx / (g.r * W), lo, hi);
    }
  }
  drawRadialCalib();
  e.preventDefault();
}

function onRadialHandleUp(e) {
  if (!radialDrag || e.pointerId !== radialDrag.id) return;
  radialDrag = null;
  saveRadialDraft();
}

// ── Calibration → Knitting ───────────────────────────────────────────────
function startRadialKnitting() {
  if (!validRadialGeom(radialGeom)) return;
  // Recalibrating the same chart keeps your place; a new chart starts from ring 1
  const keepRow = trackerSession && trackerSession.stage === 'calib' && trackerSession.radial;
  radialGeom = cloneRadialGeom(radialGeom);
  totalRows  = radialGeom.bounds.length;
  currentRow = keepRow ? Math.min(currentRow, totalRows - 1) : 0;
  calibData  = null;
  document.getElementById('calibRowCount').value = totalRows;
  saveTrackerSession({
    mode: 'radial', shape: radialShape, radial: cloneRadialGeom(radialGeom),
    radialDraft: null, calib: null, draft: null,
    rows: totalRows, currentRow, stage: 'knit',
  });

  chartImg.src = imageDataUrl;
  const go = () => {
    document.getElementById('calibPanel').style.display = 'none';
    document.getElementById('viewer').style.display = 'flex';
    resetZoom();
  };
  if (chartImg.complete && chartImg.naturalWidth > 0) go();
  else chartImg.onload = go;
}

function backToRadialCalib() {
  document.getElementById('viewer').style.display = 'none';
  document.getElementById('calibPanel').style.display = 'flex';
  document.getElementById('calibRowCount').value = radialGeom ? radialGeom.bounds.length : radialRingCount();
  requestAnimationFrame(() => {
    fitCalibImage();
    refreshRadialCalib();
    saveTrackerSession({ stage: 'calib', radialDraft: cloneRadialGeom(radialGeom), shape: radialShape });
  });
}

// ── Viewer: the active ring is bright, everything else is dimmed ─────────
function drawRadialRing() {
  const W = chartImg.clientWidth, H = chartImg.clientHeight;
  if (!W || !H || !validRadialGeom(radialGeom)) return;
  const g = radialGeom;
  const cx = g.cx * W, cy = g.cy * H, R = g.r * W;
  const k = Math.min(Math.max(0, currentRow), g.bounds.length - 1);
  const outer = R * g.bounds[k];
  const inner = k > 0 ? R * g.bounds[k - 1] : 0;

  radialView.setAttribute('width', W);
  radialView.setAttribute('height', H);
  radialView.setAttribute('viewBox', `0 0 ${W} ${H}`);
  // Even-odd fill: whole image, minus the ring (outer shape), plus the hole inside it (inner shape)
  let d = `M0 0H${W}V${H}H0Z ${shapePath(radialShape, cx, cy, outer)}`;
  if (inner > 0) d += ' ' + shapePath(radialShape, cx, cy, inner);
  const stroke = 'rgba(220,165,0,0.95)';
  let html = `<path d="${d}" fill="#000" fill-opacity="0.45" fill-rule="evenodd"/>` +
    `<path d="${shapePath(radialShape, cx, cy, outer)}" fill="none" stroke="${stroke}" stroke-width="2"/>`;
  if (inner > 0) html += `<path d="${shapePath(radialShape, cx, cy, inner)}" fill="none" stroke="${stroke}" stroke-width="2"/>`;
  radialView.innerHTML = html;
}
