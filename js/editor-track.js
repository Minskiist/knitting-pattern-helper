// editor-track.js – Suunnittele → Neulo: editorin kaavio suoraan seurantaan
// Plain script (no modules / build step). Shares globals with the other files.
//
// The chart is drawn to an image (cells + grid lines, no numbers or margins), and the
// whole image is the chart area, so no calibration is needed: rows and stitches of the
// grid are already known. The tracker then works exactly as with an uploaded image.
// Reading direction is bottom to top, right to left, as in the editor.

const TRACK_IMG_MAX_PX = 3000;   // longest side of the generated image

// Draws the current editor chart to a canvas that contains the cells only.
// Returns {canvas, calib}: calib = the cell area as fractions of the canvas.
function chartToTrackerCanvas() {
  const longest = Math.max(editor.cols, editor.rows * editor.cellAspect);
  const cs = Math.max(6, Math.min(24, Math.floor(TRACK_IMG_MAX_PX / longest)));
  const gw = editor.cols * cs, gh = editor.rows * cellHeight(cs);
  const c = document.createElement('canvas');
  c.width = gw + 1;       // +1 px so that the last grid line is not cut off
  c.height = gh + 1;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, c.width, c.height);
  renderChart(ctx, cs);   // numbers are drawn outside the canvas and are clipped away
  return { canvas: c, calib: { xFrac: 0, yFrac: 0, wFrac: gw / c.width, hFrac: gh / c.height } };
}

// "Neulo / Virkkaa tämä" button in the editor
function trackEditorChart() {
  if (!editor.cells) return;
  const s = trackerSession;
  if (s && s.stage === 'knit' && (s.currentRow || 0) > 0 && !confirm(t('trackReplaceConfirm'))) return;

  const { canvas, calib } = chartToTrackerCanvas();
  setTab('knit');                       // the tracker measures the image, so the tab must be visible

  imageDataUrl = canvas.toDataURL('image/png');
  cachedImg = new Image();
  cachedImg.src = imageDataUrl;
  setDirection('bottom-up');
  setTrackConstruction(editor.construction);
  trackMode = 'grid';
  applyTrackModeUI();
  dismissWelcome();
  showKnitIntro(false);
  document.getElementById('setupPanel').style.display = 'none';
  document.getElementById('calibPanel').style.display = 'none';
  document.getElementById('calibRowCount').value = editor.rows;
  document.getElementById('calibColCount').value = editor.cols;
  const nameEl = document.getElementById('fileName');
  nameEl.textContent = chartFileName('png');
  nameEl.dataset.hasFile = '1';

  cachedImg.onload = () => enterGridTracking({
    calib, rows: editor.rows, cols: editor.cols, keepRow: false,
    runData: { cols: editor.cols, rows: editor.rows, cells: Uint8Array.from(editor.cells), palette: editor.palette.map(p => p.hex.toLowerCase()) },
    session: {
      image: imageDataUrl, fileName: chartFileName('png'), direction: 'bottom-up',
      source: 'editor', construction: trackConstruction,
    },
  });
}
