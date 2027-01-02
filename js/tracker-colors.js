// tracker-colors.js – Neulo: ladatun kaaviokuvan ruutujen värit värijaksojen laskentaan
// Plain script (no modules / build step). Shares globals with the other files.
//
// An uploaded chart is only a picture, so the colour of each stitch is read from the middle
// of its square inside the calibrated area. Similar colours are then grouped: automatically,
// or into the number of colours chosen in the viewer (session field `runColors`, 0 = automatic).
// Reading can go wrong (crooked photo, wrong stitch count), so a stitch is marked unsure when a
// colour edge runs through its square or its colour is between two groups. Nothing but the choice is stored: colours are read again on load.

const CELL_PX = 16;            // each square is read at most this large
const CELL_PX_MIN = 5;
const COLOR_SAME = 18;         // Lab distance: closer colours are the same yarn (automatic)
const UNSURE_MANY = 0.08;      // more unsure stitches than this: the area or counts are probably off

let imageCells = null;         // {cols, rows, lab: [[L,a,b]], rgb: [[r,g,b]], split: [bool]} | null, read from the picture

function cellLab(r, g, b) {
  const lin = v => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
  const f = v => v > 0.008856 ? Math.cbrt(v) : 7.787 * v + 16 / 116;
  r = lin(r); g = lin(g); b = lin(b);
  const x = f((0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047);
  const y = f(0.2126 * r + 0.7152 * g + 0.0722 * b);
  const z = f((0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}

function cellDist(p, q) {
  return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
}

// ── Reading the picture ─────────────────────────────────────────────────────
// Typical (median) colour in the middle of every square. Grid lines stay outside the middle,
// and a thin symbol does not change the median. split = opposite sides of the square differ,
// i.e. a colour edge runs through it. Order as in editor.cells: row 0 = first row
// worked, stitch 0 = rightmost.
function readImageCells(img, calib, cols, rows, bottomUp) {
  const natW = img.naturalWidth * calib.wFrac, natH = img.naturalHeight * calib.hFrac;
  const limit = Math.floor(Math.sqrt(4e6 / (cols * rows)));
  const size = n => Math.max(CELL_PX_MIN, Math.min(CELL_PX, limit, Math.ceil(n)));
  const sx = size(natW / cols), sy = size(natH / rows);
  const canvas = document.createElement('canvas');
  canvas.width = cols * sx;
  canvas.height = rows * sy;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.fillStyle = '#ffffff';                 // transparent background counts as white
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, img.naturalWidth * calib.xFrac, img.naturalHeight * calib.yFrac, natW, natH, 0, 0, canvas.width, canvas.height);

  const mx = Math.max(1, Math.round(sx * 0.25)), my = Math.max(1, Math.round(sy * 0.25));
  const px = new Uint8Array(sx * sy);
  // Median colour of a part of the square (x0 ≤ x < x1, y0 ≤ y < y1)
  const typical = (data, left, x0, x1, y0, y1) => [0, 1, 2].map(c => {
    let k = 0;
    for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i++) px[k++] = data[(j * canvas.width + left + i) * 4 + c];
    return px.slice(0, k).sort()[k >> 1];
  });
  const tx = Math.max(1, Math.floor((sx - 2 * mx) / 3)), ty = Math.max(1, Math.floor((sy - 2 * my) / 3));
  const differ = (p, q) => cellDist(cellLab(...p), cellLab(...q)) > COLOR_SAME;
  const out = { cols, rows, lab: new Array(cols * rows), rgb: new Array(cols * rows), split: new Array(cols * rows) };
  for (let y = 0; y < rows; y++) {
    const data = ctx.getImageData(0, y * sy, canvas.width, sy).data;
    const row = bottomUp ? rows - 1 - y : y;
    for (let x = 0; x < cols; x++) {
      const part = (x0, x1, y0, y1) => typical(data, x * sx, x0, x1, y0, y1);
      const rgb = part(mx, sx - mx, my, sy - my);
      const at = row * cols + (cols - 1 - x);
      out.rgb[at] = rgb;
      out.lab[at] = cellLab(...rgb);
      out.split[at] = differ(part(mx, mx + tx, my, sy - my), part(sx - mx - tx, sx - mx, my, sy - my))
        || differ(part(mx, sx - mx, my, my + ty), part(mx, sx - mx, sy - my - ty, sy - my));
    }
  }
  return out;
}

// ── Grouping into yarn colours ──────────────────────────────────────────────
// count 0 = automatic: merge until all colours are clearly different.
// Returns {cells, palette: [hex], unsure: [bool]}; colour 0 is the most common one.
function groupCellColors(src, count) {
  const total = src.lab.length;
  // Start from many small groups; a noisy photo gets coarser ones
  let groups, step = 3;
  do {
    groups = [];
    for (const lab of src.lab) {
      const g = groups.find(o => cellDist(o.seed, lab) < step);
      if (g) { g.n++; for (let j = 0; j < 3; j++) g.sum[j] += lab[j]; }
      else groups.push({ seed: lab, sum: lab.slice(), n: 1 });
    }
    step *= 1.5;
  } while (groups.length > 120);
  groups.forEach(g => { g.lab = g.sum.map(v => v / g.n); });

  const maxGroups = count || 12;
  while (groups.length > 1) {
    let best = Infinity, a = 0, b = 0;
    for (let i = 0; i < groups.length; i++) {
      for (let j = i + 1; j < groups.length; j++) {
        const p = groups[i], q = groups[j], d = cellDist(p.lab, q.lab);
        // A chosen number of colours: stray squares join first, big groups stay apart
        const cost = count ? d * d * p.n * q.n / (p.n + q.n) : d;
        if (cost < best) { best = cost; a = i; b = j; }
      }
    }
    if (groups.length <= maxGroups && (count || best >= COLOR_SAME)) break;
    const p = groups[a], q = groups[b], n = p.n + q.n;
    groups[a] = { lab: p.lab.map((v, j) => (v * p.n + q.lab[j] * q.n) / n), n };
    groups.splice(b, 1);
  }

  const near = src.lab.map(lab => {
    let i1 = 0, d1 = Infinity, d2 = Infinity;
    groups.forEach((g, i) => {
      const d = cellDist(g.lab, lab);
      if (d < d1) { d2 = d1; d1 = d; i1 = i; } else if (d < d2) d2 = d;
    });
    return { i: i1, far: d1 > 6 && d1 > 0.6 * d2 };
  });
  const sums = groups.map(() => [0, 0, 0, 0]);
  near.forEach((o, k) => { const s = sums[o.i]; for (let j = 0; j < 3; j++) s[j] += src.rgb[k][j]; s[3]++; });
  const order = sums.map((_, i) => i).filter(i => sums[i][3]).sort((i, j) => sums[j][3] - sums[i][3]);
  const map = [];
  order.forEach((from, to) => { map[from] = to; });
  const cells = new Uint8Array(total);
  near.forEach((o, k) => { cells[k] = map[o.i]; });
  return {
    cells,
    palette: order.map(i => '#' + [0, 1, 2].map(j => Math.round(sums[i][j] / sums[i][3]).toString(16).padStart(2, '0')).join('')),
    unsure: near.map((o, k) => o.far || src.split[k]),
  };
}

// ── Viewer ──────────────────────────────────────────────────────────────────
function runColorChoice() {
  const n = trackerSession && trackerSession.runColors;
  return Number.isInteger(n) && n >= 2 && n <= 6 ? n : 0;
}

// Reads the uploaded chart shown in the viewer. Needs chartImg loaded and calibData, totalRows
// and totalCols set.
function readImageRuns() {
  imageCells = null;
  if (trackMode !== 'grid' || trackSource !== 'file' || !calibData || !chartImg.naturalWidth) return;
  try {
    imageCells = readImageCells(chartImg, calibData, totalCols, totalRows, direction === 'bottom-up');
  } catch (e) { return; }                    // tracking works without the numbers
  applyImageRuns();
}

function applyImageRuns() {
  const g = groupCellColors(imageCells, runColorChoice());
  setRunData({ cols: imageCells.cols, rows: imageCells.rows, ...g, fromImage: true });
}

function setRunColors(value) {
  saveTrackerSession({ runColors: parseInt(value) || 0 });
  if (!imageCells) return;
  applyImageRuns();
  updateHighlight();
}

// Colour choice and a note on how reliable the numbers are. Only for uploaded charts.
function updateRunsBar() {
  const d = trackRunData;
  const bar = document.getElementById('runsBar');
  bar.hidden = !(showRuns && d && d.fromImage);
  if (bar.hidden) return;
  document.getElementById('runColors').value = String(runColorChoice());
  const unsure = d.unsure.filter(Boolean).length;
  let key = 'runsFromImage';
  if (unsure > d.unsure.length * UNSURE_MANY) key = 'runsCheckArea';
  else if (d.palette.length < 2) key = 'runsOneColor';
  else if (unsure) key = 'runsSomeUnsure';
  const note = document.getElementById('runsNote');
  note.textContent = t(key).replace('{n}', d.palette.length);
  note.classList.toggle('warn', key === 'runsCheckArea');
}
