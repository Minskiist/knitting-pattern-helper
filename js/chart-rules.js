// chart-rules.js – värisäännöt: värejä / kerros, langanjuoksut ja irtopikselien siistintä.
// Puhtaita funktioita, ei DOM:ia. Plain script. Shares globals with the other files.
// Cells as in editor.cells: cells[row * cols + stitch], row 0 = bottom, stitch 0 = right.

// Defaults per technique; the user can change them
const CHART_RULES = {
  knit:    { rowColors: 2, floatMax: 5 },
  crochet: { rowColors: 4, floatMax: null },   // the carried yarn is worked in, so no floats
};

// Areas of at most maxSize cells get the most common colour around them. Diagonal
// neighbours belong to the same area, so slanting one-stitch lines are kept.
function removeSpecks(cells, cols, rows, maxSize) {
  const out = cells.slice();
  if (!maxSize) return out;
  const seen = new Uint8Array(cells.length);
  const around = (i, fn) => {
    const r = Math.floor(i / cols), c = i % cols;
    for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
      const rr = r + dr, cc = c + dc;
      if ((dr || dc) && rr >= 0 && rr < rows && cc >= 0 && cc < cols) fn(rr * cols + cc);
    }
  };
  for (let start = 0; start < cells.length; start++) {
    if (seen[start]) continue;
    const area = [start];
    seen[start] = 1;
    for (let k = 0; k < area.length; k++) {
      around(area[k], j => { if (!seen[j] && cells[j] === cells[start]) { seen[j] = 1; area.push(j); } });
    }
    if (area.length > maxSize) continue;
    const votes = {};
    area.forEach(i => around(i, j => { if (cells[j] !== cells[start]) votes[cells[j]] = (votes[cells[j]] || 0) + 1; }));
    const best = Object.keys(votes).sort((a, b) => votes[b] - votes[a])[0];
    if (best !== undefined) area.forEach(i => { out[i] = Number(best); });
  }
  return out;
}

// At most `max` colours on every row: the colour whose loss shows least is replaced
// by the nearest remaining one until the row fits. Returns {cells, changedRows}.
function limitRowColors(cells, cols, rows, labs, max) {
  const out = cells.slice();
  let changedRows = 0;
  for (let r = 0; r < rows; r++) {
    const row = out.subarray(r * cols, (r + 1) * cols);
    const counts = {};
    row.forEach(v => { counts[v] = (counts[v] || 0) + 1; });
    let used = Object.keys(counts).map(Number);
    if (used.length <= max) continue;
    changedRows++;
    while (used.length > max) {
      let drop = null;
      for (const v of used) {
        const rest = used.filter(u => u !== v);
        const to = rest[nearestLab(labs[v], rest.map(u => labs[u]))];
        const cost = counts[v] * labDist2(labs[v], labs[to]);
        if (!drop || cost < drop.cost) drop = { v, to, cost };
      }
      row.forEach((v, i) => { if (v === drop.v) row[i] = drop.to; });
      counts[drop.to] += counts[drop.v];
      used = used.filter(u => u !== drop.v);
    }
  }
  return { cells: out, changedRows };
}

// Longest float of a row: a one-colour stretch that another yarn has to pass behind.
// In the round the row continues from its end to its beginning. Flat, the stretches at
// the edges do not count: the other yarn is not needed beyond them.
function longestFloat(row, construction) {
  const n = row.length;
  let first = -1;
  for (let i = 0; i < n; i++) if (row[i] !== row[(i + n - 1) % n]) { first = i; break; }
  if (first < 0) return 0;                          // one colour
  if (construction === 'round') {
    let best = 0, run = 0;
    for (let k = 0; k < n; k++) {
      const i = (first + k) % n;
      run = k && row[i] === row[(i + n - 1) % n] ? run + 1 : 1;
      best = Math.max(best, run);
    }
    return best;
  }
  let a = 0, b = n - 1;
  while (a < n && row[a] === row[0]) a++;
  while (b >= 0 && row[b] === row[n - 1]) b--;
  let best = 0, run = 0;
  for (let i = a; i <= b; i++) {
    run = i > a && row[i] === row[i - 1] ? run + 1 : 1;
    best = Math.max(best, run);
  }
  return best;
}

// Checks a finished chart. rules: {rowColors, floatMax (null = not checked)}.
// Returns row indexes (0 = bottom): {tooManyColors, longFloats}
function validateChart(cells, cols, rows, construction, rules) {
  const tooManyColors = [], longFloats = [];
  for (let r = 0; r < rows; r++) {
    const row = cells.subarray(r * cols, (r + 1) * cols);
    if (new Set(row).size > rules.rowColors) tooManyColors.push(r);
    if (rules.floatMax && longestFloat(row, construction) > rules.floatMax) longFloats.push(r);
  }
  return { tooManyColors, longFloats };
}
