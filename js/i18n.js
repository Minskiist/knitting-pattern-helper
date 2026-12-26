// i18n.js – käännökset (FI / EN) ja kielivalinta
// Plain script (no modules / build step). Shares globals with the other files.

// ── Language (FI / EN) ───────────────────────────────────────────────────
// Every visible text lives here. Add new strings to BOTH languages.
const I18N = {
  fi: {
    appTitle: 'Kaavioapuri',
    techKnit: 'Neulonta',
    techCrochet: 'Virkkaus',
    tabKnit: 'Neulo',
    tabDesign: 'Suunnittele',
    knitIntroTitle: 'Neulo valmiista kaaviosta',
    knitIntroText: 'Lataa kaavion kuva ja seuraa sitä kerros kerrallaan.',
    designIntroTitle: 'Suunnittele oma neulekaavio',
    designIntroText: 'Mitoita kaavio laskimella ja piirrä se editorissa.',
    makeChart: 'Tee kaavio →',
    editorTitle: 'Kaavioeditori',
    edNewGrid: 'Luo uusi ruudukko',
    edEmpty: 'Luo ruudukko yllä tai laskimen Tee kaavio -napilla.',
    edPaint: 'Maalaa',
    edFill: 'Täytä alue',
    edUndo: '↶ Kumoa',
    edClear: 'Tyhjennä',
    edSizeInfo: '{s} silmukkaa × {r} kerrosta',
    edCellInfo: 'Silmukka {s}, kerros {r}',
    edConfirmReplace: 'Uusi ruudukko korvaa nykyisen kaavion. Jatketaanko?',
    colWhite: 'Valkoinen',
    colLightGray: 'Vaaleanharmaa',
    colDarkGray: 'Tummanharmaa',
    colBlack: 'Musta',
    colRed: 'Punainen',
    colBlue: 'Sininen',
    colYellow: 'Keltainen',
    colGreen: 'Vihreä',
    edOpenFile: 'Avaa tiedosto…',
    edSaveFile: 'Tallenna tiedostoksi',
    edSavePng: 'Lataa kuvana (PNG)',
    saveStatusSaved: '✓ Tallennettu tähän selaimeen',
    saveStatusFailed: 'Automaattinen tallennus ei onnistunut – tallenna tiedostoksi.',
    importInvalid: 'Tiedostoa ei voitu avata. Valitse tällä sovelluksella tallennettu kaaviotiedosto (.json).',
    fileBaseName: 'neulekaavio',
    dismiss: 'Sulje',
    phoneNoteTitle: 'Käytätkö puhelinta?',
    phoneNoteText: 'Kaavion rajaaminen ja piirtäminen on helpointa tabletilla tai tietokoneella. Kerrosten seuranta toimii myös puhelimella, kun pidät sen pystyasennossa.',
    welcomeTitle: 'Tervetuloa!',
    welcome1: 'Lataa kaavion kuva ja valitse lukusuunta',
    welcome2: 'Vedä sininen laatikko kaavion päälle ja anna kerrosten määrä',
    welcome3: 'Etene kerros kerrallaan napeilla Seuraava / Edellinen (tai välilyönnillä ja nuolinäppäimillä)',
    setupTitle: 'Lataa kaavio',
    chartImage: 'Kaavion kuva',
    chooseFile: 'Valitse kuva',
    noFile: 'Ei valittua kuvaa',
    rowDirection: 'Lukusuunta',
    bottomUp: 'Alhaalta ylös (tavallinen)',
    topDown: 'Ylhäältä alas',
    nextCalib: 'Seuraavaksi: rajaa kaavio →',
    noFileAlert: 'Valitse ensin kaavion kuva.',
    resumeChart: '↺ Jatka edellistä kaaviota: {name}',
    rowsLabel: 'Kerroksia:',
    stitchesLabel: 'Silmukoita:',
    back: '← Takaisin',
    startKnitting: 'Aloita neulominen →',
    calib1: 'Vedä sininen laatikko kaavioalueen päälle',
    calib2: 'Säädä kokoa kulmista ja reunoista, kunnes se osuu tarkasti',
    calib3: 'Anna kerrosten ja silmukoiden määrä',
    calib4: 'Paina <strong>Aloita neulominen</strong>, kun olet valmis!',
    zoomOut: 'Loitonna (-)',
    zoomIn: 'Lähennä (+)',
    fitWidth: 'Sovita leveyteen',
    row: 'Kerros',
    recalibrate: 'Rajaa uudelleen',
    changeChart: 'Vaihda kaavio',
    chartAlt: 'Neulekaavio',
    trackModeLabel: 'Seurannan muoto',
    modeGrid: 'Ruudukko',
    modeRadial: 'Keskeltä ulospäin',
    shapeLabel: 'Kaavion muoto',
    shapeCircle: 'Ympyrä',
    shapeSquare: 'Neliö',
    radialEven: 'Jaa tasan',
    radial1: 'Vedä keskipiste kaavion keskelle',
    radial2: 'Vedä uloimman kerroksen pistettä, kunnes ääriviiva osuu viimeisen kerroksen reunaan',
    radial3: 'Anna kerrosten määrä. Kerrokset jaetaan tasan, ja yksittäisen kerroksen rajaa voi vetää',
    radialCenterHandle: 'Keskipiste',
    radialOuterHandle: 'Uloimman kerroksen reuna',
    radialRingHandle: 'Kerroksen {n} reuna',
    prev: '← Edellinen',
    next: 'Seuraava →',
    calcTitle: 'Älykäs laskin',
    calcIntro: 'Syötä neuletiheys ja tavoitemitat, niin laskin kertoo, montako silmukkaa ja kerrosta kaavioon tarvitaan.',
    calcGauge: 'Neuletiheys',
    calcTarget: 'Tavoitemitat',
    calcResults: 'Tulokset',
    calcStGaugeL: 'Silmukkaa / 10 cm',
    calcRowGaugeL: 'Kerrosta / 10 cm',
    calcWidthL: 'Leveys (cm)',
    calcHeightL: 'Korkeus (cm)',
    resStitches: 'Silmukoita',
    resRows: 'Kerroksia',
    resGrid: 'Kaavion koko',
    resReal: 'Arvioitu koko',
    calcFillAll: 'Täytä kaikki kentät positiivisilla luvuilla.',
    calcTotal: 'Kaaviossa on noin {n} neulottavaa silmukkaa.',
    calcPattern: 'Kuvio',
    calcMethod: 'Neulontatapa',
    constructionLabel: 'Työtapa',
    readRtl: '← Luetaan oikealta vasemmalle',
    readLtr: 'Luetaan vasemmalta oikealle →',
    edTrack: 'Neulo tämä →',
    trackReplaceConfirm: 'Seuranta on kesken. Korvataanko se tällä kaaviolla?',
    methodRound: 'Suljettuna',
    methodFlat: 'Tasona',
    calcStRepeatL: 'Kuviokerta (s)',
    calcRowRepeatL: 'Kuviokerta (krs)',
    calcEdgeL: 'Reunasilmukat yhteensä',
    optional: 'vapaaehtoinen',
    chooseStitches: 'Valitse silmukkamäärä',
    chooseRows: 'Valitse kerrosmäärä',
    repeatOne: '{n} kuviokerta',
    repeatMany: '{n} kuviokertaa',
    fitsExactly: 'täsmää',
    plusEdge: '+ {n} reunas.',
    calcNote: 'Muista, että kirjoneule ja palmikot joustavat vähemmän kuin sileä neulos. Tee mallitilkku samalla tekniikalla, jolla aiot neuloa.',
    // Virkkaus: nämä avaimet korvaavat saman nimiset neuletekstit (t() hakee ensin avaimen + _crochet)
    tabKnit_crochet: 'Virkkaa',
    edTrack_crochet: 'Virkkaa tämä →',
    knitIntroTitle_crochet: 'Virkkaa valmiista kaaviosta',
    designIntroTitle_crochet: 'Suunnittele oma virkkauskaavio',
    fileBaseName_crochet: 'virkkauskaavio',
    startKnitting_crochet: 'Aloita virkkaaminen →',
    calib4_crochet: 'Paina <strong>Aloita virkkaaminen</strong>, kun olet valmis!',
    chartAlt_crochet: 'Virkkauskaavio',
    calcIntro_crochet: 'Syötä tiheys ja tavoitemitat, niin laskin kertoo, montako silmukkaa ja kerrosta kaavioon tarvitaan.',
    calcGauge_crochet: 'Tiheys',
    calcTotal_crochet: 'Kaaviossa on noin {n} virkattavaa silmukkaa.',
    calcMethod_crochet: 'Virkkaustapa',
    calcNote_crochet: 'Tee mallitilkku samalla tekniikalla, jolla aiot virkata. Monivärisessä virkkauksessa tiheys voi poiketa yksivärisestä.',
  },
  en: {
    appTitle: 'Chart Helper',
    techKnit: 'Knitting',
    techCrochet: 'Crochet',
    tabKnit: 'Knit',
    tabDesign: 'Design',
    knitIntroTitle: 'Knit from a ready-made chart',
    knitIntroText: 'Upload a chart image and follow it row by row.',
    designIntroTitle: 'Design your own knitting chart',
    designIntroText: 'Size your chart with the calculator and draw it in the editor.',
    makeChart: 'Make chart →',
    editorTitle: 'Chart editor',
    edNewGrid: 'Create new grid',
    edEmpty: 'Create a grid above or with the calculator\'s Make chart button.',
    edPaint: 'Paint',
    edFill: 'Fill area',
    edUndo: '↶ Undo',
    edClear: 'Clear',
    edSizeInfo: '{s} stitches × {r} rows',
    edCellInfo: 'Stitch {s}, row {r}',
    edConfirmReplace: 'A new grid will replace your current chart. Continue?',
    colWhite: 'White',
    colLightGray: 'Light grey',
    colDarkGray: 'Dark grey',
    colBlack: 'Black',
    colRed: 'Red',
    colBlue: 'Blue',
    colYellow: 'Yellow',
    colGreen: 'Green',
    edOpenFile: 'Open file…',
    edSaveFile: 'Save as file',
    edSavePng: 'Download image (PNG)',
    saveStatusSaved: '✓ Saved in this browser',
    saveStatusFailed: 'Autosave failed – please save as a file.',
    importInvalid: 'Could not open the file. Choose a chart file (.json) saved with this app.',
    fileBaseName: 'knitting-chart',
    dismiss: 'Dismiss',
    phoneNoteTitle: 'Using a phone?',
    phoneNoteText: 'Marking the chart area and drawing are easiest on a tablet or computer. Following rows also works on a phone when you hold it upright.',
    welcomeTitle: 'Welcome!',
    welcome1: 'Upload your chart image and pick a reading direction',
    welcome2: 'Drag the blue box to cover the chart area and enter your row count',
    welcome3: 'Use Next / Prev (or Space / Arrow keys) to follow along row by row',
    setupTitle: 'Set up your pattern',
    chartImage: 'Chart image',
    chooseFile: 'Choose image',
    noFile: 'No image chosen',
    rowDirection: 'Reading direction',
    bottomUp: 'Bottom to top (standard)',
    topDown: 'Top to bottom',
    nextCalib: 'Next: Set chart area →',
    noFileAlert: 'Please choose a chart image first.',
    resumeChart: '↺ Continue previous chart: {name}',
    rowsLabel: 'Rows:',
    stitchesLabel: 'Stitches:',
    back: '← Back',
    startKnitting: 'Start knitting →',
    calib1: 'Drag the blue box to cover the chart area',
    calib2: 'Resize with the corner & edge handles until it fits precisely',
    calib3: 'Enter your row count and stitch count',
    calib4: 'Click <strong>Start knitting</strong> when you\'re ready!',
    zoomOut: 'Zoom out (-)',
    zoomIn: 'Zoom in (+)',
    fitWidth: 'Fit width',
    row: 'Row',
    recalibrate: 'Recalibrate',
    changeChart: 'Change chart',
    chartAlt: 'Knitting chart',
    trackModeLabel: 'Tracking style',
    modeGrid: 'Grid',
    modeRadial: 'From the centre out',
    shapeLabel: 'Chart shape',
    shapeCircle: 'Circle',
    shapeSquare: 'Square',
    radialEven: 'Split evenly',
    radial1: 'Drag the centre marker to the middle of the chart',
    radial2: 'Drag the outer handle until the outline meets the edge of the last round',
    radial3: 'Enter the number of rounds. Rounds are split evenly; drag a ring handle if one is taller or shorter',
    radialCenterHandle: 'Centre',
    radialOuterHandle: 'Edge of the outermost round',
    radialRingHandle: 'Edge of round {n}',
    prev: '← Prev',
    next: 'Next →',
    calcTitle: 'Smart calculator',
    calcIntro: 'Enter your gauge and target measurements to see how many stitches and rows your chart needs.',
    calcGauge: 'Gauge',
    calcTarget: 'Target size',
    calcResults: 'Results',
    calcStGaugeL: 'Stitches / 10 cm',
    calcRowGaugeL: 'Rows / 10 cm',
    calcWidthL: 'Width (cm)',
    calcHeightL: 'Height (cm)',
    resStitches: 'Stitches',
    resRows: 'Rows',
    resGrid: 'Chart size',
    resReal: 'Estimated size',
    calcFillAll: 'Fill in all fields with positive numbers.',
    calcTotal: 'This chart has about {n} stitches to knit.',
    calcPattern: 'Pattern',
    calcMethod: 'Knitting method',
    constructionLabel: 'Work method',
    readRtl: '← Read right to left',
    readLtr: 'Read left to right →',
    edTrack: 'Knit this →',
    trackReplaceConfirm: 'You have a chart in progress. Replace it with this chart?',
    methodRound: 'In the round',
    methodFlat: 'Flat',
    calcStRepeatL: 'Repeat (stitches)',
    calcRowRepeatL: 'Repeat (rows)',
    calcEdgeL: 'Edge stitches in total',
    optional: 'optional',
    chooseStitches: 'Choose stitch count',
    chooseRows: 'Choose row count',
    repeatOne: '{n} repeat',
    repeatMany: '{n} repeats',
    fitsExactly: 'exact fit',
    plusEdge: '+ {n} edge',
    calcNote: 'Remember that colourwork and cables have less stretch than plain stockinette. Knit your swatch in the same technique you plan to use.',
    // Crochet: these keys replace the knitting texts with the same name (t() looks up key + _crochet first)
    tabKnit_crochet: 'Crochet',
    edTrack_crochet: 'Crochet this →',
    knitIntroTitle_crochet: 'Crochet from a ready-made chart',
    designIntroTitle_crochet: 'Design your own crochet chart',
    fileBaseName_crochet: 'crochet-chart',
    startKnitting_crochet: 'Start crocheting →',
    calib4_crochet: 'Click <strong>Start crocheting</strong> when you\'re ready!',
    chartAlt_crochet: 'Crochet chart',
    calcTotal_crochet: 'This chart has about {n} stitches to crochet.',
    calcMethod_crochet: 'Crochet method',
    calcNote_crochet: 'Crochet your swatch in the same technique you plan to use. Multicolour crochet can have a different gauge than single-colour.',
  },
};

let lang = 'fi';
// Selected technique ('knit' | 'crochet'); set by setTechnique() in technique.js
let technique = 'knit';
const t = key => {
  const own = I18N[lang] || {};
  if (technique === 'crochet') {
    const v = own[key + '_crochet'] ?? I18N.en[key + '_crochet'];
    if (v !== undefined) return v;
  }
  return own[key] ?? I18N.en[key] ?? key;
};
const locale = () => (lang === 'fi' ? 'fi-FI' : 'en-GB');

function detectLanguage() {
  try {
    const saved = localStorage.getItem('kph-lang');
    if (saved && I18N[saved]) return saved;
  } catch (e) { /* storage unavailable */ }
  const nav = (navigator.language || 'en').toLowerCase();
  return nav.startsWith('fi') ? 'fi' : 'en';
}

function setLanguage(newLang) {
  if (!I18N[newLang]) return;
  lang = newLang;
  try { localStorage.setItem('kph-lang', newLang); } catch (e) { /* ignore */ }
  applyTranslations();
}

function applyTranslations() {
  document.documentElement.lang = lang;
  document.querySelectorAll('[data-i18n]').forEach(el => {
    if (el.id === 'fileName' && el.dataset.hasFile) return;
    el.textContent = t(el.dataset.i18n);
  });
  document.querySelectorAll('[data-i18n-html]').forEach(el => el.innerHTML = t(el.dataset.i18nHtml));
  document.querySelectorAll('[data-i18n-title]').forEach(el => el.title = t(el.dataset.i18nTitle));
  document.querySelectorAll('[data-i18n-alt]').forEach(el => el.alt = t(el.dataset.i18nAlt));
  document.querySelectorAll('[data-i18n-placeholder]').forEach(el => el.placeholder = t(el.dataset.i18nPlaceholder));
  document.querySelectorAll('.lang-btn').forEach(b => {
    const on = b.dataset.lang === lang;
    b.classList.toggle('active', on);
    b.setAttribute('aria-pressed', on);
  });
  updateCalculator();
  updateEditorUI();
  if (document.getElementById('viewer').style.display === 'flex') updateHighlight();
  updateResumeButton();
  if (typeof refreshRadialLabels === 'function') refreshRadialLabels();
}


