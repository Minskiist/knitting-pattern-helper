// calib-view.js – Neulo: rajausnäkymän zoom ja siirto (ruudukko ja keskeltä ulospäin)
// Plain script (no modules / build step). Shares globals with the other files.
//
// Zooming only changes the displayed size of #calibImg. The blue box is kept in place
// by converting it to fractions of the image and back; the rings already are fractions.

const CALIB_ZOOM_MAX = 8;         // times the fitted size
const CALIB_IMG_MAX_PX = 8000;    // widest displayed image
const calibArea = document.getElementById('calibImageArea');
let calibZoom = 1;                // 1 = image fits the width

// Displayed width of the image at zoom 1
function calibFitWidth() {
  const img = document.getElementById('calibImg');
  const s = getComputedStyle(calibArea);
  const available = calibArea.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight);
  return Math.max(1, Math.min(img.naturalWidth, available));
}

function sizeCalibImage() {
  const img = document.getElementById('calibImg');
  if (!img.naturalWidth) return;
  const w = Math.round(calibFitWidth() * calibZoom);
  img.style.width  = w + 'px';
  img.style.height = Math.round(w * img.naturalHeight / img.naturalWidth) + 'px';
  document.getElementById('calibZoomLabel').textContent = Math.round(calibZoom * 100) + '%';
  document.getElementById('calibZoomOut').disabled = calibZoom <= 1;
  document.getElementById('calibZoomIn').disabled = calibZoom >= calibZoomLimit();
}

function calibZoomLimit() {
  return Math.max(1, Math.min(CALIB_ZOOM_MAX, CALIB_IMG_MAX_PX / calibFitWidth()));
}

// Shows the whole width. The caller places the box / rings afterwards.
function fitCalibImage() {
  calibZoom = 1;
  sizeCalibImage();
}

// Position on the image as fractions, from client px
function calibImagePoint(clientX, clientY) {
  const r = document.getElementById('calibImg').getBoundingClientRect();
  return { x: (clientX - r.left) / r.width, y: (clientY - r.top) / r.height };
}

// Scrolls so that the image point `p` (fractions) is at the given client position
function placeCalibPoint(p, clientX, clientY) {
  const r = document.getElementById('calibImg').getBoundingClientRect();
  calibArea.scrollLeft += r.left + p.x * r.width - clientX;
  calibArea.scrollTop  += r.top + p.y * r.height - clientY;
}

function resizeCalibTo(zoom) {
  const box = trackMode === 'radial' ? null : selRectFractions();
  calibZoom = Math.max(1, Math.min(calibZoomLimit(), zoom));
  sizeCalibImage();
  if (trackMode === 'radial') drawRadialCalib();
  else if (box) applySelRectFractions(box);
}

// at: {x, y} client px that stays in place; the middle of the view by default
function setCalibZoom(zoom, at) {
  if (!at) {
    const a = calibArea.getBoundingClientRect();
    at = { x: a.left + calibArea.clientWidth / 2, y: a.top + calibArea.clientHeight / 2 };
  }
  const p = calibImagePoint(at.x, at.y);
  resizeCalibTo(zoom);
  placeCalibPoint(p, at.x, at.y);
}

function stepCalibZoom(dir, at) {
  setCalibZoom(dir > 0 ? calibZoom * 1.5 : calibZoom / 1.5, at);
}

// Ctrl/Cmd + wheel zooms at the pointer; small trackpad steps are added up
let calibWheelSum = 0;
calibArea.addEventListener('wheel', e => {
  if (!e.ctrlKey && !e.metaKey) return;
  e.preventDefault();
  if (calibWheelSum * e.deltaY < 0) calibWheelSum = 0;
  calibWheelSum += e.deltaMode === 1 ? e.deltaY * 33 : e.deltaY;
  if (Math.abs(calibWheelSum) < 30) return;
  stepCalibZoom(calibWheelSum < 0 ? 1 : -1, { x: e.clientX, y: e.clientY });
  calibWheelSum = 0;
}, { passive: false });

// ── Moving the view: drag beside the box, or two fingers anywhere ───────────
// Capture phase: runs before the box and ring handles, and stops the events that
// belong to moving the view.
const calibTouches = new Map();   // fingers on the image area: id → {x, y}
let calibPan = null;              // one pointer: {id, x, y, left, top}
let calibPinch = null;            // two fingers: {dist, zoom, point}; until all are lifted

function calibPinchState() {
  const [a, b] = [...calibTouches.values()];
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, dist: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)) };
}

calibArea.addEventListener('pointerdown', e => {
  if (e.pointerType === 'touch') {
    calibTouches.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (calibTouches.size > 1) {
      e.stopPropagation();
      if (calibTouches.size === 2 && !calibPinch) {
        cancelCalibDrag();
        calibPan = null;
        const s = calibPinchState();
        calibPinch = { dist: s.dist, zoom: calibZoom, point: calibImagePoint(s.x, s.y) };
      }
      return;
    }
  } else if (e.target === calibArea || e.button > 1) {
    return;                       // scrollbars, right button
  }
  if (e.button !== 1 && e.target.closest('.sel-rect, .radial-handle')) return;
  e.stopPropagation();
  e.preventDefault();
  calibArea.setPointerCapture(e.pointerId);
  calibPan = { id: e.pointerId, x: e.clientX, y: e.clientY, left: calibArea.scrollLeft, top: calibArea.scrollTop };
}, true);

calibArea.addEventListener('pointermove', e => {
  if (calibTouches.has(e.pointerId)) calibTouches.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (calibPinch) {
    e.stopPropagation();
    if (calibTouches.size !== 2) return;
    const s = calibPinchState();
    resizeCalibTo(calibPinch.zoom * s.dist / calibPinch.dist);
    placeCalibPoint(calibPinch.point, s.x, s.y);
  } else if (calibPan && e.pointerId === calibPan.id) {
    e.stopPropagation();
    calibArea.scrollLeft = calibPan.left - (e.clientX - calibPan.x);
    calibArea.scrollTop = calibPan.top - (e.clientY - calibPan.y);
  }
}, true);

function endCalibPointer(e) {
  calibTouches.delete(e.pointerId);
  if (calibPan && e.pointerId === calibPan.id) calibPan = null;
  if (calibTouches.size === 0) calibPinch = null;
}
window.addEventListener('pointerup', endCalibPointer, true);
window.addEventListener('pointercancel', endCalibPointer, true);
