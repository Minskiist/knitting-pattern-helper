// quantize.js – kuva → ruudukko ja muutama väri. Puhtaita funktioita, ei DOM:ia.
// Plain script (no modules / build step). Shares globals with the other files.
//
// Colours are compared in Lab, where distance matches what the eye sees. Each cell
// gets the palette colour that covers most of it (not the average), so edges stay sharp.

function rgbToLab(r, g, b) {
  const lin = v => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
  const f = v => v > 0.008856 ? Math.cbrt(v) : 7.787 * v + 16 / 116;
  r = lin(r); g = lin(g); b = lin(b);
  const x = f((0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047);
  const y = f(0.2126 * r + 0.7152 * g + 0.0722 * b);
  const z = f((0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}

function labDist2(p, q) {
  const a = p[0] - q[0], b = p[1] - q[1], c = p[2] - q[2];
  return a * a + b * b + c * c;
}

function hexToLab(hex) {
  return rgbToLab(...[1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)));
}

function nearestLab(lab, list) {
  let best = 0, bd = Infinity;
  for (let i = 0; i < list.length; i++) {
    const d = labDist2(lab, list[i]);
    if (d < bd) { bd = d; best = i; }
  }
  return best;
}

// k-means for colours [{lab, rgb, n}] (n = number of samples). The start is chosen by
// distance, not by chance, so the same picture always gives the same colours.
function clusterColors(colors, k) {
  let first = colors[0];
  for (const c of colors) if (c.n > first.n) first = c;
  let centers = [first.lab];
  while (centers.length < k) {
    let best = null, score = 0;
    for (const c of colors) {
      const s = labDist2(c.lab, centers[nearestLab(c.lab, centers)]) * Math.sqrt(c.n);
      if (s > score) { score = s; best = c; }
    }
    if (!best) break;                       // fewer different colours than asked for
    centers.push(best.lab);
  }
  for (let round = 0; round < 15; round++) {
    const sums = centers.map(() => [0, 0, 0, 0]);
    for (const c of colors) {
      const s = sums[c.cluster = nearestLab(c.lab, centers)];
      for (let j = 0; j < 3; j++) s[j] += c.lab[j] * c.n;
      s[3] += c.n;
    }
    let moved = 0;
    centers = centers.map((old, i) => {
      const s = sums[i];
      if (!s[3]) return old;
      const lab = [s[0] / s[3], s[1] / s[3], s[2] / s[3]];
      moved = Math.max(moved, labDist2(lab, old));
      return lab;
    });
    if (moved < 0.01) break;
  }
  // Shown colour: mean of the typical half of the cluster, without blurred edge colours
  return centers.map((lab, i) => {
    const own = colors.filter(c => c.cluster === i);
    let n = 0, d = 0;
    own.forEach(c => { c.d = Math.sqrt(labDist2(c.lab, lab)); n += c.n; d += c.d * c.n; });
    const sum = [0, 0, 0, 0];
    own.filter(c => c.d <= d / n + 1e-6).forEach(c => {
      for (let j = 0; j < 3; j++) sum[j] += c.rgb[j] * c.n;
      sum[3] += c.n;
    });
    if (!sum[3]) return '#ffffff';
    return '#' + [0, 1, 2].map(j => Math.round(sum[j] / sum[3]).toString(16).padStart(2, '0')).join('');
  });
}

// data: RGBA pixels of a w × h image; crop {x, y, w, h} in its pixels.
// Returns {cells, palette: [hex], loss}: cells as in editor.cells (row 0 at the bottom,
// stitch 0 on the right), loss = share of the picture whose colour its cell does not show.
function imageToCells(data, w, h, crop, cols, rows, colorCount) {
  // Sample points per cell and direction; fewer when the chart is big
  const most = Math.sqrt(1200000 / (cols * rows));
  const per = size => Math.max(3, Math.min(8, Math.floor(most), Math.ceil(size)));
  const sx = per(crop.w / cols), sy = per(crop.h / rows);
  const xs = new Int32Array(cols * sx), ys = new Int32Array(rows * sy);
  for (let i = 0; i < xs.length; i++) xs[i] = Math.min(w - 1, Math.max(0, Math.floor(crop.x + (i + 0.5) * crop.w / xs.length)));
  for (let i = 0; i < ys.length; i++) ys[i] = Math.min(h - 1, Math.max(0, Math.floor(crop.y + (i + 0.5) * crop.h / ys.length)));

  // Similar colours are counted together (5 bits per channel)
  const buckets = new Array(32768);
  const colors = [];
  const sample = new Uint16Array(xs.length * ys.length);
  let p = 0;
  for (let j = 0; j < ys.length; j++) {
    for (let i = 0; i < xs.length; i++) {
      const o = (ys[j] * w + xs[i]) * 4, r = data[o], g = data[o + 1], b = data[o + 2];
      const key = (r >> 3) << 10 | (g >> 3) << 5 | b >> 3;
      let c = buckets[key];
      if (!c) { c = buckets[key] = { rgb: [0, 0, 0], n: 0, cluster: 0 }; colors.push(c); }
      c.rgb[0] += r; c.rgb[1] += g; c.rgb[2] += b; c.n++;
      sample[p++] = key;
    }
  }
  colors.forEach(c => { c.rgb = c.rgb.map(v => v / c.n); c.lab = rgbToLab(...c.rgb); });
  const palette = clusterColors(colors, colorCount);

  const cells = new Uint8Array(cols * rows);
  const votes = new Uint32Array(palette.length);
  let kept = 0;
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      votes.fill(0);
      for (let j = 0; j < sy; j++) {
        const row = (y * sy + j) * xs.length + x * sx;
        for (let i = 0; i < sx; i++) votes[buckets[sample[row + i]].cluster]++;
      }
      let best = 0;
      for (let k = 1; k < votes.length; k++) if (votes[k] > votes[best]) best = k;
      kept += votes[best];
      cells[(rows - 1 - y) * cols + (cols - 1 - x)] = best;
    }
  }
  return { cells, palette, loss: 1 - kept / sample.length };
}

// Drops unused colours and sorts the rest: the most common one becomes colour 0 (background)
function compactPalette(cells, palette) {
  const counts = palette.map(() => 0);
  for (const v of cells) counts[v]++;
  const order = palette.map((_, i) => i).filter(i => counts[i]).sort((a, b) => counts[b] - counts[a]);
  const map = [];
  order.forEach((from, to) => { map[from] = to; });
  return { cells: cells.map(v => map[v]), palette: order.map(i => palette[i]), counts: order.map(i => counts[i]) };
}
