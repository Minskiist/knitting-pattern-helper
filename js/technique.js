// technique.js – Neulonta / Virkkaus -valitsin
// Plain script (no modules / build step). Shares globals with the other files.
//
// `technique` ('knit' | 'crochet') is declared in i18n.js because t() reads it:
// the crochet texts are the same keys with a "_crochet" suffix.
// The choice is remembered in this browser and copied to editor.technique, so a
// saved chart carries the technique it was made with. Opening a chart switches
// the selector to the chart's technique.

const TECHNIQUE_KEY = 'kph-technique';

function detectTechnique() {
  try {
    const saved = localStorage.getItem(TECHNIQUE_KEY);
    if (saved === 'knit' || saved === 'crochet') return saved;
  } catch (e) { /* storage unavailable */ }
  return 'knit';
}

function updateTechniqueUI() {
  document.documentElement.dataset.technique = technique;
  document.querySelectorAll('.tech-btn').forEach(b => {
    const on = b.dataset.technique === technique;
    b.classList.toggle('active', on);
    b.setAttribute('aria-pressed', on);
  });
}

// opts.fromChart: the chart already has this technique (no need to resave it)
function setTechnique(tech, opts = {}) {
  if (tech !== 'knit' && tech !== 'crochet') return;
  const changed = tech !== technique;
  technique = tech;
  try { localStorage.setItem(TECHNIQUE_KEY, tech); } catch (e) { /* ignore */ }
  editor.technique = tech;
  updateTechniqueUI();
  if (!changed) return;
  applyTranslations();
  if (editor.cells && !opts.fromChart) scheduleAutosave();
}
