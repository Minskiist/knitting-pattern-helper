// color-list.js – Suunnittele: kaavion värit ja langat (määrä, värikoodi, silmukat, nimi, lanka)
// Plain script (no modules / build step). Shares globals with the other files.
//
// Lists the palette colours that the chart uses. The name and yarn typed here belong to the
// colour (editor.palette[i].name / .yarn), so they are stored in the chart file.

const COLOR_NAME_MAX = 40, COLOR_YARN_MAX = 80;
let colorListKey = '';         // which colours the rows on screen are for

// Stitches per palette index, only the colours in use, in palette order: [{i, n}]
function usedColors() {
  const counts = editor.palette.map(() => 0);
  for (const v of editor.cells) counts[v]++;
  return counts.map((n, i) => ({ i, n })).filter(u => u.n);
}

function buildColorList(used) {
  const list = document.getElementById('colorList');
  list.textContent = '';
  const input = (i, field, max) => {
    const el = document.createElement('input');
    el.type = 'text';
    el.maxLength = max;
    el.dataset.field = field;
    el.oninput = () => {
      editor.palette[i][field] = el.value.trim() || null;
      updateEditorUI();
      scheduleAutosave();
    };
    return el;
  };
  for (const { i } of used) {
    const li = document.createElement('li');
    li.dataset.idx = i;
    const dot = document.createElement('i');
    dot.style.background = editor.palette[i].hex;
    const code = document.createElement('code');
    code.textContent = editor.palette[i].hex.toUpperCase();
    const count = document.createElement('span');
    count.className = 'cl-count';
    li.append(dot, code, count, input(i, 'name', COLOR_NAME_MAX), input(i, 'yarn', COLOR_YARN_MAX));
    list.appendChild(li);
  }
}

// Rows are rebuilt only when the colours change, so that typing is not interrupted
function updateColorList() {
  if (!editor.cells) return;
  const used = usedColors(), total = editor.cells.length;
  const key = used.map(u => u.i + editor.palette[u.i].hex).join();
  if (key !== colorListKey) { colorListKey = key; buildColorList(used); }
  document.getElementById('colorCount').textContent = t('clCount').replace('{n}', used.length);
  document.querySelectorAll('#colorList li').forEach((li, k) => {
    const { i, n } = used[k], p = editor.palette[i];
    li.querySelector('.cl-count').textContent = colorAmount(n, total);
    li.querySelectorAll('input').forEach(el => {
      const name = el.dataset.field === 'name';
      if (document.activeElement !== el) el.value = p[el.dataset.field] || '';
      el.placeholder = t(name ? 'clName' : 'clYarn');
      el.setAttribute('aria-label', `${p.hex.toUpperCase()}: ${t(name ? 'clName' : 'clYarn')}`);
    });
  });
}

function colorAmount(n, total) {
  const share = n / total * 100;
  return t('clStitches').replace('{n}', fmtInt(n)).replace('{p}', share < 1 ? '<1' : Math.round(share));
}

// The list as text, e.g. for a shopping list on the phone
function colorListText() {
  const total = editor.cells.length;
  const lines = usedColors().map(({ i, n }) => {
    const p = editor.palette[i], label = paletteLabel(i), hex = p.hex.toUpperCase();
    return [label.toUpperCase() === hex ? null : label, hex, p.yarn, colorAmount(n, total)].filter(Boolean).join(' · ');
  });
  return [`${document.getElementById('edSizeInfo').textContent} · ${document.getElementById('colorCount').textContent}`, ...lines].join('\n');
}

let colorCopyTimer = null;
async function copyColorList() {
  const btn = document.getElementById('colorCopy');
  let key = 'clCopied';
  try { await navigator.clipboard.writeText(colorListText()); } catch (e) { key = 'clCopyFailed'; }
  btn.textContent = t(key);
  clearTimeout(colorCopyTimer);
  colorCopyTimer = setTimeout(() => { btn.textContent = t('clCopy'); }, 2500);
}
