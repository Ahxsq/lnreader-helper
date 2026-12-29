/* LNReader multi-language: MAIN CODE. Paste order: lnreader-1-levels.js (word levels + font), then THIS file. */
(function lnrMain() {
  /* ===================== YOUR SAVED SETTINGS =====================
     To save for good: ⚙ → Dictionary → "Copy all settings as code", then paste it OVER THE 2 LINES below (PRESET / USER_PRESET). */
  var PRESET = {};
  var USER_PRESET = {};
  /* ===================== end of saved settings ===================== */

  /* >>> CHANGE THE FONT HERE <<<
     ''                            Patrick Hand (needs lnreader-1-levels.js pasted before this file), or the data file font
     'data:font/ttf;base64,...'    your own font file, embedded (works offline)
     'Caveat'                      a Google Fonts name or a direct file link (only if the app allows loading it) */
  var MY_FONT = '';
  var D = window.__LNR_DATA || {};   // optional data file (colors, realm words, font)
  /* ---- font: built from MY_FONT above; re-added if the app replaces the page or its <head> ---- */
  var FONT_B64 = MY_FONT || D.font || builtInFont();
  (function fontBoot() {
    if (!FONT_B64) return;
    var FB = window.__lnrFB;
    if (!FB) {
      FB = window.__lnrFB = {};
      var src = MY_FONT, head = '';
      if (!src) src = D.font ? 'data:font/woff;base64,' + D.font : 'data:font/woff;base64,' + FONT_B64;
      var isFile = /^(data:|https?:|file:)/i.test(src);
      if (isFile) head = "@font-face{font-family:'LnrFont';font-display:swap;src:url('" + src + "')}";
      else head = "@import url('https://fonts.googleapis.com/css2?family=" + encodeURIComponent(src).replace(/%20/g, '+') + "&display=swap');";   // a Google Font, or a font installed on the phone
      FB.stack = isFile ? "'LnrFont',sans-serif" : "'" + src.replace(/'/g, '') + "',sans-serif";
      FB.sel = '#LNReader-chapter,#LNReader-chapter *';
      FB.ensure = function () {
        if (!document.head) return;
        var st = document.getElementById('lnr-font-style');
        if (!st) { st = document.createElement('style'); st.id = 'lnr-font-style'; }
        var css = head + (window.__lnrFontOn === false ? '' : FB.sel + '{font-family:' + FB.stack + ' !important}');
        if (st.textContent !== css) st.textContent = css;
        if (!st.isConnected) document.head.appendChild(st);
      };
      setInterval(FB.ensure, 2000);
    }
    FB.ensure();
  })();
  /* if the code runs before the page is ready (no body / head / chapter yet) wait and retry instead of failing until the next refresh */
  if (!window.__lnrApp && !(document.body && document.head && (document.getElementById('LNReader-chapter') || document.readyState === 'complete'))) {
    if (!lnrMain.ctx) {
      lnrMain.ctx = {};
      ['chapterName', 'novelName', 'chapterId', 'novelId', 'chapterNumber', 'pluginId'].forEach(function (n) {
        try { var v = eval('typeof ' + n + ' !== "undefined" ? ' + n + ' : undefined'); if (v != null && typeof v !== 'object') lnrMain.ctx[n] = v; } catch (e) {}
      });
    }
    lnrMain.n = (lnrMain.n || 0) + 1;
    if (lnrMain.n < 80) setTimeout(lnrMain, 250);
    return;
  }
  var APP_KEY = '__lnrApp';

  /* --- Chapter variables the app passes to the code (if present) --- */
  var CTX = {};
  ['chapterName', 'novelName', 'chapterId', 'novelId', 'chapterNumber', 'pluginId'].forEach(function (n) {
    try {
      var v = eval('typeof ' + n + ' !== "undefined" ? ' + n + ' : undefined');
      if (v != null && typeof v !== 'object') CTX[n] = v;
    } catch (e) {}
  });
  try { var pc = lnrMain.ctx; if (pc) for (var q in pc) if (!(q in CTX)) CTX[q] = pc[q]; } catch (e) {}
  /* The app re-runs the code for every chapter added in infinite mode:
     if the code already ran, we only re-scan without repeating anything */
  if (window[APP_KEY]) { window.__LNR_OFF = null; try { window[APP_KEY].onExec(CTX); } catch (e) {} return; }
  /* registered immediately: even if something fails later, a re-run only re-scans (no duplicate listeners) */
  window[APP_KEY] = {
    onExec: function (ctx) { try { rescan(); } catch (e) {} },
    rescan: function () { try { rescan(); } catch (e) {} }
  };

  var DEBUG = false;  // false to hide the status bar
  var bn = 0;
  function banner(msg, bg) {
    try {
      var d = document.createElement('div');
      d.className = 'lnr-ui';
      d.style.cssText = 'position:fixed;left:0;right:0;top:' + (bn * 24) + 'px;z-index:99999;background:' + bg + ';color:#fff;font:12px sans-serif;padding:4px;direction:ltr;text-align:center;';
      d.textContent = msg; bn++;
      (document.body || document.documentElement).appendChild(d);
      setTimeout(function () { try { d.remove(); } catch (e) {} bn = Math.max(0, bn - 1); }, 4000);
    } catch (e) {}
  }
  try {

  /* ================= Settings ================= */
  var COLORS = D.colors || { realms: '#FF9F43' }, SOFTCAT = D.soft || {};   // from part 5

  var GLOSSARY = D.glossary || {};   // from part 5 (all category words)
  var BLOCK = [];             // words you never want colored
  var CHAR_AUTO = false;      // false = a CHARACTER is colored only if it is in the word list / your added names / has an honorific (Eiji-kun) or a title (Duke Albrecht). true = any capitalized name (old behavior)
  var MAX_SELECT = 1500;
  var LANGS = [["af","Afrikaans","Afrikaans"],["sq","Albanian","Shqip"],["am","Amharic","አማርኛ"],["ar","Arabic","العربية"],["hy","Armenian","Հայերեն"],["as","Assamese","অসমীয়া"],["ay","Aymara","Aymar aru"],["az","Azerbaijani","Azərbaycan"],["bm","Bambara","Bamanankan"],["eu","Basque","Euskara"],["be","Belarusian","Беларуская"],["bn","Bengali","বাংলা"],["bho","Bhojpuri","भोजपुरी"],["bs","Bosnian","Bosanski"],["bg","Bulgarian","Български"],["ca","Catalan","Català"],["ceb","Cebuano","Cebuano"],["zh-CN","Chinese (Simplified)","简体中文"],["zh-TW","Chinese (Traditional)","繁體中文"],["co","Corsican","Corsu"],["hr","Croatian","Hrvatski"],["cs","Czech","Čeština"],["da","Danish","Dansk"],["dv","Dhivehi","ދިވެހި"],["doi","Dogri","डोगरी"],["nl","Dutch","Nederlands"],["en","English","English"],["eo","Esperanto","Esperanto"],["et","Estonian","Eesti"],["ee","Ewe","Eʋegbe"],["tl","Filipino","Filipino"],["fi","Finnish","Suomi"],["fr","French","Français"],["fy","Frisian","Frysk"],["gl","Galician","Galego"],["ka","Georgian","ქართული"],["de","German","Deutsch"],["el","Greek","Ελληνικά"],["gn","Guarani","Avañe'ẽ"],["gu","Gujarati","ગુજરાતી"],["ht","Haitian Creole","Kreyòl ayisyen"],["ha","Hausa","Hausa"],["haw","Hawaiian","ʻŌlelo Hawaiʻi"],["iw","Hebrew","עברית"],["hi","Hindi","हिन्दी"],["hmn","Hmong","Hmoob"],["hu","Hungarian","Magyar"],["is","Icelandic","Íslenska"],["ig","Igbo","Igbo"],["ilo","Ilocano","Ilokano"],["id","Indonesian","Bahasa Indonesia"],["ga","Irish","Gaeilge"],["it","Italian","Italiano"],["ja","Japanese","日本語"],["jw","Javanese","Basa Jawa"],["kn","Kannada","ಕನ್ನಡ"],["kk","Kazakh","Қазақ тілі"],["km","Khmer","ខ្មែរ"],["rw","Kinyarwanda","Kinyarwanda"],["gom","Konkani","कोंकणी"],["ko","Korean","한국어"],["kri","Krio","Krio"],["ku","Kurdish (Kurmanji)","Kurdî"],["ckb","Kurdish (Sorani)","کوردی"],["ky","Kyrgyz","Кыргызча"],["lo","Lao","ລາວ"],["la","Latin","Latina"],["lv","Latvian","Latviešu"],["ln","Lingala","Lingála"],["lt","Lithuanian","Lietuvių"],["lg","Luganda","Luganda"],["lb","Luxembourgish","Lëtzebuergesch"],["mk","Macedonian","Македонски"],["mai","Maithili","मैथिली"],["mg","Malagasy","Malagasy"],["ms","Malay","Bahasa Melayu"],["ml","Malayalam","മലയാളം"],["mt","Maltese","Malti"],["mi","Maori","Māori"],["mr","Marathi","मराठी"],["mni-Mtei","Meiteilon (Manipuri)","ꯃꯤꯇꯩꯂꯣꯟ"],["lus","Mizo","Mizo ṭawng"],["mn","Mongolian","Монгол"],["my","Myanmar (Burmese)","မြန်မာ"],["ne","Nepali","नेपाली"],["no","Norwegian","Norsk"],["ny","Nyanja (Chichewa)","Chichewa"],["or","Odia (Oriya)","ଓଡ଼ିଆ"],["om","Oromo","Afaan Oromoo"],["ps","Pashto","پښتو"],["fa","Persian","فارسی"],["pl","Polish","Polski"],["pt","Portuguese","Português"],["pa","Punjabi","ਪੰਜਾਬੀ"],["qu","Quechua","Runasimi"],["ro","Romanian","Română"],["ru","Russian","Русский"],["sm","Samoan","Gagana Samoa"],["sa","Sanskrit","संस्कृतम्"],["gd","Scots Gaelic","Gàidhlig"],["nso","Sepedi","Sepedi"],["sr","Serbian","Српски"],["st","Sesotho","Sesotho"],["sn","Shona","chiShona"],["sd","Sindhi","سنڌي"],["si","Sinhala","සිංහල"],["sk","Slovak","Slovenčina"],["sl","Slovenian","Slovenščina"],["so","Somali","Soomaali"],["es","Spanish","Español"],["su","Sundanese","Basa Sunda"],["sw","Swahili","Kiswahili"],["sv","Swedish","Svenska"],["tg","Tajik","Тоҷикӣ"],["ta","Tamil","தமிழ்"],["tt","Tatar","Татар"],["te","Telugu","తెలుగు"],["th","Thai","ไทย"],["ti","Tigrinya","ትግርኛ"],["ts","Tsonga","Xitsonga"],["tr","Turkish","Türkçe"],["tk","Turkmen","Türkmen"],["ak","Twi (Akan)","Twi"],["uk","Ukrainian","Українська"],["ur","Urdu","اردو"],["ug","Uyghur","ئۇيغۇرچە"],["uz","Uzbek","Oʻzbek"],["vi","Vietnamese","Tiếng Việt"],["cy","Welsh","Cymraeg"],["xh","Xhosa","isiXhosa"],["yi","Yiddish","ייִדיש"],["yo","Yoruba","Yorùbá"],["zu","Zulu","isiZulu"]];
  var RTL_LANGS = { ar: 1, iw: 1, he: 1, fa: 1, ur: 1, ps: 1, sd: 1, ug: 1, yi: 1, dv: 1, ckb: 1 };
  function TL() { return prefs.tl || deviceLang(); }
  function SL() { return prefs.sl || 'auto'; }
  function deviceLang() {
    var c = String(navigator.language || 'en').slice(0, 2).toLowerCase(); c = c === 'he' ? 'iw' : c;
    return LANGS.some(function (x) { return x[0] === c; }) ? c : 'en';
  }
  function isRtl(c) { return !!RTL_LANGS[c]; }
  function langName(c) {
    if (c === 'auto') return 'Auto-detect';
    for (var i = 0; i < LANGS.length; i++) if (LANGS[i][0] === c) return LANGS[i][1];
    return c;
  }
  function setLang(kind, code) {
    prefs[kind] = code; savePrefs();
    trCache = Object.create(null); inflight = Object.create(null); detSrc = ''; trToken++;
    banner((kind === 'tl' ? 'Translating to: ' : 'Novel language: ') + langName(code), '#067');
  }
  /* language actually spoken in the novel, and whether the English-only extras (level, definition, origin) make sense */
  function novelLang() { var s = SL() === 'auto' ? (detSrc || 'en') : SL(); return s === 'iw' ? 'he' : s === 'jw' ? 'jv' : s; }
  function englishNovel() { return novelLang() === 'en'; }
  var detSrc = '', langOpen = '', langQ = '';

  // Initial values. Once you change something from the ⚙ panel, your choice is what gets saved
  var DEFAULTS = {
    tl: '', sl: 'auto',
    colors: true, emo: false, sex: false, translate: true, auto: true,
    thoughts: true, scene: true, sys: true, junk: true, junkEdge: true, meta: true, rate: true,
    bold: true, font: true, justify: false, amoled: false,
    lh: 0, ps: 0, warm: 0, dim: 0,
    
    hold: 350,          // long-press duration on a word to translate (ms)
    barsHold: true,     // app top/bottom/side bars open ONLY by long press (double tap = translate, scroll = scroll)
    barMs: 500,         // long-press duration for the app bars (ms)
    bubPos: 'auto',
    barPos: 0,          // selection bar position: 0 auto, 1 top, 2 bottom
    cols: {},           // category colors you customized
    gy: 42, gside: 'r', ghide: false,   // ⚙ icon position (percent of height / side / semi-hidden)
    f12: 0, fcustom: true, fsz: 12, fbg: 50, fop: 100, ftx: 100, fbot: 4, fside: 56, fpad: 2, frad: 30,
    fblur: 10, fpadx: 10, fauto: true, gbar: true, nb: 0, fcol: 3, ftop: false, fjust: 1, frt: true, fgap: 6, fv: 2, fcp: true,
    forder: ['bat', 'pct', 'time', 'rt'],
    fhide: false, fhbat: false, fhpct: false, fhtime: false,
    swallow: true,      // tapping to close the selection bar must not open app menus
    hidePop: true,      // hide the app Remove/Replace bar (if part of the page)
    hideSide: false,    // try to hide the sidebar (if part of the page)
    ttsApp: true,       // speak through the app's own text-to-speech (works offline)
    lockBars: true,     // block the app top/bottom/side bars from opening during translation
    hideTb: true,       // hide the native Copy/Share/Select-all floating toolbar (the word stays highlighted)
    bAuto: true, bSec: 2, bExtra: 1, bTouch: true, bTheme: true, bsz: 13, bfont: 'sans', bOp: 97, bDot: true, bidi: true, gest: 'dbl',
    lvl: true, cdef: true, etym: true, slang: true, tapName: true, catOff: {},
    hardMark: true, bv: 1,
    autoCopy: false     // copy the settings code automatically when the ⚙ panel is closed with unsaved changes
  };
  var RESET_PREFS = false;
  // PRESET / USER_PRESET (your saved settings) are now at the very top of this file

  // short paragraphs hidden anywhere (site ads)
  var JUNK = [
    /\b[\w-]*(novel|wuxia|readnovel|mtl)[\w-]*\.(com|net|org|io|me|cc|co)\b/i,
    /if you find any errors/i,
    /(patreon|ko-fi)\.com/i,
    /support (us|the translator) (on|at|via) (patreon|ko-?fi|paypal)/i
  ];
  // lines hidden only if at the start of the chapter (first 2 lines) or the end (last 5 lines) — so we do not touch the story
  var JUNK_EDGE = [
    /^\s*(please\s+)?follow (me|us) (on|at|via)\b/i,
    /follow (me|us) (on|at|via) (twitter|facebook|instagram|patreon|discord|ko-?fi|tumblr|my (site|page|blog|channel|patreon)|our (site|page|channel))/i,
    /(this|the) chapter (was|is) (taken|translated|ripped|copied|posted|brought|provided|sourced) (from|by|on)/i,
    /(taken|copied|stolen|sourced) from (the )?(website|site|\w+\.(com|net|org))/i,
    /(there )?(was|is|were) (an? )?(ad|ads|advertisement|advertisements) (here|below|above)/i,
    /\b(ad|ads|advertisement)s?\s*(here|space|placeholder)\b/i,
    /(join|visit) (our|my|the) (discord|telegram|website|site|patreon)/i,
    /^\s*(translated|translator|edited|editor|proofread(ed)?|tl|ed|pr)\s*(by)?\s*[:：-]/i,
    /^\s*(translated|edited|proofread(ed)?) by\b/i,
    /^\s*[<>«»]*\s*(next|previous|prev)\s+chapter\s*[<>«»]*\s*$/i,
    /^\s*(table of contents|toc)\s*$/i,
    /^\s*https?:\/\/\S+\s*$/i,
    /please (read|support|visit).{0,40}(official|original)/i
  ];

  /* ---- Emotion and sensitive-word dictionaries (just words for coloring and classification) ---- */
  var SEX3 = D.sex3, SEX2 = D.sex2, SEX1 = D.sex1;   // from part 5
  function mkRe(list) { if (!list || !list.length) return /(?!)/g; return new RegExp('(?<![A-Za-z])(?:' + list.join('|') + ')(?![A-Za-z])', 'gi'); }
  var sex3Re = mkRe(SEX3), sex2Re = mkRe(SEX2), sex1Re = mkRe(SEX1);

  function set(s) { var o = {}; s.split(' ').forEach(function (w) { if (w) o[w.toLowerCase()] = 1; }); return o; }
  var TITLES = set('lord lady master elder senior junior young old brother sister father mother king queen prince princess emperor empress sir miss mister mr mrs madam doctor dr captain general teacher professor saint patriarch ancestor uncle aunt grandpa grandma boss');
  var HON = /-(?:sama|san|kun|chan|senpai|sempai|sensei|dono|nim|ssi|gege|didi|jiejie|meimei|shixiong|shijie|shifu|laoshi)$/i;
  var blocked = set(BLOCK.join(' '));
  /* ---- extra vocabulary (accuracy): appended to the sets above ---- */
  (function () {
    function addTo(o, str) { str.split(' ').forEach(function (w) { if (w) o[w.toLowerCase()] = 1; }); }
    /* Titles / honorific words: a candidate made only of these is not a name; "Duke Albrecht" becomes a certain character */
    addTo(TITLES, 'senpai sensei kouhai sempai shifu shixiong shijie shidi shimei shizun laoshi gege jiejie didi meimei dage daoist taoist monk abbot duke duchess earl count countess baron baroness marquis viscount knight sage hero heroine commander colonel major sergeant lieutenant admiral chief principal headmaster dean director chairman president minister mayor governor senator judge inspector detective officer agent nurse coach deputy majesty highness excellency lordship ladyship grace');
  })();

  /* ================= Storage ================= */
  var KEY = 'lnr_names_v2', UKEY = 'lnr_user_v2', PKEY = 'lnr_prefs_v1';
  var learned = {}, known = {}, termRe = null;
  var user = { fx: {}, terms: {}, block: {}, custom: {}, rep: [], del: [], keep: {}, palette: ['#FF6B6B', '#FFD93D', '#6BCB77', '#4D96FF', '#C77DFF', '#FF9F43', '#2EC4B6', '#F78FB3'] };
  var prefs = {}, readSecs = {}, storageOK = false;
  var TSKEY = 'lnr_ts_v1', LTS = 0, presetWins = false, EMB = { p: null, u: null };
  var PRESET_TS = Math.max(+(PRESET && PRESET._ts) || 0, +(USER_PRESET && USER_PRESET._ts) || 0);
  (function () {
    var k;
    for (k in DEFAULTS) prefs[k] = JSON.parse(JSON.stringify(DEFAULTS[k]));
    for (k in PRESET) if (k in DEFAULTS) prefs[k] = PRESET[k];
    (function (u) {
      ['terms', 'block', 'custom', 'keep', 'fx'].forEach(function (f) { if (u[f]) for (var x in u[f]) user[f][x] = u[f][x]; });
      (u.rep || []).forEach(function (x) { user.rep.push(x); });
      (u.del || []).forEach(function (x) { if (user.del.indexOf(x) < 0) user.del.push(x); });
      (u.palette || []).forEach(function (x) { if (palIndex(palHex(x)) < 0) user.palette.push(x); });
    })(USER_PRESET);
    try { EMB.p = JSON.parse(JSON.stringify(exportPrefs())); EMB.u = JSON.parse(JSON.stringify(exportUser())); } catch (e) {}   // what the code at the top reproduces
    try {
      if (RESET_PREFS) localStorage.removeItem(PKEY);
      LTS = +localStorage.getItem(TSKEY) || 0;
      presetWins = PRESET_TS > LTS;   // the code you pasted is newer than what this phone saved: the code wins
      var sp = JSON.parse(localStorage.getItem(PKEY) || 'null');
      if (presetWins) sp = null;
      if (sp) for (k in sp) if (k in DEFAULTS) prefs[k] = sp[k];
      if (sp && !('fv' in sp)) { prefs.fjust = 1; prefs.fgap = 6; prefs.fv = 2; }   // one-time: tighter bar spacing
      if (sp && !('bv' in sp)) { prefs.bSec = 2; }   // v19 one-time: the bar hides 2 s after the translation appears
      if (!prefs.nb) { prefs.fgap = 8; prefs.fbg = 45; prefs.fop = 100; prefs.frt = false; prefs.fcustom = true; prefs.nb = 1; }
      learned = JSON.parse(localStorage.getItem(KEY) || '{}') || {};
      var uu = JSON.parse(localStorage.getItem(UKEY) || localStorage.getItem('lnr_user_v1') || 'null');
      if (presetWins) uu = null;
      if (uu) for (k in uu) if (k in user) user[k] = uu[k];
      localStorage.setItem('lnr_probe', '1');
      storageOK = localStorage.getItem('lnr_probe') === '1';
    } catch (e) {}
  })();
  /* ---- Font: handled by the bootstrap at the top of the file (window.__lnrFB) ---- */
  function ensureFont() { try { window.__lnrFontOn = !!prefs.font; if (window.__lnrFB) window.__lnrFB.ensure(); } catch (e) {} }
  ensureFont();
  /* what goes into the code you paste at the top (settings + dictionary), and when it last changed */
  function canon(o) {
    if (Array.isArray(o)) return '[' + o.map(canon).join(',') + ']';
    if (o && typeof o === 'object') return '{' + Object.keys(o).sort().map(function (k) { return JSON.stringify(k) + ':' + canon(o[k]); }).join(',') + '}';
    return JSON.stringify(o);
  }
  function exportPrefs() { var d = {}; Object.keys(prefs).forEach(function (k) { if (JSON.stringify(prefs[k]) !== JSON.stringify(DEFAULTS[k])) d[k] = prefs[k]; }); return d; }
  function exportUser() { return { fx: user.fx, terms: user.terms, block: user.block, custom: user.custom, keep: user.keep, rep: user.rep, del: user.del, palette: user.palette }; }
  var lastCur = canon([exportPrefs(), exportUser()]);
  function touchTs() {
    try {
      var s = canon([exportPrefs(), exportUser()]);
      if (s !== lastCur) { lastCur = s; LTS = Date.now(); localStorage.setItem(TSKEY, String(LTS)); }
    } catch (e) {}
    try { codeDirtyUpdate(); } catch (e) {}
  }
  function savePrefs() { try { localStorage.setItem(PKEY, JSON.stringify(prefs)); } catch (e) {} touchTs(); }
  function saveAll() {
    try { localStorage.setItem(UKEY, JSON.stringify(user)); localStorage.setItem(KEY, JSON.stringify(learned)); } catch (e) {}
    touchTs();
  }
  /* ---- Saved versions of your settings: save now, go back one step, restore from the history list ---- */
  var SNKEY = 'lnr_snaps_v1', snaps = [], snapPos = null;
  var SNLAB = { manual: 'Saved', auto: 'Auto', 'before undo': 'Before undo', 'before restore': 'Before restore', 'before import': 'Before import' };
  try { snaps = JSON.parse(localStorage.getItem(SNKEY) || '[]') || []; if (!Array.isArray(snaps)) snaps = []; } catch (e) { snaps = []; }
  function snapState() {
    return JSON.stringify({ p: prefs, u: { terms: user.terms, block: user.block, custom: user.custom, keep: user.keep, rep: user.rep, del: user.del, palette: user.palette } });
  }
  function snapWrite() { try { localStorage.setItem(SNKEY, JSON.stringify(snaps)); return true; } catch (e) { return false; } }
  function snapFind(s) { for (var i = snaps.length - 1; i >= 0; i--) if (snaps[i].s === s) return i; return -1; }
  function snapAdd(label) {
    var s = snapState(), i = snapFind(s);
    if (i >= 0) return i;
    snaps.push({ t: Date.now(), l: label, s: s });
    if (snaps.length > 15) { snaps.shift(); if (snapPos !== null) snapPos = Math.max(0, snapPos - 1); }
    snapWrite();
    return snaps.length - 1;
  }
  function snapTime(t) {
    var d = new Date(t); function z(n) { return n < 10 ? '0' + n : '' + n; }
    return z(d.getHours()) + ':' + z(d.getMinutes()) + '  ' + z(d.getDate()) + '/' + z(d.getMonth() + 1);
  }
  function snapApply(i) {
    var d; try { d = JSON.parse(snaps[i].s); } catch (e) { return false; }
    var k, f;
    for (k in d.p) if (k in DEFAULTS) prefs[k] = d.p[k];
    ['terms', 'block', 'custom', 'keep'].forEach(function (g) {
      for (f in user[g]) delete user[g][f];
      for (f in (d.u[g] || {})) user[g][f] = d.u[g][f];
    });
    ['rep', 'del', 'palette'].forEach(function (g) {
      user[g].length = 0;
      (d.u[g] || []).forEach(function (x) { user[g].push(x); });
    });
    snapPos = i;
    savePrefs(); saveAll(); buildRe(); run(true); applyAll();
    return true;
  }
  function snapSave() {
    var i = snapAdd('manual');
    snaps[i].l = 'manual'; snaps[i].t = Date.now(); snapPos = i;
    var ok = snapWrite();
    banner(ok ? 'Saved (' + snaps.length + ' versions kept)' : 'Could not save: storage is not working', ok ? '#067' : '#c00');
  }
  function snapBack() {
    if (!snaps.length) { banner('Nothing saved yet: press "Save settings now" first', '#c60'); return; }
    var ref = (snapPos !== null && snaps[snapPos]) ? snapPos : snaps.length - 1;
    var refS = snaps[ref].s;
    if (refS !== snapState()) { snapAdd('before undo'); ref = snapFind(refS); }   // you have edits after the last saved point: go back to it (the edits stay in the list)
    else if (ref === 0) { banner('No earlier version', '#c60'); return; }
    else ref--;
    if (snapApply(ref)) banner('Went back one step (' + snapTime(snaps[ref].t) + ')', '#067');
  }
  function snapGo(s) {
    snapAdd('before restore');
    var i = snapFind(s);
    if (i >= 0 && snapApply(i)) banner('Restored (' + snapTime(snaps[i].t) + ')', '#067');
  }
  function isBlocked(t) { var l = t.toLowerCase(); return blocked[l] || user.block[l]; }
  function colorOf(cat) { return (prefs.cols && prefs.cols[cat]) || COLORS[cat]; }
  /* Saved colors: a plain '#hex' string, or { c: '#hex', n: 'name' }. Stored globally, so they appear in every novel */
  function palHex(x) { return typeof x === 'string' ? x : ((x && x.c) || '#888888'); }
  function palName(x) { return typeof x === 'string' ? '' : ((x && x.n) || ''); }
  function palIndex(hex) {
    for (var i = 0; i < user.palette.length; i++) if (palHex(user.palette[i]).toLowerCase() === String(hex).toLowerCase()) return i;
    return -1;
  }
  function palAdd(hex, name) {
    name = (name || '').replace(/\s+/g, ' ').trim().slice(0, 24);
    var i = palIndex(hex);
    if (i >= 0) { if (name) user.palette[i] = { c: palHex(user.palette[i]), n: name }; }
    else {
      user.palette.push(name ? { c: hex, n: name } : hex);
      if (user.palette.length > 40) {
        var j = 0;
        while (j < user.palette.length - 1 && palName(user.palette[j])) j++;
        if (j >= user.palette.length - 1) j = 0;
        user.palette.splice(j, 1);
      }
    }
    saveAll();
  }
  function el(tag, css, text) {
    var e = document.createElement(tag);
    if (css) e.style.cssText = css;
    if (text != null) e.textContent = text;
    return e;
  }
  function ui(e) { e.className = (e.className ? e.className + ' ' : '') + 'lnr-ui'; return e; }

  var manual = {};
  ((window.__LNR_X && window.__LNR_X.color) || []).forEach(function (t) { manual[t] = 'terms'; });
  Object.keys(GLOSSARY).forEach(function (cat) { GLOSSARY[cat].forEach(function (t) { manual[t] = cat; }); });
  function mergeKnown() {
    known = Object.create(null);
    Object.keys(learned).forEach(function (t) {
      if (!CHAR_AUTO && learned[t] === 'characters') {   // names remembered by the old open detector: keep only honorific / titled ones
        var ws = t.split(/[ \u00A0]+/);
        if (!(ws.some(function (w) { return HON.test(w); }) || (ws.length > 1 && TITLES[ws[0].toLowerCase()]))) return;
      }
      known[t] = learned[t];
    });
    Object.keys(manual).forEach(function (t) { known[t] = manual[t]; });
    Object.keys(user.terms).forEach(function (t) { known[t] = user.terms[t]; });
  }
  function own(o, k) { return o && Object.prototype.hasOwnProperty.call(o, k) ? o[k] : undefined; }
  function esc(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
  function buildRe() {
    mergeKnown();
    var terms = Object.keys(known).filter(function (t) { return t && !isBlocked(t); });
    if (!terms.length) { termRe = null; return; }
    terms.sort(function (a, b) { return b.length - a.length; });
    function trie(list) {
      var root = {};
      list.forEach(function (t) { var n = root; Array.from(t).forEach(function (ch) { n = n[ch] || (n[ch] = {}); }); n['\u0000'] = 1; });
      function emit(n, lastLetter) {
        var alts = Object.keys(n).filter(function (k) { return k !== '\u0000'; }).map(function (k) { return esc(k) + emit(n[k], /[A-Za-z]/.test(k)); });
        if (n['\u0000']) alts.push(lastLetter ? '(?![A-Za-z])' : '');
        return alts.length === 1 ? alts[0] : '(?:' + alts.join('|') + ')';
      }
      return emit(root, false);
    }
    var tA = terms.filter(function (t) { return /^[A-Za-z]/.test(t); }), tB = terms.filter(function (t) { return !/^[A-Za-z]/.test(t); }), parts = [];
    if (tA.length) parts.push('(?<![A-Za-z])' + trie(tA));
    if (tB.length) parts.push(trie(tB));
    termRe = new RegExp(parts.join('|'), 'gu');
  }
  buildRe();

  var UNI = true;
  try { new RegExp('\\p{Lu}', 'u'); } catch (e) { UNI = false; }
  var AL = UNI ? '\\p{L}' : 'A-Za-z\u00C0-\u00FF';
  var cleanRe = new RegExp('^[^' + AL + '0-9]+|[^' + AL + '0-9]+$', UNI ? 'gu' : 'g');
  /* ---- Arc / event / work-title patterns: work for translations of Chinese, Japanese and Korean novels without a word list ---- */
  function edgeTrim(t) { return (t || '').replace(/[\s\u00A0]+/g, ' ').trim().replace(cleanRe, ''); }
  function cleanTerm(t) { return edgeTrim(t).replace(/['’]s$/, ''); }

  /* ================= Text analysis ================= */
  function analyze(text, nodeStart) {
    var out = [], masked = text, m;
    function mask(s, e) { masked = masked.slice(0, s) + new Array(e - s + 1).join('_') + masked.slice(e); }
    if (termRe) {
      termRe.lastIndex = 0;
      while ((m = termRe.exec(text))) {
        if (!m[0].length) { termRe.lastIndex++; continue; }
        if (known[m[0]] === 'realms') out.push({ s: m.index, e: m.index + m[0].length, cat: 'realms', term: m[0] });
        mask(m.index, m.index + m[0].length);
      }
    }
    out.sort(function (x, y) { return x.s - y.s; });
    return out;
  }

  /* ================= DOM utilities ================= */
  var UI_SEL = '#reader-ui,#ToolWrapper,#TTS-Controller,.next-button,.transition-chapter,.lnr-ui,script,style,noscript,textarea,input,select,button,#reader-footer-wrapper';
  var SKIP_SEL = UI_SEL + ',.nh,.lnr-junk,.lnr-scene,.lnr-empty';
  var seen = new WeakSet();
  function inContent(n) {
    var e = n && n.nodeType === 3 ? n.parentNode : n;
    if (!e || !e.closest) return false;
    return !e.closest(UI_SEL) && document.body.contains(e);
  }
  function textNodes() {
    var out = [], n;
    var tw = document.createTreeWalker(document.body, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
      acceptNode: function (x) {
        if (x.nodeType === 1) return x.matches(SKIP_SEL) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_SKIP;
        if (seen.has(x)) return NodeFilter.FILTER_REJECT;
        if (x.nodeValue.trim().length < 2) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    while ((n = tw.nextNode())) out.push(n);
    return out;
  }
  function nodeIsStart(node) {
    var n = node;
    while (n && n !== document.body) {
      var p = n.previousSibling;
      while (p && ((p.nodeType === 3 && !p.nodeValue.trim()) || p.nodeType === 8)) p = p.previousSibling;
      if (p) return p.nodeName === 'BR';
      n = n.parentNode;
      if (n && /^(P|DIV|LI|H[1-6]|BLOCKQUOTE|BODY)$/.test(n.nodeName)) return true;
    }
    return true;
  }
  function chapterBlocks() {
    var dup = document.querySelectorAll('[id="LNReader-chapter"]');
    if (dup.length > 1) return [].slice.call(dup);
    var root = dup[0] || document.body;
    var CS = '[data-chapter-id],[data-chapter],.chapter-section,.lnr-chapter';
    var sel = root.querySelectorAll(CS);
    if (sel.length > 1) {
      return [].slice.call(sel).filter(function (e) { return !(e.parentElement && e.parentElement.closest(CS)); });
    }
    return [root];
  }
  function paras(block) {
    var ps = block.querySelectorAll('p'), out = [];
    for (var i = 0; i < ps.length; i++) if (!ps[i].closest('.lnr-ui')) out.push(ps[i]);
    return out;
  }
  function hash(s) { var h = 5381; for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return (h >>> 0).toString(36); }

  /* ---- Paragraph-level search and edit (works even if the sentence contains colored names) ---- */
  function locate(info, pos, end) {
    var ns = info.nodes;
    for (var i = ns.length - 1; i >= 0; i--) {
      var x = ns[i], len = x.n.nodeValue.length;
      if (end) { if (pos > x.s && pos <= x.s + len) return [x.n, pos - x.s]; }
      else if (pos >= x.s && pos < x.s + len) return [x.n, pos - x.s];
    }
    return null;
  }
  function mkRange(info, s, e) {
    var a = locate(info, s, false), b = locate(info, e, true);
    if (!a || !b) return null;
    var r = document.createRange();
    r.setStart(a[0], a[1]); r.setEnd(b[0], b[1]);
    return r;
  }

  function resetColors() {
    var parents = [], i, e;
    var ns = document.querySelectorAll('b.nh');
    for (i = 0; i < ns.length; i++) {
      e = ns[i];
      if (!e.parentNode) continue;
      if (parents.indexOf(e.parentNode) < 0) parents.push(e.parentNode);
      e.parentNode.replaceChild(document.createTextNode(e.textContent), e);
    }
    parents.forEach(function (p) { try { p.normalize(); } catch (x) {} });
  }

  /* ================= Chapter analysis: formatting + hiding + 18+ rating ================= */
  var SCENE_RE = /^[\s*\-_=~#•·◆◇■□★☆※.\u2014\u2013]+$/;
  function sexWeight(t) {
    var a = t.match(sex3Re), b = t.match(sex2Re), c = t.match(sex1Re);
    return (a ? a.length * 3 : 0) + (b ? b.length * 2 : 0) + (c ? c.length : 0);
  }
  function rate(score, words, ratio, maxRun) {
    var dens = score * 1000 / Math.max(words, 1);
    if (dens >= 14 && ratio >= 0.4 && score >= 20) return 3;
    if (score >= 12 && maxRun >= 2) return 2;
    if (score >= 3) return 1;
    return 0;
  }
  function decorateBlock(block) {
    var ps = paras(block), list = [], i;
    for (i = 0; i < ps.length; i++) {
      var t = ps[i].textContent.replace(/[\s\u00A0]+/g, ' ').trim();
      if (t) list.push({ p: ps[i], t: t });
    }
    var n = list.length, words = 0, score = 0, hit = 0, run = 0, maxRun = 0, hidden = 0;
    list.forEach(function (x, idx) {
      var p = x.p, t = x.t;
      p.classList.toggle('lnr-thought', t.charAt(0) === '{' && /\}[.!?]?$/.test(t));
      p.classList.toggle('lnr-scene', t.length <= 40 && SCENE_RE.test(t) && /[^\s.]/.test(t));
      p.classList.toggle('lnr-sys', t.length < 400 && t.charAt(0) === '[' && /\][.!?]?$/.test(t));
      var junk = t.length < 400 && JUNK.some(function (re) { return re.test(t); });
      var edge = idx < 2 || idx >= n - 5;
      if (!junk && prefs.junkEdge && edge && t.length < 220) junk = JUNK_EDGE.some(function (re) { return re.test(t); });
      if (junk && user.keep[t]) junk = false;
      p.classList.toggle('lnr-junk', junk);
      if (junk) { hidden++; run = 0; return; }
      words += t.split(' ').length;
      var w = sexWeight(t);
      score += w;
      if (w > 0) { hit++; run++; if (run > maxRun) maxRun = run; } else run = 0;
    });
    return { n: n, words: words, score: score, level: rate(score, words, hit / Math.max(1, n), maxRun), hidden: hidden };
  }

  /* ---- Reading time (this session only, nothing is saved) ---- */
  function blockKey(block) {
    if (block.__lnrKey) return block.__lnrKey;
    var ps = paras(block), txt = '';
    for (var i = 0; i < ps.length && txt.length < 200; i++) { var t = ps[i].textContent.trim(); if (t) txt += t + '|'; }
    return txt ? (block.__lnrKey = 'c' + hash(txt.slice(0, 200))) : null;
  }
  function fmtDur(s) {
    s = Math.max(0, Math.round(s));
    var h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60;
    return (h ? h + ':' + (m < 10 ? '0' : '') : '') + m + ':' + (x < 10 ? '0' : '') + x;
  }
  var LV_NAMES = ['', 'Suggestive', 'Sexual scene', 'Sexual chapter'], LV_COLORS = ['', '#E6C84A', '#FF9F43', '#FF5C5C'];
  function updateMeta(block, info) {
    if (!prefs.meta || !info.words) return;
    var meta = null, kids = block.children;
    for (var i = 0; i < kids.length; i++) if (kids[i].classList && kids[i].classList.contains('lnr-meta')) { meta = kids[i]; break; }
    var mins = Math.max(1, Math.round(info.words / 220));
    var seenN = {}, c = 0, nh = block.querySelectorAll('b.nh:not(.lnr-soft)');
    for (i = 0; i < nh.length; i++) { var k = nh[i].getAttribute('data-t') || nh[i].textContent; if (!seenN[k]) { seenN[k] = 1; c++; } }
    var txt = '⏱ ' + mins + ' min  •  ' + info.words + ' words  •  ' + c + ' names';
    var rt = (prefs.rate && info.level) ? '  🔞 +18 · ' + LV_NAMES[info.level] : '';
    if (!meta) {
      meta = ui(el('div', 'font-size:12px;opacity:.7;text-align:center;direction:ltr;margin:6px 0 14px;'));
      meta.className += ' lnr-meta';
      meta.appendChild(el('span', ''));
      meta.appendChild(el('span', 'font-weight:bold;'));
      block.insertBefore(meta, block.firstChild);
    }
    if (meta.firstChild.textContent !== txt) meta.firstChild.textContent = txt;
    if (meta.lastChild.textContent !== rt) meta.lastChild.textContent = rt;
    meta.lastChild.style.color = LV_COLORS[info.level] || '';
  }

  /* ================= Coloring ================= */
  function colorNode(nd) {
    var text = nd.nodeValue, rs = analyze(text, nodeIsStart(nd));
    if (!rs.length || !nd.parentNode) { seen.add(nd); return; }
    var frag = document.createDocumentFragment(), pos = 0;
    function addText(s) { if (!s) return; var t = document.createTextNode(s); seen.add(t); frag.appendChild(t); }
    rs.forEach(function (r) {
      if (r.s < pos) return;
      addText(text.slice(pos, r.s));
      var b = document.createElement('b');
      b.className = 'nh' + (SOFTCAT[r.cat] ? ' lnr-soft' : '');
      b.setAttribute('data-t', r.term);
      b.setAttribute('data-c', r.cat);
      b.style.setProperty('color', colorOf(r.cat), 'important');
      b.textContent = text.slice(r.s, r.e);
      frag.appendChild(b);
      pos = r.e;
    });
    addText(text.slice(pos));
    nd.parentNode.replaceChild(frag, nd);
  }
  var busy = false, needFull = false;
  function colorizeAll() {
    if (!prefs.colors) return;
    textNodes().forEach(colorNode);
  }
  function run(full) {
    if (busy) { if (full) needFull = true; return; }
    busy = true;
    try {
      if (full) { resetColors(); seen = new WeakSet(); }
      var blocks = chapterBlocks();
      var infos = blocks.map(decorateBlock);
      colorizeAll();
      blocks.forEach(function (b, i) { updateMeta(b, infos[i]); });
    } catch (e) { if (DEBUG) banner('scan error: ' + (e && e.message), '#c60'); }
    finally { busy = false; }
    if (needFull) { needFull = false; run(true); }
  }

  /* ================= Appearance: CSS + filters + full black ================= */
  var styleEl = null, warmEl = null, dimEl = null, ftAutoKey = '';
  /* page background colour (walks up from the chapter to the first non-transparent background) -> light or dark */
  function pageBg() {
    var n = document.getElementById('LNReader-chapter') || document.body, bg = null;
    try {
      while (n && n.nodeType === 1) {
        var c = getComputedStyle(n).backgroundColor;
        if (c && !/rgba\(\s*\d+,\s*\d+,\s*\d+,\s*0\s*\)|transparent/.test(c)) { bg = c; break; }
        n = n.parentNode;
      }
    } catch (e) {}
    var m = (bg || 'rgb(0,0,0)').match(/[\d.]+/g) || [0, 0, 0];
    return [Math.round(+m[0] || 0), Math.round(+m[1] || 0), Math.round(+m[2] || 0)];
  }
  /* re-check the background every second; repaint the bottom bar only when it flips between light and dark */
  setInterval(function () {
    if (!styleEl || !prefs.fcustom || prefs.fcol !== 3) return;
    var k = pageBg().map(function (v) { return Math.round(v / 6); }).join(',');
    if (k !== ftAutoKey) applyCss();
  }, 1000);
  function applyCss() {
    ensureFont();
    var R = '#LNReader-chapter', c = '';
    if (prefs.lh) c += R + ',' + R + ' p,' + R + ' div{line-height:' + prefs.lh + ' !important}';
    if (prefs.ps) c += R + ' p{margin-top:0 !important;margin-bottom:' + prefs.ps + 'em !important}';
    if (prefs.justify) c += R + ' p{text-align:justify !important;text-justify:inter-word}';
    if (prefs.font && FONT_B64) c += (window.__lnrFB && window.__lnrFB.sel ? window.__lnrFB.sel : R + ',' + R + ' *') + '{font-family:' + (window.__lnrFB ? window.__lnrFB.stack : '"RosemaryEmb",sans-serif') + ' !important}';
    c += '.nh{font-weight:' + (prefs.bold ? 'bold' : 'normal') + ' !important}.lnr-soft{font-weight:normal !important}.lnr-empty{display:none !important}';
    if (prefs.thoughts) c += 'p.lnr-thought{font-style:italic !important}';
    if (prefs.scene) c += 'p.lnr-scene{font-size:0 !important;text-align:center !important;margin:1.2em 0 !important;line-height:1 !important}p.lnr-scene::after{content:"◆  ◆  ◆";font-size:18px;opacity:.55;display:block}';
    if (prefs.sys) c += 'p.lnr-sys{border:1px solid rgba(77,163,255,.55);background:rgba(77,163,255,.09);border-radius:8px;padding:.5em .7em !important}';
    if (prefs.junk) c += '.lnr-junk{display:none !important}';
    if (!prefs.meta) c += '.lnr-meta{display:none !important}';
    if (prefs.fcustom) {
      var rgb = ['0,0,0', '70,70,80', '255,255,255'][prefs.fcol] || '0,0,0', autoTx = '', fbgA = prefs.fbg;
      if (prefs.fcol === 3) {
        /* Auto (soft): frame is the page colour nudged slightly, text is a muted tone of the page - visible when you look for it, not shouting */
        var pb = pageBg(), lightPg = (0.299 * pb[0] + 0.587 * pb[1] + 0.114 * pb[2]) >= 140;
        ftAutoKey = pb.map(function (v) { return Math.round(v / 6); }).join(',');
        var sh = lightPg ? -12 : 16, tg = lightPg ? 0 : 255, mixT = 0.48;
        rgb = pb.map(function (v) { return Math.max(0, Math.min(255, v + sh)); }).join(',');
        autoTx = 'rgb(' + pb.map(function (v) { return Math.round(v + (tg - v) * mixT); }).join(',') + ')';
      }
      var pos = prefs.ftop ? 'top:' + prefs.fbot + 'px !important;bottom:auto !important;' : 'bottom:' + prefs.fbot + 'px !important;top:auto !important;';
      var J = ['space-between', 'center', 'flex-start', 'flex-end', 'space-around'][prefs.fjust] || 'space-between';
      c += '#reader-footer-wrapper{position:fixed !important;left:50% !important;right:auto !important;' + pos +
        'width:max-content !important;max-width:96vw !important;min-width:0 !important;min-height:0 !important;height:auto !important;margin:0 !important;transform:translateX(-50%) !important;pointer-events:auto !important;box-sizing:border-box !important;display:flex !important;align-items:center !important;' +
        'justify-content:' + J + ' !important;gap:' + prefs.fgap + 'px !important;padding:' + prefs.fpad + 'px ' + prefs.fpadx + 'px !important;border-radius:' + prefs.frad + 'px !important;' +
        'background:rgba(' + rgb + ',' + (fbgA / 100) + ') !important;-webkit-backdrop-filter:blur(' + prefs.fblur + 'px) !important;backdrop-filter:blur(' + prefs.fblur + 'px) !important;border:1px solid rgba(127,127,127,.28) !important;transition:background-color .25s,opacity .25s;opacity:' + (prefs.fop / 100) + ' !important}' +
        '#reader-footer-wrapper,#reader-footer-wrapper *{font-size:' + prefs.fsz + 'px !important;' + (prefs.fcol === 2 ? 'color:#111 !important;' : '') + (autoTx ? 'color:' + autoTx + ' !important;' : '') + '}' +
        '#reader-footer-wrapper > *{opacity:' + (prefs.ftx / 100) + '}' +
        '#reader-footer-wrapper .lnr-fi-time,#reader-footer-wrapper .lnr-fi-bat,#reader-footer-wrapper .lnr-fi-pct,#reader-footer-wrapper .lnr-fi-rt{margin-left:0 !important;margin-right:0 !important}';
      c += '#reader-footer-wrapper .lnr-row{display:flex !important;flex-wrap:nowrap !important;align-items:center !important;justify-content:' + J + ' !important;gap:' + prefs.fgap + 'px !important;' +
        'width:auto !important;min-width:0 !important;max-width:100% !important;margin:0 !important;padding:0 !important;background:transparent !important;border:0 !important;box-shadow:none !important}' +
        '#reader-footer-wrapper > *,#reader-footer-wrapper .lnr-row > *{width:auto !important;min-width:0 !important;padding-left:0 !important;padding-right:0 !important}#reader-footer-wrapper .lnr-fh{display:none !important}#reader-footer-wrapper .lnr-row > *{flex:0 0 auto !important;margin-left:0 !important;margin-right:0 !important}';
      prefs.forder.forEach(function (k, i) { c += '#reader-footer-wrapper .lnr-fi-' + k + '{order:' + i + ' !important}'; });
    }
    c += '#reader-footer-wrapper,#reader-footer-wrapper *{white-space:nowrap !important;line-height:1.25 !important}';
    if (prefs.fhide) c += '#reader-footer-wrapper{display:none !important}';
    c += 'html.lnr-boff #reader-footer-wrapper{opacity:0 !important;pointer-events:none !important}';
    if (prefs.hideSide) c += '[class*="seekbar" i],[id*="seekbar" i],[class*="scrubber" i],[id*="scrubber" i],[class*="vertical-slider" i]{display:none !important}';
    c += '.lnr-fh{visibility:hidden !important}';
    c += '::highlight(lnr-sel){background-color:rgba(51,144,255,.38);color:inherit}[data-lnr-hid]{display:none !important}';
    c += '.lnr-flash{animation:lnrflash 1.6s ease-out}@keyframes lnrflash{0%{background:rgba(255,235,59,.45)}100%{background:rgba(255,235,59,0)}}';
    styleEl.textContent = c;
  }
  function applyOverlays() {
    if (!warmEl) {
      warmEl = ui(el('div', 'position:fixed;left:0;top:0;right:0;bottom:0;pointer-events:none;z-index:99990;background:#ffa24d;mix-blend-mode:multiply;display:none;'));
      dimEl = ui(el('div', 'position:fixed;left:0;top:0;right:0;bottom:0;pointer-events:none;z-index:99991;background:#000;display:none;'));
      document.body.appendChild(warmEl); document.body.appendChild(dimEl);
    }
    warmEl.style.display = prefs.warm ? 'block' : 'none'; warmEl.style.opacity = prefs.warm / 100;
    dimEl.style.display = prefs.dim ? 'block' : 'none'; dimEl.style.opacity = prefs.dim / 100;
  }
  function applyAmoled() {
    var n = document.querySelector('[id="LNReader-chapter"]') || document.body;
    while (n && n.nodeType === 1) {
      if (prefs.amoled) {
        if (!n.__lnrBg) n.__lnrBg = [n.style.getPropertyValue('background-color'), n.style.getPropertyPriority('background-color')];
        n.style.setProperty('background-color', '#000', 'important');
      } else if (n.__lnrBg) {
        n.style.removeProperty('background-color');
        if (n.__lnrBg[0]) n.style.setProperty('background-color', n.__lnrBg[0], n.__lnrBg[1]);
        n.__lnrBg = null;
      }
      n = n.parentNode;
    }
  }

  /* ================= Reading time ================= */
  var lastAct = Date.now();
  function currentBlock() {
    var bl = chapterBlocks(), e = null;
    try { e = document.elementFromPoint(window.innerWidth / 2, window.innerHeight / 2); } catch (x) {}
    if (e) for (var i = 0; i < bl.length; i++) if (bl[i].contains(e)) return bl[i];
    return bl[0];
  }
  function curSeconds() {
    var b = currentBlock(), k = b && blockKey(b);
    return (k && readSecs[k]) || 0;
  }
  ['touchstart', 'scroll', 'click', 'keydown'].forEach(function (ev) {
    document.addEventListener(ev, function () { lastAct = Date.now(); }, { passive: true, capture: true });
  });
  setInterval(function () {
    if (document.hidden || Date.now() - lastAct > 25000) return;
    var b = currentBlock(), k = b && blockKey(b);
    if (!k) return;
    readSecs[k] = (readSecs[k] || 0) + 1;
  }, 1000);

  /* ================= Bottom bar ================= */
  var ftObs = null, ftWrap = null, ftBusy = false, ftTouched = false, ftInfo = '', ftRow = null;
  /* the lowest element that contains all the recognised items (battery / time / %), so they can be laid out as ONE row */
  function lcaOf(nodes, root) {
    if (nodes.length < 2) return root;
    var a = nodes[0].parentNode;
    while (a && a !== root) {
      var ok = nodes.every(function (x) { return a.contains(x); });
      if (ok) return a;
      a = a.parentNode;
    }
    return root;
  }
  function fmtTime(t) {
    t = t.replace(/[\u0660-\u0669\u06F0-\u06F9]/g, function (d) { return String(d.charCodeAt(0) & 15); }).replace(/[\u200E\u200F\u061C]/g, '');
    var m = /^\s*(\d{1,2}):(\d{2})\s*(AM|PM|\u0635|\u0645)?\s*$/i.exec(t);
    if (!m) return null;
    var h = +m[1], mm = m[2], sfx = m[3];
    if (sfx) h = (h % 12) + (/^(PM|\u0645)$/i.test(sfx) ? 12 : 0);
    if (!prefs.f12) return (h < 10 ? '0' : '') + h + ':' + mm;
    var suf = h >= 12 ? 'PM' : 'AM';
    return (h % 12 || 12) + ':' + mm + ' ' + suf;
  }
  function directChild(w, n) { while (n && n.parentNode !== w) n = n.parentNode; return n; }
  function chapterPct() {
    try {
      var n = document.getElementById('LNReader-chapter') || document.body, sc = null;
      while (n && n.nodeType === 1 && n !== document.body && n !== document.documentElement) {
        var oy = getComputedStyle(n).overflowY;
        if ((oy === 'auto' || oy === 'scroll') && n.scrollHeight > n.clientHeight + 10) { sc = n; break; }
        n = n.parentNode;
      }
      var top, max;
      if (sc) { top = sc.scrollTop; max = sc.scrollHeight - sc.clientHeight; }
      else { var se = document.scrollingElement || document.documentElement; top = se.scrollTop; max = se.scrollHeight - se.clientHeight; }
      return max > 0 ? Math.max(0, Math.min(100, Math.round(top / max * 100))) : 0;
    } catch (e) { return 0; }
  }
  var pctTimer = 0;
  document.addEventListener('scroll', function () {
    if (pctTimer) return;
    pctTimer = setTimeout(function () { pctTimer = 0; if (!ftBusy) updateFooter(); }, 250);
  }, true);
  function updateFooter() {
    var w = document.getElementById('reader-footer-wrapper');
    if (!w) { ftInfo = 'Footer bar not found (#reader-footer-wrapper)'; return; }
    if (w !== ftWrap) {
      if (ftObs) ftObs.disconnect();
      ftWrap = w;
      ftObs = new MutationObserver(function () { if (!ftBusy) updateFooter(); });
      ftObs.observe(w, { subtree: true, childList: true, characterData: true });
    }
    ftBusy = true;
    try {
      var tw = document.createTreeWalker(w, NodeFilter.SHOW_TEXT, null), n, pct = 0, info = [], nodes = [], found = [];
      while ((n = tw.nextNode())) { if (n.nodeValue.trim() && !(n.parentNode.closest && n.parentNode.closest('.lnr-fi-rt, .lnr-fi-cp'))) nodes.push(n); }
      nodes.forEach(function (nd) {
        var t = nd.nodeValue, kind = null;
        if (/^[\s\u200E\u200F\u061C]*[\d\u0660-\u0669\u06F0-\u06F9]{1,2}:[\d\u0660-\u0669\u06F0-\u06F9]{2}\s*(AM|PM|\u0635|\u0645)?[\s\u200E\u200F\u061C]*$/i.test(t)) kind = 'time';
        else if (/^\s*\d{1,3}\s*%\s*$/.test(t)) { kind = pct === 0 ? 'bat' : 'pct'; pct++; }
        if (!kind) return;
        if (kind === 'time' && (prefs.f12 || ftTouched)) {
          var f = fmtTime(t);
          if (f && f !== t) nd.nodeValue = f;
          ftTouched = prefs.f12 !== 0;
          t = nd.nodeValue;
        }
        info.push((kind === 'bat' ? 'Battery' : kind === 'pct' ? 'Progress' : 'Time') + ': ' + t.trim());
        found.push({ nd: nd, kind: kind });
      });
      var row = lcaOf(found.map(function (x) { return x.nd; }), w);
      if (ftRow && ftRow !== row && ftRow.classList) ftRow.classList.remove('lnr-row');
      ftRow = row; row.classList.add('lnr-row');
      found.forEach(function (x) {
        var item = directChild(row, x.nd.parentNode);
        if (item && item.classList) {
          item.classList.add('lnr-fi-' + x.kind);
          var hide = (x.kind === 'time' && prefs.fhtime) || (x.kind === 'bat' && prefs.fhbat) || (x.kind === 'pct' && prefs.fhpct);
          item.classList.toggle('lnr-fh', !!hide);
        }
      });
      var mine = w.querySelector('.lnr-fi-cp');
      if (!prefs.fcp) { if (mine) mine.remove(); }
      else {
        if (!mine) { mine = ui(el('span', 'white-space:nowrap;')); mine.className += ' lnr-fi-pct lnr-fi-cp'; }
        if (mine.parentNode !== row) row.appendChild(mine);
        var ptxt = '\uD83D\uDCD6 ' + chapterPct() + '%';
        if (mine.textContent !== ptxt) mine.textContent = ptxt;
        mine.classList.toggle('lnr-fh', !!prefs.fhpct);
        info.push('Chapter completion: ' + ptxt);
      }
      var rt = w.querySelector('.lnr-fi-rt');
      if (prefs.frt) {
        if (!rt) { rt = ui(el('span', 'white-space:nowrap;')); rt.className += ' lnr-fi-rt'; }
        if (rt.parentNode !== row) row.appendChild(rt);
        var txt = '⏱ ' + fmtDur(curSeconds());
        if (rt.textContent !== txt) rt.textContent = txt;
      } else if (rt) rt.remove();
      ftInfo = info.length ? info.join('  |  ') : 'Found the bar but could not understand its contents';
    } finally { ftBusy = false; }
  }
  function applyAll() { try { styleBar(); } catch (e) {} applyCss(); applyOverlays(); applyAmoled(); updateFooter(); if (typeof placeGear === 'function') placeGear(); }

  /* ================= Colors: simple picker ================= */

  /* ================= UI elements ================= */
  function row(label) {
    var r = el('div', 'display:flex;align-items:center;justify-content:space-between;gap:10px;padding:7px 2px;border-bottom:1px solid rgba(255,255,255,.08);');
    r.appendChild(el('span', 'flex:1;', label));
    return r;
  }
  function pill(label, bg, fg, fn) {
    var b = el('button', 'border:0;border-radius:14px;padding:6px 14px;font:13px sans-serif;margin:3px;background:' + bg + ';color:' + fg + ';', label);
    b.addEventListener('click', fn);
    return b;
  }
  function toggleRow(label, key, after) {
    var r = row(label), b = el('button', 'border:0;border-radius:14px;padding:5px 14px;font:13px sans-serif;');
    function paint() {
      b.textContent = prefs[key] ? 'On' : 'Off';
      b.style.background = prefs[key] ? '#3DDC84' : '#555';
      b.style.color = prefs[key] ? '#000' : '#fff';
    }
    paint();
    b.addEventListener('click', function () { prefs[key] = !prefs[key]; savePrefs(); paint(); applyAll(); if (after) after(); });
    r.appendChild(b);
    return r;
  }
  function sliderRow(label, key, min, max, step, unit, def) {
    var r = row(label), v = el('span', 'min-width:54px;text-align:center;opacity:.8;font-size:12px;');
    var s = document.createElement('input');
    s.type = 'range'; s.min = min; s.max = max; s.step = step; s.value = prefs[key] || min;
    s.style.cssText = 'width:36%;';
    function paint() { v.textContent = (def === undefined && !prefs[key]) ? 'Default' : prefs[key] + unit; }
    paint();
    s.addEventListener('input', function () { prefs[key] = +s.value; paint(); applyAll(); });
    s.addEventListener('change', savePrefs);
    var z = el('button', 'border:0;border-radius:8px;padding:4px 8px;background:#444;color:#fff;font-size:12px;', '↺');
    z.addEventListener('click', function () { prefs[key] = def === undefined ? 0 : def; s.value = prefs[key] || min; paint(); savePrefs(); applyAll(); });
    r.appendChild(v); r.appendChild(s); r.appendChild(z);
    return r;
  }
  function segRow(label, key, opts, after) {
    var r = row(label);
    opts.forEach(function (o) {
      var on = prefs[key] === o[0];
      r.appendChild(pill(o[1], on ? '#4DA3FF' : '#444', on ? '#000' : '#fff', function () {
        prefs[key] = o[0]; savePrefs(); applyAll(); if (after) after(); renderTab();
      }));
    });
    return r;
  }
  function copyText(str, cb) {
    function legacy() {
      var ok = false;
      try {
        var ta = ui(el('textarea', 'position:fixed;opacity:0;'));
        ta.value = str; document.body.appendChild(ta); ta.select();
        ok = document.execCommand('copy'); ta.remove();
      } catch (e) {}
      cb(ok);
    }
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(str).then(function () { cb(true); }, legacy); return; }
    } catch (e) {}
    legacy();
  }

  /* ================= Translation ================= */
  var trCache = Object.create(null), trToken = 0;
  function withTimeout(p, ms) {
    return new Promise(function (res, rej) {
      var t = setTimeout(function () { rej(new Error('timeout')); }, ms);
      p.then(function (v) { clearTimeout(t); res(v); }, function (e) { clearTimeout(t); rej(e); });
    });
  }
  var lastNet = 0, lastLookup = 0, ctxPara = '', inflight = Object.create(null);
  function getJSON(url, ms) {
    var ac = (typeof AbortController !== 'undefined') ? new AbortController() : null;
    lastNet = Date.now();
    var p = fetch(url, ac ? { signal: ac.signal, cache: 'no-store' } : { cache: 'no-store' }).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    });
    return withTimeout(p, ms || 10000).catch(function (e) { if (ac) { try { ac.abort(); } catch (x) {} } throw e; });
  }
  function parseG(d) {
    var out = '', alts = [], pairs = [];
    if (d && d.sentences) {
      d.sentences.forEach(function (x) { if (x && x.trans) { out += x.trans; if (x.orig) pairs.push([x.orig, x.trans]); } });
      (d.dict || []).forEach(function (g) { if (g && g.pos && g.terms) alts.push(g.pos + ': ' + g.terms.slice(0, 5).join(', ')); });
    } else if (d && d[0]) {
      d[0].forEach(function (x) { if (x && x[0]) { out += x[0]; if (x[1]) pairs.push([x[1], x[0]]); } });
      (d[1] || []).forEach(function (g) { if (g && g[0] && g[1]) alts.push(g[0] + ': ' + g[1].slice(0, 5).join(', ')); });
    }
    if (!out) throw new Error('empty');
    return { text: out, alts: alts, pairs: pairs, src: (d && (d.src || (typeof d[2] === 'string' && d[2]))) || '' };
  }
  function chunkText(t, max) {
    if (t.length <= max) return [t];
    var parts = t.match(/[^.!?\u2026\n]+[.!?\u2026]*\s*|\n+/g) || [t], out = [], cur = '';
    parts.forEach(function (x) {
      while (x.length > max) { if (cur) { out.push(cur); cur = ''; } out.push(x.slice(0, max)); x = x.slice(max); }
      if ((cur + x).length > max) { out.push(cur); cur = x; } else cur += x;
    });
    if (cur) out.push(cur);
    return out.filter(function (x) { return x.trim(); });
  }
  function googleOne(q, v, single) {
    var host = v === 1 ? 'translate.google.com' : 'translate.googleapis.com';
    var client = v === 2 ? 'dict-chrome-ex' : 'gtx';
    var url = 'https://' + host + '/translate_a/single?client=' + client + '&sl=' + SL() + '&tl=' + TL() + '&dt=t' + (single ? '&dt=bd' : '') + '&dj=' + (v === 2 ? '1' : '0') + '&q=' + encodeURIComponent(q);
    return getJSON(url, q.length > 200 ? 14000 : 9000).then(parseG);
  }
  function googleVia(text, v) {
    var q = applyTerms(text), chunks = chunkText(q, 700), single = text.trim().split(/\s+/).length === 1;
    if (chunks.length === 1) return googleOne(chunks[0], v, single);
    return Promise.all(chunks.map(function (c) { return googleOne(c, v, false); })).then(function (rs) {
      return { text: rs.map(function (r) { return r.text; }).join(' '), alts: [], pairs: [].concat.apply([], rs.map(function (r) { return r.pairs || []; })) };
    });
  }
  function myMemoryTr(text) {
    var sl = novelLang();
    var url = 'https://api.mymemory.translated.net/get?q=' + encodeURIComponent(text.slice(0, 480)) + '&langpair=' + sl + '|' + TL();
    return getJSON(url, 9000).then(function (d) {
      var t = d && d.responseData && d.responseData.translatedText;
      if (!t || /MYMEMORY WARNING/i.test(t)) throw new Error('empty');
      return { text: t, alts: [] };
    });
  }
  function raceOnline(text) {
    var long = text.length > 450;
    var provs = [
      function () { return googleVia(text, 0); },
      function () { return googleVia(text, 1); },
      function () { return googleVia(text, 2); }
    ];
    if (!long) provs.push(function () { return myMemoryTr(text); });
    var ROUNDS = 3, total = provs.length * ROUNDS;
    return new Promise(function (res, rej) {
      var done = false, live = 0, started = 0, lastErr = null, timer = 0, dead = 0;
      function finish(r) { if (done) return; done = true; clearTimeout(timer); clearTimeout(dead); res(r); }
      function fail() { if (done) return; done = true; clearTimeout(timer); clearTimeout(dead); rej(lastErr || new Error('translation failed')); }
      function next(fromTimer) {
        if (done || started >= total) return;
        if (fromTimer && live >= 2) { timer = setTimeout(function () { next(true); }, 1500); return; }
        var fn = provs[started % provs.length]; started++; live++;
        var p; try { p = fn(); } catch (e) { p = Promise.reject(e); }
        p.then(finish, function (e) {
          lastErr = e; live--;
          if (done) return;
          if (started >= total) { if (live <= 0) fail(); return; }
          setTimeout(function () { next(false); }, Math.min(1500, 150 * Math.floor(started / provs.length) * 2));
        });
        clearTimeout(timer);
        timer = setTimeout(function () { next(true); }, long ? 3500 : 2000);
      }
      dead = setTimeout(fail, 45000);
      next(false);
    });
  }
  function pgNorm(t) { return (t || '').replace(/[\s\u00A0]+/g, ' ').trim(); }
  /* translations are cached in memory only, keyed by the language pair */
  function translateText(text) {
    var k = SL() + '|' + TL() + '|' + text;
    if (trCache[k]) return Promise.resolve(trCache[k]);
    if (inflight[k]) return inflight[k];
    var p = raceOnline(text).then(function (r) { if (r.src) detSrc = r.src; trCache[k] = r; return r; });
    inflight[k] = p;
    var clr = function () { delete inflight[k]; };
    p.then(clr, clr);
    return p;
  }
  /* ================= Selection bar ================= */
  var bar = null, barLabel = null, panelT = null, trBtn = null, trParaBtn = null;
  var barCollapsed = false, barFlip = false, secTr = null, bodyWrap = null, detached = false;
  var curRange = null, curTerm = '', curText = '', curPara = '', barTouched = 0, selTimer = null;
  var tDown = false, tStart = { t: 0, x: 0, y: 0 }, tEnd = 0, moved = false, ownT = null, holdT = null, forceShow = false;

  function sentenceOf(para, word) {
    var parts = para.split(/(?<=[.!?\u2026\u3002\uff01\uff1f\u061f])\s*/), w = word.toLowerCase();
    for (var i = 0; i < parts.length; i++) if (parts[i].toLowerCase().indexOf(w) >= 0) return parts[i];
    return '';
  }
  /* ---- best meaning in context: translate the sentence, then mark the meaning of the word that appears in it ---- */
  function normWord(w) {
    w = w.toLowerCase().normalize('NFD').replace(/[\p{M}\u0640]/gu, '').replace(/\u0649/g, '\u064A').replace(/\u0629/g, '\u0647');
    /* Arabic: drop the article and the one-letter prefixes so forms of a word still match */
    return w.replace(/^\u0627\u0644(?=.{3})/, '').replace(/^[\u0648\u0641\u0628\u0644\u0643](?=.{3})/, '').replace(/^[\u064A\u062A\u0646\u0627](?=.{3})/, '');
  }
  function wordsOf(str) { return String(str).split(/[^\p{L}\p{M}]+/u).filter(function (t) { return t.length >= 2; }).map(normWord); }
  function lcs(a, b) {
    var best = 0, i, j, k;
    for (i = 0; i < a.length; i++) for (j = 0; j < b.length; j++) {
      k = 0;
      while (i + k < a.length && j + k < b.length && a.charAt(i + k) === b.charAt(j + k)) k++;
      if (k > best) best = k;
    }
    return best;
  }
  function bestSense(senses, sentence) {
    var toks = wordsOf(sentence), best = 0, bi = -1;
    senses.forEach(function (sn, idx) {
      var sc = 0, raw = String(sn).trim();
      if (/[\u3040-\u30ff\u3400-\u9fff\u0e00-\u0e7f]/.test(raw)) {   // languages written without spaces
        if (sentence.indexOf(raw) >= 0) sc = raw.length + 2;
      } else wordsOf(raw).forEach(function (c) {
        if (c.length < 3) return;
        toks.forEach(function (t) {
          var l = lcs(c, t);
          if (l >= 3 && l / c.length >= 0.66 && l > sc) sc = l;
        });
      });
      if (sc > best) { best = sc; bi = idx; }
    });
    return bi;
  }
  function ctxSentence(word, r, my) {
    var sent = sentenceOf(curPara || '', word), n = word.trim().split(/\s+/).length;
    if (!sent || sent.length > 400 || n > 8 || sent.trim().length <= word.trim().length + 3) return;
    var box = el('div', 'margin-top:8px;padding-top:6px;border-top:1px solid rgba(127,127,127,.35);font-size:14px;line-height:1.6;', '\u2026');
    panelT.appendChild(box);
    translateText(sent).then(function (rs) {
      if (my !== trToken) return;
      box.textContent = '';
      box.appendChild(bidiEl('opacity:.85;', rs.text));
      if (n > 1) return;
      var senses = [r.text];
      (r.alts || []).forEach(function (a) { var i = a.indexOf(': '); if (i >= 0) senses = senses.concat(a.slice(i + 2).split(/\s*[,\u060c\u3001]\s*/)); });
      var bi = bestSense(senses, rs.text);
      if (bi >= 0) box.appendChild(bidiEl('margin-top:4px;font-weight:bold;color:#3DDC84;', '\u2713 ' + senses[bi]));
    }).catch(function () { box.remove(); });
  }
  /* ---- noun or verb, judged from the word before it (English novels): verb after to / can / pronouns, noun after the / a / my ---- */
  var VERB_PRE = /^(to|will|would|can|could|shall|should|may|might|must|did|do|does|don't|didn't|doesn't|cannot|can't|won't|wouldn't|couldn't|shouldn't|i|you|we|they|he|she|it|let|please)$/;
  var NOUN_PRE = /^(the|a|an|his|her|my|your|its|our|their|this|that|these|those|some|any|no|each|every|another|of)$/;
  var BE_PRE = /^(am|is|are|was|were|be|been|being)$/;
  function posHint(word, r) {
    var w = word.trim().toLowerCase().replace(/^[^a-z]+|[^a-z]+$/g, '');
    if (!w || /\s/.test(w) || !curPara || !englishNovel()) return;
    var m = new RegExp("(^|[^A-Za-z'])([A-Za-z']+)[\\s,]+" + esc(w) + "(?![A-Za-z])", 'i').exec(curPara.replace(/’/g, "'"));
    if (!m) return;
    var prev = m[2].toLowerCase(), want = '';
    if (VERB_PRE.test(prev)) want = 'verb';
    else if (NOUN_PRE.test(prev)) want = 'noun';
    else if (BE_PRE.test(prev) && /(ing|ed)$/.test(w)) want = 'verb';
    if (!want) return;
    var hit = (r.alts || []).filter(function (a) { return a.toLowerCase().indexOf(want + ':') === 0; })[0];
    if (!hit) return;
    panelT.appendChild(bidiEl('margin-top:6px;font-size:14px;color:#8BC34A;', '\u2713 ' + (want === 'verb' ? 'Verb' : 'Noun') + ' here: ' + hit.slice(want.length + 1).trim()));
  }
  function runTranslate(text) {
    if (!prefs.translate || !text) return;
    var my = ++trToken, t = text.slice(0, MAX_SELECT);
    ctxPara = curPara || '';
    panelT.style.display = 'block';
    panelT.textContent = 'Translating\u2026';
    armHide(45);   // wait for the answer; the normal short timer starts when it arrives
    translateText(t).then(function (r) {
      if (my !== trToken) return;
      panelT.textContent = '';
      var it = null; try { it = infoTop(t); } catch (e) {}
      if (it) panelT.appendChild(it);
      panelT.appendChild(bidiEl('font-size:1.23em;line-height:1.6;', r.text));
      (r.alts || []).forEach(function (a) { panelT.appendChild(bidiEl('font-size:1em;opacity:.75;margin-top:4px;', a)); });
      try { posHint(t, r); } catch (e) {}
      ctxSentence(t, r, my);
      try { wordExtras(t, my); } catch (e) {}
      armHide(0);
    }).catch(function (e) {
      if (my !== trToken) return;
      panelT.textContent = navigator.onLine === false ? 'No internet connection' : 'Translation failed (' + ((e && e.message) || 'error') + ')';
      armHide(1);
    });
  }
  function hideBar() {
    pauseHide(); bStop = false; touchHeld = false; try { if (barOpen()) closeNm(); } catch (e) {}   /* v19.1: a stray selection change used to close the colored-word menu right after it opened */
    if (bar) bar.style.display = 'none';
    try { CSS.highlights.delete('lnr-sel'); } catch (e) {}
    curRange = null; detached = false;
    try { window.speechSynthesis.cancel(); } catch (e) {}
    if (spokeApp) { spokeApp = false; try { window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'stop-speak' })); } catch (e) {} }
    lockNow(1000);
    trToken++;
  }
  var csT = [], csStyle = null;
  function cancelClear() {
    csT.forEach(clearTimeout); csT = [];
    if (csStyle) { try { csStyle.remove(); } catch (e) {} csStyle = null; }
  }
  function clearSel() {
    function once() {
      try { var s = window.getSelection(); if (s) { s.removeAllRanges(); if (s.empty) s.empty(); } } catch (e) {}
      try { var a = document.activeElement; if (a && a !== document.body && a.blur) a.blur(); } catch (e) {}
    }
    cancelClear();   // a new word may be picked right away: old timers must not wipe it
    once();
    /* Android keeps the floating Copy / Share / Select all toolbar after removeAllRanges():
       briefly making everything non-selectable forces it to close */
    try {
      var k = ui(document.createElement('style'));
      k.textContent = '*{-webkit-user-select:none !important;user-select:none !important;-webkit-touch-callout:none !important}';
      (document.head || document.documentElement).appendChild(k);
      csStyle = k;
      csT.push(setTimeout(once, 30));
      csT.push(setTimeout(function () { try { k.remove(); } catch (e) {} once(); }, 200));
      csT.push(setTimeout(once, 450));
    } catch (e) {}
  }
  /* which colored elements does this range point at? (null range = none) */
  /* ---- Listen to the English word / paragraph (like Google Translate) ---- */
  var ttsVoice = null, ttsInfo = '', spokeApp = false, lastSpeak = null, ownSpeak = false;
  function pickVoice() {
    try {
      var vs = window.speechSynthesis.getVoices() || [], re = new RegExp('^' + novelLang().slice(0, 2) + '([-_]|$)', 'i');
      var same = vs.filter(function (v) { return re.test(v.lang); });
      var loc = same.filter(function (v) { return v.localService; });
      ttsVoice = loc[0] || same[0] || null;
      ttsInfo = 'voices ' + vs.length + ', matching ' + same.length;
    } catch (e) { ttsInfo = 'speechSynthesis unavailable'; }
  }
  function ttsFail() {
    pickVoice();
    banner('No voice for this language (' + ttsInfo + (navigator.onLine === false ? ', offline' : '') + ')', '#c00');
  }
  /* online: Google's voice as an audio file */
  function speakOnline(text, onFail, slow) {
    var url = 'https://translate.googleapis.com/translate_tts?ie=UTF-8&client=gtx&tl=' + novelLang() + '&q=' + encodeURIComponent(text) + (slow ? '&ttsspeed=0.3' : '');
    // chapters opened from the web carry the site's Referer / policies; send no referrer so the audio request is not refused
    try { if (!document.querySelector('meta[name=referrer][data-lnr]')) { var mr = document.createElement('meta'); mr.name = 'referrer'; mr.content = 'no-referrer'; mr.setAttribute('data-lnr', '1'); (document.head || document.documentElement).appendChild(mr); } } catch (e) {}
    var once = onFail, told = false;
    onFail = function () { if (!told) { told = true; once(); } };   // the audio error and the play() rejection both report one failure
    function viaBlob() {   // second try: download the audio ourselves and play it from memory
      try {
        fetch(url, { referrerPolicy: 'no-referrer' }).then(function (r) { if (!r.ok) throw 0; return r.blob(); }).then(function (b) {
          var a2 = new Audio(URL.createObjectURL(b));
          a2.onerror = function () { onFail(); };
          var p2 = a2.play(); if (p2 && p2.catch) p2.catch(function () { onFail(); });
        }).catch(function () { onFail(); });
      } catch (e) { onFail(); }
    }
    try {
      var a = new Audio(url);
      var failed = false;
      function bad() { if (failed) return; failed = true; viaBlob(); }
      a.onerror = bad;
      var pr = a.play();
      if (pr && pr.catch) pr.catch(bad);
    } catch (e) { viaBlob(); }
  }
  /* offline: the app's own TTS. If the app has already sent a 'speak' message (you started its reader TTS once), its exact format is copied. */
  function speakApp(text, slow) {
    if (prefs.ttsApp && !slow && window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
      try {
        var T = null;
        try { T = eval('typeof tts !== "undefined" ? tts : null'); } catch (e) {}
        if (T && typeof T.next === 'function' && !T.reading) {
          var on = T.next;
          T.next = function () { T.next = on; };
          setTimeout(function () { if (T.next !== on) T.next = on; }, 6000 + text.length * 120);
        }
        var msg = lastSpeak ? JSON.parse(JSON.stringify(lastSpeak)) : { type: 'speak', data: text };
        if (lastSpeak) {
          var fk = ['data', 'text', 'content', 'message'].filter(function (k) { return typeof msg[k] === 'string'; })[0];
          msg[fk || 'data'] = text;
        }
        ownSpeak = true;
        try { window.ReactNativeWebView.postMessage(JSON.stringify(msg)); } finally { ownSpeak = false; }
        spokeApp = true;
        if (DEBUG) banner('speak -> app (' + Object.keys(msg).join(',') + (lastSpeak ? ', learned' : '') + ')', '#067');
        return;
      } catch (e) {}
    }
    try {
      if (window.speechSynthesis && window.SpeechSynthesisUtterance) {
        var ss = window.speechSynthesis, started = false;
        ss.cancel(); pickVoice();
        var u = new SpeechSynthesisUtterance(text);
        u.lang = novelLang(); u.rate = slow ? 0.5 : 0.9;
        if (ttsVoice) u.voice = ttsVoice;
        u.onstart = function () { started = true; };
        u.onerror = function (ev) { if (!ev || (ev.error !== 'canceled' && ev.error !== 'interrupted')) ttsFail(); };
        ss.speak(u);
        setTimeout(function () { if (!started && !ss.speaking) { try { ss.cancel(); } catch (e) {} ttsFail(); } }, 1500);
        return;
      }
    } catch (e) {}
    ttsFail();
  }
  function speak(text, slow) {
    text = (text || '').replace(/\s+/g, ' ').trim().slice(0, 400);
    if (!/\p{L}/u.test(text)) { banner('Select some text first', '#c60'); return; }
    if (navigator.onLine === false) speakApp(text, slow);
    else speakOnline(text, function () { speakApp(text, slow); }, slow);
  }
  try { window.speechSynthesis.onvoiceschanged = pickVoice; } catch (e) {}
  function mkBtn(label, bg, fg, fn) {
    var b = el('button', 'margin:2px;padding:8px 12px;border:0;border-radius:8px;font:inherit;color:' + (fg || '#000') + ';background:' + bg + ';', label);
    b.addEventListener('click', function (e) { e.preventDefault(); fn(); });
    return b;
  }
  /* switch the bar from the word to its whole sentence: translate / color / delete / replace work on it */
  function useSentence() {
    if (!curPara || !curText) return;
    var re = /[^.!?…]+(?:[.!?…]+["'”’)\]]*|$)|[.!?…]+/g, m, out = '', at = curOff;
    if (!(at >= 0 && curPara.substr(at, curText.length) === curText)) at = curPara.indexOf(curText);
    while ((m = re.exec(curPara))) if (at < m.index + m[0].length) { out = m[0].trim(); break; }
    if (!out) return;
    barTouched = Date.now(); keepBarUntil = Date.now() + 1500;
    clearSel();
    curText = out; curRange = null; curTerm = ''; curOff = curPara.indexOf(out);
    barLabel.textContent = '«' + curText + '»';
    runTranslate(curText);
  }
  function buildBar() {
    bar = ui(el('div', 'position:fixed;left:8px;right:8px;z-index:99998;display:none;background:rgba(28,28,32,.97);border-radius:12px;padding:8px;box-shadow:0 2px 12px rgba(0,0,0,.7);font:13px sans-serif;color:#fff;text-align:center;max-height:46vh;overflow:auto;-webkit-user-select:none;user-select:none;'));
    var head = el('div', 'display:flex;align-items:center;gap:6px;margin-bottom:6px;');
    barLabel = el('div', 'flex:1;opacity:.7;font-size:12px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;direction:ltr;text-align:left;');
    function sq(label, fn) { var x = el('button', 'border:0;border-radius:8px;padding:6px 11px;background:#444;color:#fff;font:14px sans-serif;', label); x.addEventListener('click', function (e) { e.preventDefault(); fn(); }); return x; }
    netDotEl = el('span', 'width:9px;height:9px;border-radius:50%;flex:0 0 auto;display:inline-block;');
    head.appendChild(netDotEl);
    head.appendChild(barLabel);
    head.appendChild(sq('🔊', function () { speak(curText); armHide(+prefs.bExtra || 0); }));
    head.appendChild(sq('⇅', function () { barFlip = !barFlip; placeBar(); }));
    head.appendChild(sq('▾', function () { barCollapsed = !barCollapsed; bodyWrap.style.display = barCollapsed ? 'none' : 'block'; }));
    head.appendChild(sq('✕', function () { clearSel(); curText = ''; hideBar(); }));
    bar.appendChild(head);
    bodyWrap = el('div', '');
    bar.appendChild(bodyWrap);
    /* --- Translation --- */
    secTr = el('div', '');
    panelT = el('div', 'display:none;direction:ltr;text-align:left;background:rgba(255,255,255,.08);border-radius:8px;padding:8px;margin-bottom:6px;max-height:26vh;overflow:auto;');
    secTr.appendChild(panelT);
    trBtn = mkBtn('🌐 Translate', '#E8EAED', '#000', function () { runTranslate(curText); });
    trParaBtn = mkBtn('¶ Whole paragraph', '#E8EAED', '#000', function () { if (curPara) runTranslate(curPara); });
    secTr.appendChild(trBtn); secTr.appendChild(trParaBtn);
    secTr.appendChild(mkBtn('📝 Sentence', '#E8EAED', '#000', useSentence));
    secTr.appendChild(mkBtn('🔊 Listen', '#E8EAED', '#000', function () { speak(curText); armHide(+prefs.bExtra || 0); }));
    secTr.appendChild(mkBtn('🐢 Slow', '#E8EAED', '#000', function () { speak(curText, true); armHide((+prefs.bExtra || 0) + 2); }));
    secTr.appendChild(mkBtn('🔊 Paragraph', '#E8EAED', '#000', function () { speak(curPara); armHide(+prefs.bExtra || 0); }));
    secTr.appendChild(mkBtn('🐢 Para slow', '#E8EAED', '#000', function () { speak(curPara, true); armHide((+prefs.bExtra || 0) + 2); }));
    secTr.appendChild(mkBtn('⚡ Realm / Rank', colorOf('realms'), '#000', function () {
      if (!curTerm) return;
      user.terms[curTerm] = 'realms'; delete user.block[curTerm.toLowerCase()];
      saveAll(); buildRe(); clearSel(); curText = ''; hideBar(); run(true); banner('Saved: ' + curTerm, '#067');
    }));
    bodyWrap.appendChild(secTr);
    ['touchstart', 'mousedown'].forEach(function (ev) {
      bar.addEventListener(ev, function (e) {
        barTouched = Date.now();
        var tg = e.target;
        if (prefs.bTouch && !(tg && tg.closest && tg.closest('button'))) {
          if (tg && /^(INPUT|TEXTAREA|SELECT)$/.test(tg.nodeName)) bStop = true;   // typing a note / replacement: stay until you close it
          else touchHeld = true;                                                   // reading: paused while the finger is on the bar
          pauseHide();
        }
        e.stopPropagation();
      });
    });
    ['touchend', 'touchcancel', 'mouseup'].forEach(function (ev) { bar.addEventListener(ev, function () { if (touchHeld) { touchHeld = false; armHide(6); } }); });
    ['touchend', 'mouseup', 'click'].forEach(function (ev) { bar.addEventListener(ev, function (e) { e.stopPropagation(); }); });
    document.body.appendChild(bar);
    styleBar();
  }
  function placeBar() {
    var top = false, p = prefs.barPos;
    if (p === 1) top = true;
    else if (p === 0) {
      try { var s0 = window.getSelection(), rc = ((s0 && s0.rangeCount && !s0.isCollapsed) ? s0.getRangeAt(0) : curRange).getBoundingClientRect(); top = (rc.top + rc.bottom) / 2 > window.innerHeight * 0.5; } catch (e) {}
    }
    if (barFlip) top = !top;
    if (top) { bar.style.top = '44px'; bar.style.bottom = 'auto'; } else { bar.style.bottom = '64px'; bar.style.top = 'auto'; }
  }
  /* ================= Floating word bubble ================= */
  var bub = null, bubRange = null, bubText = '', bubTok = 0;
  function bubOpen() { return !!bub; }
  function closeBub() {
    if (!bub) return;
    try { bub.remove(); } catch (e) {}
    bub = null; bubRange = null; bubTok++;
    try { CSS.highlights.delete('lnr-sel'); } catch (e) {}
  }
  /* two different meanings, taken from the result in the order given */
  function twoSenses(r) {
    var list = [r.text], seen = {}, out = [];
    (r.alts || []).forEach(function (a) { var k = a.indexOf(': '); if (k >= 0) list = list.concat(a.slice(k + 2).split(/\s*[,\u060c\u3001]\s*/)); });
    list.forEach(function (x) {
      var key = String(x).toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').trim();
      if (out.length < 2 && key && !seen[key]) { seen[key] = 1; out.push(x); }
    });
    return out.join(isRtl(TL()) ? '\u060c ' : ', ');
  }
  function placeBub() {
    if (!bub || !bubRange) return;
    var r = bubRange.getBoundingClientRect(), w = bub.offsetWidth, h = bub.offsetHeight;
    var above = r.top - h - 7, below = r.bottom + 30, top;
    if (prefs.bubPos === 'bottom') top = below + h > window.innerHeight - 8 ? above : below;
    else if (prefs.bubPos === 'top') top = above < 8 ? below : above;
    else top = below + h > window.innerHeight - 8 ? Math.max(8, above - 56) : below;
    bub.style.top = top + 'px';
    bub.style.left = Math.max(6, Math.min(window.innerWidth - w - 6, (r.left + r.right) / 2 - w / 2)) + 'px';
  }
  function showBubble() {
    if (bub && bubText === curText) { bubRange = curRange; placeBub(); return; }
    closeBub(); if (barOpen()) hideBar(); closeNm();
    if (!curRange) return;
    var multi = /\s/.test(curText);
    bubRange = curRange; bubText = curText;
    var word = bubText, tok = ++bubTok, bg = pageBg(), dark = 0.299 * bg[0] + 0.587 * bg[1] + 0.114 * bg[2] < 140;
    bub = ui(el('div', 'position:fixed;left:0;top:0;z-index:99998;display:flex;align-items:center;gap:7px;box-sizing:border-box;width:max-content;max-width:calc(100vw - 12px);padding:6px 12px;cursor:pointer;touch-action:manipulation;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;border-radius:' + (multi ? '16px' : '999px') + ';direction:ltr;font:13px/1.5 sans-serif;' +
      'background:' + (dark ? 'rgba(45,45,52,.68)' : 'rgba(255,255,255,.68)') + ';color:' + (dark ? '#f4f4f4' : '#17171a') + ';border:1px solid ' + (dark ? 'rgba(255,255,255,.16)' : 'rgba(0,0,0,.12)') + ';-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);box-shadow:0 2px 8px rgba(0,0,0,.25);'));
    var lv = prefs.lvl && !multi && englishNovel() ? lvOf(word) : '';
    if (lv) bub.appendChild(el('span', 'font-size:10px;opacity:.7;font-weight:bold;', lv));
    var mid = el('span', 'direction:auto;unicode-bidi:plaintext;min-width:24px;text-align:center;max-height:30vh;overflow:auto;', '…');
    bub.appendChild(mid);
    /* one tap = say it, long press = say it slowly, two taps = the big panel */
    var hold = 0, tapT = 0, slow = false, b = bub;
    b.addEventListener('touchstart', function () { slow = false; clearTimeout(hold); hold = setTimeout(function () { slow = true; clearTimeout(tapT); tapT = 0; if (b === bub) speak(word, true); }, 450); }, { passive: true });
    ['touchmove', 'touchend', 'touchcancel'].forEach(function (ev) { b.addEventListener(ev, function () { clearTimeout(hold); }, { passive: true }); });
    b.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    b.addEventListener('click', function (e) {
      e.preventDefault();
      if (slow) { slow = false; return; }
      if (tapT) { clearTimeout(tapT); tapT = 0; openBig(); return; }
      tapT = setTimeout(function () { tapT = 0; if (b === bub) speak(word); }, 300);
    });
    ['touchend', 'mouseup', 'click'].forEach(function (ev) { bub.addEventListener(ev, function (e) { e.stopPropagation(); }); });
    document.body.appendChild(bub);
    /* the native selection stays, so Copy and the selection handles work; touching the bubble must not drop it */
    bub.addEventListener('mousedown', function (e) { e.preventDefault(); });
    placeBub(); lockNow(1500);
    [0, 250, 700, 1500].forEach(function (ms) { setTimeout(scanAppPopup, ms); });
    function done(text) { if (tok !== bubTok) return; mid.textContent = text; placeBub(); }
    if (!prefs.translate) { done('Translation is off'); return; }
    translateText(word.slice(0, MAX_SELECT)).then(function (r) { done(multi ? r.text : twoSenses(r)); },
      function () { done(navigator.onLine === false ? 'No internet' : 'No translation'); });
  }
  function openBig() {
    var rg = bubRange, text = bubText;
    closeBub();
    curText = text; curRange = rg; detached = true; barTouched = Date.now();
    showBar(true, true);
    try { CSS.highlights.set('lnr-sel', new Highlight(rg.cloneRange())); } catch (e) {}
  }
  /* scrolling or tapping outside closes everything: bubble, big panel, and the selection with its Copy menu */
  function closeAll() {
    closeBub(); if (barOpen()) hideBar();
    clearSel(); curText = ''; barTouched = 0;
  }
  window.addEventListener('scroll', function (e) {
    var t = e.target; if (t && t.closest && t.closest('.lnr-ui')) return;
    if (bub || barOpen() || selActive()) closeAll();
  }, { passive: true, capture: true });
  document.addEventListener('click', function (e) { if ((bub || barOpen()) && !(e.target.closest && e.target.closest('.lnr-ui'))) closeAll(); }, true);
  function showBar(changed, big) {
    try { closeNm(); } catch (e) {}
    if (!big && curRange) { showBubble(); return; }
    closeBub();
    if (!bar) buildBar();
    barLabel.textContent = '«' + curText + '»';
    trBtn.style.display = trParaBtn.style.display = prefs.translate ? '' : 'none';
    placeBar();
    var was = bar.style.display === 'block';
    bar.style.display = 'block';
    try { styleBar(); } catch (e) {}
    if (changed || !was) {
      bStop = false; touchHeld = false; pauseHide();
      panelT.style.display = 'none';
      if (!was) barFlip = false;
      barCollapsed = false; bodyWrap.style.display = 'block';
      placeBar();
      if (prefs.translate && prefs.auto) runTranslate(curText);
      armHide(8);   // safety net: if no translation ever arrives (offline, auto off, error) the bar still closes
    }
    scanAppPopup(); setTimeout(scanAppPopup, 250); setTimeout(scanAppPopup, 700);
    if (prefs.hideTb) hideNativeTb(0);
    if (prefs.lockBars) lockNow(1500);
  }
  function stripInv(t) { return (t || '').replace(/[\u00AD\u200B-\u200D\u2060]/g, ''); }
  function isDbl() { return !!prefs.barsHold || prefs.gest === 'dbl'; }
  function paragraphText(sel) {
    try {
      var n = sel.getRangeAt(0).commonAncestorContainer;
      if (n.nodeType === 3) n = n.parentNode;
      while (n && n !== document.body && !/^(P|DIV|LI|H[1-6]|BLOCKQUOTE)$/.test(n.nodeName)) n = n.parentNode;
      return (n && n !== document.body) ? stripInv(n.textContent).replace(/[\s\u00A0]+/g, ' ').trim() : '';
    } catch (e) { return ''; }
  }
  function onSel() {
    var sel = window.getSelection(), raw = '', inRoot = false;
    if (sel && sel.rangeCount) { raw = stripInv(sel.toString()); inRoot = inContent(sel.getRangeAt(0).commonAncestorContainer); }
    var full = raw.replace(/[\s\u00A0]+/g, ' ').trim();
    if (inRoot && full.length >= 2 && full.length <= MAX_SELECT) {
      if (isDbl() && !forceShow && !bubOpen() && !/\s/.test(full)) return;
      var now = Date.now();
      var active = tDown || (tStart.t > 0 && tEnd >= tStart.t && now - tEnd < 2500);
      var heldFor = (tDown ? now : tEnd) - tStart.t;
      if (!isDbl() && prefs.hold > 420 && active && !forceShow && heldFor < prefs.hold) {
        if (tDown) { clearTimeout(holdT); holdT = setTimeout(onSel, prefs.hold - heldFor + 30); }
        return;
      }
      forceShow = false;
      var changed = full !== curText;
      curText = full;
      curPara = paragraphText(sel);
      try { curRange = sel.getRangeAt(0).cloneRange(); } catch (e) { curRange = null; }
      try { curOff = curRange ? selOffset(curRange) : -1; } catch (e) { curOff = -1; }
      var term = cleanTerm(raw);
      curTerm = (term.length >= 2 && term.length <= 40 && term.split(' ').length <= 4) ? term : '';
      showBar(changed);
    } else if (bubOpen()) {
      /* the bubble keeps its own highlight */
    } else if ((prefs.hideTb || detached) && barOpen() && (!sel || !sel.rangeCount || sel.isCollapsed || Date.now() < keepBarUntil)) {
      /* the native selection was cleared on purpose: keep our bar */
    } else if (Date.now() - barTouched > 1500) {
      var ae = document.activeElement;
      if (barOpen() && ae && /^(INPUT|TEXTAREA)$/.test(ae.nodeName) && bar.contains(ae)) return;
      curText = ''; hideBar();
    }
  }
  /* A word can be split over several text nodes (Bionic Reading: <b>Cul</b>tivation, colored pieces…):
     read the whole paragraph as one string, find the word there, then map it back to the nodes. */
  function blockOf(n) {
    var e = n.nodeType === 3 ? n.parentNode : n;
    while (e && e !== document.body && !/^(P|DIV|LI|H[1-6]|BLOCKQUOTE|TD|SECTION|ARTICLE)$/.test(e.nodeName)) e = e.parentNode;
    return e || document.body;
  }
  function wordRange(node, offset) {
    var block = blockOf(node), nodes = [], str = '', prevB = null, br = false, n, pos = -1;
    var tw = document.createTreeWalker(block, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, null);
    while ((n = tw.nextNode())) {
      if (n.nodeType === 1) { if (n.nodeName === 'BR') br = true; continue; }
      if (n.parentNode.closest && n.parentNode.closest('.lnr-ui,script,style')) continue;
      var bk = blockOf(n);
      if (br || (prevB && bk !== prevB)) str += '\n';
      br = false; prevB = bk;
      if (n === node) pos = str.length + offset;
      nodes.push({ n: n, s: str.length }); str += n.nodeValue;
    }
    if (pos < 0) return null;
    var wr = new RegExp(UNI ? '[\\p{L}\\p{M}0-9\'’\\u00AD\\u200B-\\u200D\\u2060\\u2010\\u2011-]' : '[A-Za-z\\u00C0-\\u024F0-9\'’\\u00AD\\u200B-\\u200D\\u2060\\u2010\\u2011-]', UNI ? 'u' : '');
    var core = new RegExp(UNI ? '[\\p{L}0-9]' : '[A-Za-z\\u00C0-\\u024F0-9]', UNI ? 'u' : '');
    var a = pos, b = pos;
    while (a > 0 && wr.test(str.charAt(a - 1))) a--;
    while (b < str.length && wr.test(str.charAt(b))) b++;
    while (a < b && !core.test(str.charAt(a))) a++;      // drop quotes / dashes around the word
    while (b > a && !core.test(str.charAt(b - 1))) b--;
    return a < b ? mkRange({ nodes: nodes }, a, b) : null;
  }
  /* true when the point is really on the word (a tap in an empty area must not translate the nearest word) */
  function onWord(rg, x, y) {
    var rs = rg.getClientRects ? rg.getClientRects() : null;
    if (!rs || !rs.length) return true;
    for (var i = 0; i < rs.length; i++) if (x >= rs[i].left - 14 && x <= rs[i].right + 14 && y >= rs[i].top - 10 && y <= rs[i].bottom + 10) return true;
    return false;
  }
  function selectWordAt(x, y) {
    try {
      cancelClear();
      var r = document.caretRangeFromPoint ? document.caretRangeFromPoint(x, y) : null;
      if (!r || r.startContainer.nodeType !== 3 || !inContent(r.startContainer)) return;
      var rg = wordRange(r.startContainer, r.startOffset);
      if (!rg || !onWord(rg, x, y)) return;
      ownSelUntil = Date.now() + 120;   // the browser fires selectstart for our own selection too
      var s = window.getSelection(); s.removeAllRanges(); s.addRange(rg);
      forceShow = true;
      clearTimeout(selTimer); setTimeout(function () { onSel(); forceShow = false; }, 0);
    } catch (e) {}
  }
  document.addEventListener('selectionchange', function () { clearTimeout(selTimer); selTimer = setTimeout(onSel, 250); if (selActive()) setTimeout(scanAppPopup, 350); });
  var tScroll = '';
  function scrollPos() {
    try { var se = document.scrollingElement || document.documentElement || document.body; return (se.scrollTop || 0) + '|' + (se.scrollLeft || 0) + '|' + (window.pageYOffset || 0); } catch (e) { return ''; }
  }
  document.addEventListener('touchstart', function (e) {
    if (e.touches && e.touches.length > 1) { tDown = false; moved = true; clearTimeout(ownT); return; }   // pinch / two fingers: never a long-press
    if (!e.touches || e.touches.length !== 1 || !inContent(e.target)) return;
    var t = e.touches[0];
    tDown = true; moved = false; tStart = { t: Date.now(), x: t.clientX, y: t.clientY }; tScroll = scrollPos();
    clearTimeout(ownT);
    /* the word is selected only if the finger did not move AND the page did not scroll while holding */
    if (prefs.hold <= 420 && !isDbl()) ownT = setTimeout(function () { if (tDown && !moved && scrollPos() === tScroll) selectWordAt(tStart.x, tStart.y); }, prefs.hold);
  }, { passive: true, capture: true });
  document.addEventListener('touchmove', function (e) {
    if (!tDown || !e.touches || !e.touches.length) return;
    var t = e.touches[0], dx = t.clientX - tStart.x, dy = t.clientY - tStart.y;
    if (dx * dx + dy * dy > 64) { moved = true; clearTimeout(ownT); }   // more than ~8px = a drag / scroll, not a hold
  }, { passive: true, capture: true });
  /* any scroll (in the page or in an inner container) while the finger is down cancels the long-press */
  window.addEventListener('scroll', function () {
    if (tDown && Date.now() - tStart.t > 80) { moved = true; clearTimeout(ownT); }
  }, { passive: true, capture: true });
  ['touchend', 'touchcancel'].forEach(function (ev) {
    document.addEventListener(ev, function () { if (tDown) { tDown = false; tEnd = Date.now(); if (selActive() || barOpen() || bubOpen()) lockNow(1200); } clearTimeout(ownT); }, { passive: true, capture: true });
  });

  /* ---- Tapping to close the selection bar must not open app menus ---- */
  var gSwallow = false, gMoved = false, gx = 0, gy = 0, swallowUntil = 0;
  function barOpen() { return bar && bar.style.display === 'block'; }
  /* a real text selection in the chapter exists (so the native toolbar may be showing, even if our bar is not yet) */
  function selActive() {
    try { var s = window.getSelection(); return !!(s && s.rangeCount && !s.isCollapsed && inContent(s.getRangeAt(0).commonAncestorContainer)); } catch (e) { return false; }
  }
  function ours(e) { return e.target && e.target.closest && e.target.closest('.lnr-ui'); }
  window.addEventListener('touchstart', function (e) {
    if (!prefs.swallow || !(barOpen() || bubOpen() || selActive()) || ours(e) || !e.touches || e.touches.length !== 1) { gSwallow = false; return; }
    gSwallow = true; gMoved = false; gx = e.touches[0].clientX; gy = e.touches[0].clientY;
    e.stopImmediatePropagation();
  }, { capture: true, passive: true });
  window.addEventListener('touchmove', function (e) {
    if (!gSwallow || !e.touches || !e.touches.length) return;
    if (Math.abs(e.touches[0].clientX - gx) + Math.abs(e.touches[0].clientY - gy) > 10) gMoved = true;
  }, { capture: true, passive: true });
  ['touchend', 'touchcancel'].forEach(function (ev) {
    window.addEventListener(ev, function (e) {
      if (!gSwallow) return;
      gSwallow = false;
      e.stopImmediatePropagation();
      swallowUntil = Date.now() + 600; lockNow(1200);
      if (ev === 'touchend' && !gMoved) { clearTimeout(selTimer); clearSel(); curText = ''; barTouched = 0; closeBub(); hideBar(); if (isDbl()) lastTap = { t: Date.now(), x: gx, y: gy }; }
    }, { capture: true, passive: true });
  });
  ['click', 'mousedown', 'mouseup', 'pointerdown', 'pointerup'].forEach(function (ev) {
    window.addEventListener(ev, function (e) {
      if (Date.now() < swallowUntil && !ours(e)) { e.stopImmediatePropagation(); if (e.cancelable) e.preventDefault(); }
    }, true);
  });

  /* ---- Lock the app top/bottom/side bars during translation ---- */
  var lockUntil = 0, keepBarUntil = 0, heldHide = [];
  function lockNow(ms) { lockUntil = Math.max(lockUntil || 0, Date.now() + ms); }
  /* v19.1 double-tap mode: the app opens its bars on the FIRST tap of the double tap. We hold that message for 0.4 s;
     if the second tap arrives it is dropped (so the bars never flash), otherwise it is sent (a single tap still opens the bars). */
  function dropHeldHide() { heldHide.forEach(function (t) { clearTimeout(t); }); heldHide = []; }
  function barsLocked() {
    return !!prefs.lockBars && (barOpen() || bubOpen() || selActive() || (tDown && Date.now() - tStart.t > 250) || Date.now() < lockUntil);
  }
  var ownSelUntil = 0, appToggle = null;   // sends the app's own "show / hide bars" message (used by the long press)
  var barT = 0, barHeld = false, barX = 0, barY = 0, lastScroll = 0, lastSwipe = 0, fling = false, swiped = false;
  window.addEventListener('scroll', function () { lastScroll = Date.now(); }, { passive: true, capture: true });
  document.addEventListener('touchstart', function (e) {
    clearTimeout(barT); barHeld = false; swiped = false;
    fling = Date.now() - lastScroll < 120 && Date.now() - lastSwipe < 2500;   // this touch only stops a running scroll
    if (!prefs.barsHold || fling || !e.touches || e.touches.length !== 1 || !inContent(e.target) || e.target.closest('a')) return;
    barX = e.touches[0].clientX; barY = e.touches[0].clientY;
    barT = setTimeout(function () {
      if (barOpen() || bubOpen() || selActive() || !appToggle) return;
      barHeld = true; closeNm();
      try { appToggle(); } catch (x) {}
    }, Math.max(350, +prefs.barMs || 500));
  }, { passive: true, capture: true });
  document.addEventListener('touchmove', function (e) {
    if (!e.touches || !e.touches.length) return;
    var dx = e.touches[0].clientX - barX, dy = e.touches[0].clientY - barY;
    if (e.touches.length > 1 || dx * dx + dy * dy > 100) { swiped = true; clearTimeout(barT); }
  }, { passive: true, capture: true });
  ['touchend', 'touchcancel'].forEach(function (ev) {
    document.addEventListener(ev, function () {
      clearTimeout(barT);
      if (swiped) lastSwipe = Date.now();
      if (barHeld) swallowUntil = Date.now() + 600;   // the click that may follow a long press does nothing else
    }, { passive: true, capture: true });
  });
  /* long press must not select text or open the Android menu while it is used for the bars */
  ['selectstart', 'contextmenu'].forEach(function (ev) {
    document.addEventListener(ev, function (e) {
      var t = e.target; if (t && t.nodeType === 3) t = t.parentNode;
      if (prefs.barsHold && Date.now() > ownSelUntil && inContent(t)) e.preventDefault();
    }, true);
  });
  /* the app toggles its bars by posting {type:'hide'} to React Native: drop the message sent by a tap */
  (function () {
    var tries = 0;
    function install() {
      var rn = window.ReactNativeWebView;
      if (!rn) { if (tries++ < 40) setTimeout(install, 500); return; }
      if (rn.__lnrW) return;
      var orig = rn.postMessage;
      appToggle = function () { orig.call(rn, JSON.stringify({ type: 'hide' })); };
      var wrapped = function (m) {
        try {
          var o = typeof m === 'string' ? JSON.parse(m) : m;
          if (o && o.type === 'hide' && (prefs.barsHold || barsLocked())) return;
          if (o && o.type === 'hide' && prefs.gest === 'dbl' && prefs.lockBars) {
            var args = arguments, tm0 = setTimeout(function () { heldHide = heldHide.filter(function (x) { return x !== tm0; }); if (!barsLocked()) orig.apply(rn, args); }, 400);
            heldHide.push(tm0);
            return;
          }
          if (o && o.type === 'speak' && !ownSpeak && typeof o === 'object') lastSpeak = o;
        } catch (e) {}
        return orig.apply(rn, arguments);
      };
      try { rn.postMessage = wrapped; rn.__lnrW = 1; } catch (e) {}
      if (rn.postMessage !== wrapped) {
        try { Object.defineProperty(window, 'ReactNativeWebView', { value: { postMessage: wrapped, __lnrW: 1 }, configurable: true, writable: true }); } catch (e) {}
      }
    }
    install();
  })();
  /* hide the native Copy / Share / Select all toolbar: keep a visual highlight, then clear the real selection */
  function hideNativeTb(n) {
    if (tDown && n < 30) { setTimeout(function () { hideNativeTb(n + 1); }, 150); return; }
    setTimeout(function () {
      if (!prefs.hideTb || !barOpen()) return;
      try {
        var s = window.getSelection();
        if (s && s.rangeCount && !s.isCollapsed && window.CSS && CSS.highlights && window.Highlight) {
          CSS.highlights.set('lnr-sel', new Highlight(s.getRangeAt(0).cloneRange()));
        }
      } catch (e) {}
      keepBarUntil = Date.now() + 1500;
      clearSel();
    }, 150);
  }

  /* ---- Hide the app Remove / Replace bar (if part of the page) ---- */
  function scanAppPopup() {
    if (!prefs.hidePop) return;
    var tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null), n, list = [];
    while ((n = tw.nextNode())) {
      var v = n.nodeValue.trim();
      if (v.length > 12 || !/^(remove|replace)$/i.test(v)) continue;
      if (n.parentNode.closest && n.parentNode.closest('.lnr-ui,#LNReader-chapter p,.nh')) continue;
      list.push(n);
    }
    list.forEach(function (t) {
      var e = t.parentNode, found = null, i = 0;
      while (e && e !== document.body && i < 5) {
        var pos = getComputedStyle(e).position;
        if ((pos === 'fixed' || pos === 'absolute' || pos === 'sticky') && e.textContent.replace(/\s+/g, '').length <= 24) found = e;
        e = e.parentNode; i++;
      }
      if (found && !found.__lnrHid) {
        found.__lnrHid = true;
        found.setAttribute('data-lnr-hid', '1');
        found.style.setProperty('display', 'none', 'important');
      }
    });
  }

  /* ================= Settings panel ⚙ ================= */
  var gear = null, sheet = null, sheetBody = null, curTab = 'look', tabBtns = {}, gearAwake = false, gearT = null;
  var TABS = [['look', 'Appearance'], ['lang', 'Language'], ['feat', 'Features'], ['foot', 'Bar'], ['dict', 'Dictionary'], ['xbar', 'Translate bar']];
  var FNAMES = { bat: 'Battery level', pct: 'Chapter progress', time: 'Clock', rt: 'Reading time' };

  function moveOrder(k, d) {
    var o = prefs.forder, i = o.indexOf(k), j = i + d;
    if (i < 0 || j < 0 || j >= o.length) return;
    o.splice(i, 1); o.splice(j, 0, k);
    savePrefs(); applyAll(); renderTab();
  }

  function renderTab() {
    sheetBody.textContent = '';
    Object.keys(tabBtns).forEach(function (k) {
      tabBtns[k].style.background = k === curTab ? '#4DA3FF' : '#444';
      tabBtns[k].style.color = k === curTab ? '#000' : '#fff';
    });
    var b = sheetBody, firstTab = tabBtns[Object.keys(tabBtns)[0]];
    if (firstTab) firstTab.parentNode.style.visibility = curTab === 'quick' ? 'hidden' : 'visible';
    if (curTab === 'quick') {
      b.appendChild(sliderRow('Font size', 'fsz', 7, 24, 1, 'px', 12));
      b.appendChild(sliderRow('Background strength', 'fbg', 0, 100, 5, '%', 45));
      b.appendChild(sliderRow('Glass blur', 'fblur', 0, 24, 1, 'px', 10));
      b.appendChild(pill('More', '#444', '#fff', function () { curTab = 'foot'; renderTab(); }));
      return;
    }
    if (!storageOK) b.appendChild(el('div', 'background:#7a2a00;border-radius:8px;padding:8px;margin-bottom:8px;font-size:12px;line-height:1.5;', 'Storage is not working on this page, so settings revert to the defaults with every chapter. Open the Dictionary tab, press "Copy my settings as code" and paste the result at the top of the code in place of PRESET and USER_PRESET to make them permanent.'));
    if (curTab === 'lang') {
      [['tl', 'Translate to', TL()], ['sl', 'Novel language', SL()]].forEach(function (x) {
        var kind = x[0], cur = x[2];
        var row = el('div', 'display:flex;justify-content:space-between;align-items:center;gap:8px;margin:8px 0;');
        row.appendChild(el('div', '', x[1] + ': ' + langName(cur)));
        row.appendChild(pill(langOpen === kind ? 'Close' : 'Change', '#4DA3FF', '#000', function () { langOpen = langOpen === kind ? '' : kind; langQ = ''; renderTab(); }));
        b.appendChild(row);
        if (langOpen !== kind) return;
        var inp = document.createElement('input');
        inp.type = 'text'; inp.placeholder = 'Search language\u2026'; inp.value = langQ;
        inp.style.cssText = 'width:100%;box-sizing:border-box;background:#333;color:#fff;border:0;border-radius:8px;padding:8px;font:14px sans-serif;margin:6px 0;';
        var box = el('div', 'max-height:240px;overflow-y:auto;border-radius:8px;background:#2a2a2a;margin-bottom:8px;');
        var fill = function () {
          box.textContent = '';
          var q = langQ.trim().toLowerCase(), items = LANGS.slice();
          if (kind === 'sl') items.unshift(['auto', 'Auto-detect', '']);
          items.forEach(function (l) {
            if (q && (l[1] + ' ' + l[2] + ' ' + l[0]).toLowerCase().indexOf(q) < 0) return;
            var it = el('div', 'padding:9px 10px;border-bottom:1px solid rgba(255,255,255,.08);' + (l[0] === cur ? 'background:#1d4e89;font-weight:bold;' : ''), l[1] + (l[2] ? '  (' + l[2] + ')' : ''));
            it.addEventListener('click', function () { setLang(kind, l[0]); langOpen = ''; renderTab(); });
            box.appendChild(it);
          });
        };
        inp.addEventListener('input', function () { langQ = inp.value; fill(); });
        b.appendChild(inp); b.appendChild(box); fill();
      });
      b.appendChild(el('div', 'font-size:12px;opacity:.65;line-height:1.5;', 'To keep the language after closing the app: Dictionary \u2192 Copy ALL settings as code.'));
    } else if (curTab === 'look') {
      b.appendChild(sliderRow('Line height', 'lh', 1.2, 2.6, 0.1, ''));
      b.appendChild(sliderRow('Paragraph spacing', 'ps', 0.2, 2, 0.1, ' em'));
      b.appendChild(sliderRow('Warm filter (eye comfort)', 'warm', 5, 60, 5, '%'));
      b.appendChild(sliderRow('Extra dimming', 'dim', 5, 70, 5, '%'));
      b.appendChild(toggleRow('Justify text', 'justify'));
      b.appendChild(toggleRow('Pure black background (AMOLED)', 'amoled'));
      b.appendChild(toggleRow('Bold realm / rank names', 'bold'));
      b.appendChild(toggleRow('Custom font (see MY_FONT at the top of the code)', 'font'));
      b.appendChild(el('div', 'margin-top:10px;font-weight:bold;', '⚙ icon (you can drag it with your finger)'));
      b.appendChild(segRow('Side', 'gside', [['r', 'Right'], ['l', 'Left']]));
      b.appendChild(sliderRow('Position from top', 'gy', 2, 92, 1, '%', 42));
      b.appendChild(toggleRow('Semi-hidden and transparent at the edge', 'ghide'));
    } else if (curTab === 'feat') {
      b.appendChild(toggleRow('Color realm / rank names', 'colors', function () { if (prefs.colors) run(true); else { resetColors(); } }));
      b.appendChild(toggleRow('Translate selected text', 'translate'));
      b.appendChild(toggleRow('Auto-translate on selection', 'auto'));
      b.appendChild(toggleRow('App bars open by long press only (double tap = translate)', 'barsHold'));
      b.appendChild(sliderRow('Long-press duration for the app bars', 'barMs', 350, 1200, 50, ' ms', 500));
      b.appendChild(sliderRow('Long-press duration on a word (only when the option above is off)', 'hold', 150, 1500, 50, ' ms', 350));
      b.appendChild(el('div', 'opacity:.55;font-size:11px;padding:2px 2px 6px;', 'Under 420 = faster than Android. Over 600 = you must keep holding for that long'));
      b.appendChild(segRow('Selection bar position', 'barPos', [[0, 'Auto'], [1, 'Top'], [2, 'Bottom']]));
      b.appendChild(toggleRow('Tapping to close the selection bar does not open app menus', 'swallow'));
      b.appendChild(toggleRow('Hide the Remove/Replace bar of the app', 'hidePop'));
      b.appendChild(toggleRow('Speak with the app voice (offline)', 'ttsApp'));
      b.appendChild(toggleRow('Block the app top/bottom/side bars during translation', 'lockBars'));
      b.appendChild(toggleRow('Hide the Copy/Share/Select-all floating toolbar', 'hideTb'));
      b.appendChild(toggleRow('Try to hide the sidebar (if part of the page)', 'hideSide'));
      b.appendChild(el('div', 'opacity:.55;font-size:11px;padding:2px 2px 6px;', 'If the sidebar or Remove/Replace are still visible, they are part of the app UI itself and cannot be hidden by the code'));
      b.appendChild(toggleRow('Thoughts { } in italics', 'thoughts'));
      b.appendChild(toggleRow('Scene dividers ◆ ◆ ◆', 'scene'));
      b.appendChild(toggleRow('System messages [ ] in a frame', 'sys'));
      b.appendChild(toggleRow('Hide ads and site lines', 'junk'));
      b.appendChild(toggleRow('Hide first/last chapter lines (follow me…)', 'junkEdge', function () { run(false); renderTab(); }));
      b.appendChild(toggleRow('Reading time line', 'meta'));
      b.appendChild(toggleRow('18+ rating in the chapter line', 'rate', function () { run(false); }));
      var hid = document.querySelectorAll('p.lnr-junk');
      b.appendChild(el('div', 'margin-top:8px;opacity:.7;font-size:12px;', 'Hidden on page: ' + hid.length + (hid.length ? ' (press Restore if hidden by mistake)' : '')));
      for (var hI = 0; hI < Math.min(6, hid.length); hI++) (function (p) {
        var t = p.textContent.replace(/[\s\u00A0]+/g, ' ').trim();
        var r = row(t.slice(0, 70));
        r.firstChild.style.fontSize = '12px'; r.firstChild.style.opacity = '.8';
        r.appendChild(pill('Restore', '#4DA3FF', '#000', function () { user.keep[t] = 1; saveAll(); run(false); renderTab(); }));
        b.appendChild(r);
      })(hid[hI]);
    } else if (curTab === 'foot') {
      updateFooter();
      b.appendChild(el('div', 'padding:6px 2px;opacity:.75;font-size:12px;direction:ltr;', 'Detected: ' + ftInfo));
      b.appendChild(segRow('Clock format', 'f12', [[0, '24-hour'], [1, 'AM / PM']]));
      b.appendChild(toggleRow('Reading time icon ⏱ in the bar', 'frt'));
      b.appendChild(el('div', 'margin-top:8px;font-weight:bold;', 'Item order (applies when customization is on)'));
      prefs.forder.forEach(function (k, i) {
        var r = row((i + 1) + '. ' + FNAMES[k]);
        r.appendChild(pill('▲', '#444', '#fff', function () { moveOrder(k, -1); }));
        r.appendChild(pill('▼', '#444', '#fff', function () { moveOrder(k, 1); }));
        b.appendChild(r);
      });
      b.appendChild(toggleRow('Customize bar appearance (turn on for the options below to work)', 'fcustom'));
      b.appendChild(sliderRow('Font size', 'fsz', 7, 24, 1, 'px', 12));
      b.appendChild(sliderRow('Background strength', 'fbg', 0, 100, 5, '%', 45));
      b.appendChild(sliderRow('Whole bar visibility', 'fop', 0, 100, 5, '%', 100));
      b.appendChild(sliderRow('Text visibility', 'ftx', 0, 100, 5, '%', 100));
      b.appendChild(sliderRow('Distance from edge', 'fbot', 0, 140, 2, 'px', 0));
      b.appendChild(sliderRow('Spacing between items', 'fgap', 0, 40, 1, 'px', 8));
      b.appendChild(sliderRow('Frame height', 'fpad', 0, 20, 1, 'px', 4));
      b.appendChild(sliderRow('Corner radius', 'frad', 0, 30, 1, 'px', 10));
      b.appendChild(segRow('Frame color', 'fcol', [[3, 'Auto'], [0, 'Black'], [1, 'Gray'], [2, 'White']]));
      b.appendChild(sliderRow('Glass blur', 'fblur', 0, 24, 1, 'px', 10));
      b.appendChild(sliderRow('Side padding', 'fpadx', 0, 20, 1, 'px', 10));
      b.appendChild(toggleRow('Smart hide (show only when scrolling up)', 'fauto', function () { barVisible(!prefs.fauto); }));
      b.appendChild(toggleRow('Open settings by tapping the bar (hide ⚙)', 'gbar', placeGear));
      b.appendChild(toggleRow('Bar at top of screen', 'ftop'));
      b.appendChild(toggleRow('Hide clock', 'fhtime'));
      b.appendChild(toggleRow('Hide battery percentage', 'fhbat'));
      b.appendChild(toggleRow('Show chapter completion percentage (\uD83D\uDCD6)', 'fcp'));
      b.appendChild(toggleRow('Hide chapter percentage', 'fhpct'));
      b.appendChild(toggleRow('Hide the whole bar', 'fhide'));
    } else if (curTab === 'xbar') {
      renderXbar(b);
    } else {
      var nU = Object.keys(user.terms).length, nB = Object.keys(user.block).length, nL = Object.keys(learned).length;
      b.appendChild(el('div', 'padding:6px 2px;opacity:.8;font-size:13px;', 'Learned: ' + nL + ' • Names added: ' + nU + '  • Removed: ' + nB + ' • Storage: ' + (storageOK ? 'working' : 'not working')));
      var dirty = codeDirty();
      b.appendChild(el('div', 'border-radius:8px;padding:8px;margin:4px 0 8px;font-size:12px;line-height:1.5;background:' + (dirty ? '#7a4a00' : '#1f4d2e') + ';',
        dirty ? '⚠ You have changes that are NOT in the code yet. Tap “Copy ALL settings as code”, then paste it over the 2 lines at the very top of your custom JS (PRESET / USER_PRESET). The orange dot on ⚙ goes away after you paste and reopen the chapter.'
              : '✅ The code at the top matches your current settings.'));
      b.appendChild(toggleRow('Copy the code automatically when I close this panel (if something changed)', 'autoCopy'));
      var ta = document.createElement('textarea');
      ta.style.cssText = 'width:100%;box-sizing:border-box;height:80px;background:#333;color:#fff;border:0;border-radius:8px;padding:6px;font:12px monospace;direction:ltr;';
      ta.placeholder = 'The dictionary will appear here after "Copy" — or paste a saved dictionary and press Import';
      b.appendChild(ta);
      var bt = el('div', '');
      bt.appendChild(pill('Copy dictionary', '#4DA3FF', '#000', function () {
        var str = JSON.stringify({ v: 2, user: user, learned: learned });
        ta.value = str;
        copyText(str, function (ok) { banner(ok ? 'Copied' : 'Copy it manually from the box', ok ? '#067' : '#c60'); });
      }));
      bt.appendChild(pill('\uD83D\uDCCB Copy ALL settings as code', '#FFD93D', '#000', function () { copyCode(function (ok, code) { ta.value = code; renderTab(); }); }));
      bt.appendChild(pill('\uD83D\uDCBE Save settings now', '#FFD93D', '#000', function () { snapSave(); renderTab(); }));
      bt.appendChild(pill('\u21A9 Back one step', '#FF9F43', '#000', function () { snapBack(); renderTab(); }));
      bt.appendChild(pill('Import', '#3DDC84', '#000', function () {
        try {
          snapAdd('before import');
          var d = JSON.parse(ta.value), k;
          var u = d.user || {};
          ['terms', 'block', 'custom', 'keep'].forEach(function (f) { if (u[f]) for (k in u[f]) user[f][k] = u[f][k]; });
          (u.rep || []).forEach(function (x) { if (!user.rep.some(function (y) { return y[0] === x[0] && y[1] === x[1]; })) user.rep.push(x); });
          (u.del || []).forEach(function (x) { if (user.del.indexOf(x) < 0) user.del.push(x); });
          (u.palette || []).forEach(function (x) { if (palIndex(palHex(x)) < 0) user.palette.push(x); else if (palName(x)) palAdd(palHex(x), palName(x)); });
          if (d.learned) for (k in d.learned) learned[k] = d.learned[k];
          saveAll(); buildRe(); run(true);
          banner('Import complete', '#067'); renderTab();
        } catch (e) { banner('Invalid JSON', '#c00'); }
      }));
      var armed2 = null;
      var danger = function (label, fn) {
        var p = pill(label, '#B33', '#fff', function () {
          if (armed2 !== p) { armed2 = p; p.textContent = 'Sure? Tap again'; setTimeout(function () { armed2 = null; p.textContent = label; }, 3000); return; }
          fn(); renderTab();
        });
        return p;
      };
      bt.appendChild(danger('Clear learned', function () { learned = {}; saveAll(); buildRe(); run(true); }));
      bt.appendChild(danger('Clear my edits', function () { user.terms = {}; user.block = {}; user.custom = {}; user.keep = {}; saveAll(); buildRe(); run(true); }));
      b.appendChild(bt);
      var hist = el('div', 'margin-top:10px;');
      hist.appendChild(el('div', 'font-weight:bold;font-size:13px;', 'Saved versions (newest first, ● = current)'));
      var curS = snapState();
      if (!snaps.length) hist.appendChild(el('div', 'opacity:.6;font-size:12px;padding:4px 2px;', 'Nothing saved yet'));
      snaps.slice().reverse().slice(0, 8).forEach(function (sn) {
        var hr = el('div', 'display:flex;align-items:center;gap:8px;margin:4px 0;font-size:12px;direction:ltr;');
        hr.appendChild(el('div', 'flex:1;min-width:0;', (sn.s === curS ? '\u25CF ' : '') + (SNLAB[sn.l] || sn.l) + '  \u00B7  ' + snapTime(sn.t)));
        if (sn.s !== curS) hr.appendChild(pill('Restore', '#444', '#fff', function () { snapGo(sn.s); renderTab(); }));
        hist.appendChild(hr);
      });
      b.appendChild(hist);
      function listSec(title, items, labelFn, delFn, note) {
        if (!items.length) return;
        b.appendChild(el('div', 'margin-top:10px;font-weight:bold;', title + ' (' + items.length + ')'));
        items.slice(0, 40).forEach(function (it) {
          var r = row(labelFn(it));
          r.firstChild.style.fontSize = '12px';
          r.appendChild(pill('✕', '#444', '#fff', function () { delFn(it); saveAll(); buildRe(); run(true); if (note) banner(note, '#c60'); renderTab(); }));
          b.appendChild(r);
        });
      }
      listSec('Realm names I removed color from', Object.keys(user.block), function (t) { return '🚫 ' + t; }, function (t) { delete user.block[t]; });
    }
  }
  function toggleSheet(keepTab) {
    if (!sheet) {
      sheet = ui(el('div', 'position:fixed;left:6px;right:6px;bottom:6px;max-height:64vh;overflow:auto;z-index:99999;background:rgba(22,22,26,.98);color:#fff;border-radius:14px;padding:10px;font:14px sans-serif;direction:ltr;text-align:left;box-shadow:0 4px 20px rgba(0,0,0,.8);display:none;'));
      var head = el('div', 'display:flex;align-items:center;gap:4px;margin-bottom:6px;');
      var tabs = el('div', 'flex:1;display:flex;gap:4px;overflow-x:auto;white-space:nowrap;');
      TABS.forEach(function (t) {
        var tb = el('button', 'flex:0 0 auto;border:0;border-radius:10px;padding:7px 10px;font:13px sans-serif;', t[1]);
        tb.addEventListener('click', function () { curTab = t[0]; renderTab(); });
        tabBtns[t[0]] = tb; tabs.appendChild(tb);
      });
      var x = el('button', 'border:0;border-radius:10px;padding:7px 12px;font:13px sans-serif;background:#444;color:#fff;', '✕');
      x.addEventListener('click', function () { closeSheet(); });
      head.appendChild(tabs); head.appendChild(x);
      sheetBody = el('div', '');
      sheet.appendChild(head); sheet.appendChild(sheetBody);
      ['touchstart', 'touchend', 'mousedown', 'mouseup', 'click'].forEach(function (ev) { sheet.addEventListener(ev, function (e) { e.stopPropagation(); }); });
      document.body.appendChild(sheet);
    }
    if (sheet.style.display === 'block') { closeSheet(); return; }
    if (!keepTab) curTab = 'quick';
    sheet.style.display = 'block';
    renderTab(); placeGear();
  }

  /* ---- Draggable ⚙ icon ---- */
  function placeGear() {
    if (!gear) return;
    var side = prefs.gside === 'l' ? 'l' : 'r';
    var top = Math.max(0, Math.min(window.innerHeight - 46, window.innerHeight * prefs.gy / 100));
    gear.style.top = top + 'px';
    gear.style.display = (prefs.gbar && !prefs.fhide && document.getElementById('reader-footer-wrapper')) ? 'none' : '';
    if (side === 'r') { gear.style.right = '0'; gear.style.left = 'auto'; gear.style.borderRadius = '12px 0 0 12px'; }
    else { gear.style.left = '0'; gear.style.right = 'auto'; gear.style.borderRadius = '0 12px 12px 0'; }
    var hidden = prefs.ghide && !gearAwake && !(sheet && sheet.style.display === 'block');
    gear.style.transform = hidden ? 'translateX(' + (side === 'r' ? '55%' : '-55%') + ')' : 'none';
    gear.style.opacity = hidden ? '.35' : '.7';
  }
  function wakeGear() {
    gearAwake = true; placeGear();
    clearTimeout(gearT);
    gearT = setTimeout(function () { gearAwake = false; placeGear(); }, 3000);
  }
  function buildGear() {
    gear = ui(el('div', 'position:fixed;width:34px;height:46px;line-height:46px;text-align:center;background:rgba(70,70,80,.9);color:#fff;font-size:18px;z-index:99997;touch-action:none;-webkit-user-select:none;user-select:none;transition:transform .2s,opacity .2s;', '⚙'));
    document.body.appendChild(gear);
    gearDot = ui(el('span', 'position:absolute;top:3px;left:3px;width:9px;height:9px;border-radius:50%;background:#FF9F43;display:none;pointer-events:none;'));
    gear.appendChild(gearDot); codeDirtyUpdate();
    var drag = null, usedTouch = false;
    gear.addEventListener('touchstart', function (e) {
      e.stopPropagation(); usedTouch = true;
      var t = e.touches[0];
      drag = { x: t.clientX, y: t.clientY, moved: false, top: gear.getBoundingClientRect().top, lx: t.clientX };
      wakeGear();
    }, { passive: true });
    gear.addEventListener('touchmove', function (e) {
      if (!drag) return;
      var t = e.touches[0], dx = t.clientX - drag.x, dy = t.clientY - drag.y;
      if (Math.abs(dx) + Math.abs(dy) > 8) drag.moved = true;
      if (drag.moved) {
        e.preventDefault();
        drag.lx = t.clientX;
        gear.style.top = Math.max(0, Math.min(window.innerHeight - 46, drag.top + dy)) + 'px';
        gear.style.left = (t.clientX - 17) + 'px'; gear.style.right = 'auto'; gear.style.transform = 'none';
      }
    }, { passive: false });
    gear.addEventListener('touchend', function (e) {
      e.stopPropagation();
      if (e.cancelable) e.preventDefault();
      if (drag && drag.moved) {
        var top = parseFloat(gear.style.top) || 0;
        prefs.gy = Math.round(top * 100 / window.innerHeight);
        prefs.gside = drag.lx < window.innerWidth / 2 ? 'l' : 'r';
        savePrefs(); placeGear(); wakeGear();
      } else toggleSheet();
      drag = null;
    });
    gear.addEventListener('click', function (e) { e.stopPropagation(); if (!usedTouch) toggleSheet(); usedTouch = false; });
    ['mousedown', 'mouseup'].forEach(function (ev) { gear.addEventListener(ev, function (e) { e.stopPropagation(); }); });
    placeGear();
  }
  window.addEventListener('resize', placeGear);

  /* ---- Smart hide: the bar shows only while scrolling up, then fades after 2 s ---- */
  var barT = 0, lastY = new WeakMap();
  function barVisible(on) {
    clearTimeout(barT);
    document.documentElement.classList.toggle('lnr-boff', !on && !!prefs.fauto);
    if (on) barT = setTimeout(function () { barVisible(false); }, 2000);
    placeGear();
  }
  document.addEventListener('scroll', function (e) {
    var t = e.target === document ? (document.scrollingElement || document.documentElement) : e.target;
    if (!t || (t.closest && t.closest('.lnr-ui'))) return;
    var y = t.scrollTop, old = lastY.get(t);
    lastY.set(t, y);
    if (old === undefined || Math.abs(y - old) < 4) return;
    barVisible(y < old);
  }, true);
  window.addEventListener('click', function (e) {
    var t = e.target && e.target.nodeType === 3 ? e.target.parentNode : e.target;
    if (!prefs.gbar || !t || !t.closest || !t.closest('#reader-footer-wrapper')) return;
    e.preventDefault(); e.stopPropagation();
    toggleSheet();
  }, true);
  setTimeout(function () { barVisible(false); }, 0);

  /* saved words are no longer shown; kept only so "Copy all settings as code" does not lose them */
  var gearDot = null;

  /* ---- saved-code status: is everything I changed already inside the code at the top of the file? ---- */
  function codeDirty() { try { return canon([exportPrefs(), exportUser()]) !== canon([EMB.p, EMB.u]); } catch (e) { return false; } }
  function codeDirtyUpdate() { try { if (gearDot) gearDot.style.display = codeDirty() ? 'block' : 'none'; } catch (e) {} }
  function exportTs() {
    var ts = Math.max(LTS || 0, PRESET_TS || 0);
    if (!ts) { ts = Date.now(); LTS = ts; try { localStorage.setItem(TSKEY, String(ts)); } catch (e) {} }
    return ts;
  }
  function buildCode() {
    var ts = exportTs(), p = exportPrefs(), u = exportUser();
    p._ts = ts; u._ts = ts;
    return ('var PRESET = ' + JSON.stringify(p) + ';\nvar USER_PRESET = ' + JSON.stringify(u) + ';').replace(/<\//g, '<\\/');
  }
  function copyCode(done) {
    var code = buildCode();
    copyText(code, function (ok) {
      banner(ok ? 'Copied — paste it over the 2 lines at the top of the code (PRESET / USER_PRESET)' : 'Could not copy automatically — use the box', ok ? '#067' : '#c60');
      if (done) done(ok, code);
    });
  }
  function closeSheet(skipCopy) {
    try {
      if (sheet) sheet.style.display = 'none';
      placeGear();
      if (!skipCopy && prefs.autoCopy && codeDirty()) copyCode();
    } catch (e) {}
  }

  /* ================= v18 additions: translation bar, word info, dictionaries, category lock ================= */
  var X = window.__LNR_X || { types: {}, fixed: {}, slang: {}, realms: [] };
  var LVMAP = null, LVNUM = { A1: 1, A2: 2, B1: 3, B2: 4, C1: 5, C2: 6 };
  var LVCOL = { A1: '#43A047', A2: '#7CB342', B1: '#FBC02D', B2: '#FB8C00', C1: '#E53935', C2: '#8E24AA' };
  function lvLoad() {
    if (LVMAP) return LVMAP;
    if (!(window.__LNR_LV || {}).raw) return {};   // still unpacking: try again at the next lookup
    LVMAP = Object.create(null);
    try { ((window.__LNR_LV || {}).raw || '').split(';').forEach(function (sec) { var i = sec.indexOf(':'); if (i < 0) return; var L = sec.slice(0, i); sec.slice(i + 1).split(',').forEach(function (w) { if (w) LVMAP[w] = L; }); }); } catch (e) {}
    return LVMAP;
  }
  function lvOne(w) {
    var m = lvLoad(); if (m[w]) return m[w];
    var sfx = [['ies', 'y'], ['ied', 'y'], ['ing', ''], ['ing', 'e'], ['ed', ''], ['ed', 'e'], ['es', ''], ['s', ''], ['ly', ''], ['ier', 'y'], ['er', ''], ['er', 'e'], ['est', ''], ['est', 'e']];
    for (var i = 0; i < sfx.length; i++) {
      var s = sfx[i][0];
      if (w.length > s.length + 2 && w.slice(-s.length) === s) {
        var c = w.slice(0, -s.length) + sfx[i][1];
        if (m[c]) return m[c];
        if (/(.)\1$/.test(w.slice(0, -s.length)) && m[c.slice(0, -1)]) return m[c.slice(0, -1)];
      }
    }
    return '';
  }
  function lvOf(w) {
    w = (w || '').toLowerCase().replace(/’/g, "'").replace(/[\u2010\u2011\u2013]/g, '-').replace(/^[^a-z]+|[^a-z]+$/g, '');
    if (!w) return '';
    var d = lvOne(w); if (d) return d;
    if (w.indexOf('-') > 0) {   // well-known: whole word first, else the hardest part
      var best = '', ok = true;
      w.split('-').forEach(function (p) { var l = lvOne(p); if (!l) ok = false; else if (!best || LVNUM[l] > LVNUM[best]) best = l; });
      return ok ? best : '';
    }
    return '';
  }
  /* ---- fixed terms / slang / types ---- */
  var fxCache = null;
  function fxAll() {
    if (fxCache) return fxCache;
    var m = Object.create(null), k;
    for (k in (user.fx || {})) if (user.fx[k]) m[k.toLowerCase()] = [k, user.fx[k]];
    fxCache = { map: m, list: Object.keys(m).sort(function (a, b) { return b.length - a.length; }) };
    return fxCache;
  }
  function applyTerms(t) {
    var f = fxAll();
    f.list.forEach(function (k) {
      var e = f.map[k];
      t = t.replace(new RegExp('(?<![A-Za-z])' + esc(e[0]) + '(?![A-Za-z])', 'gi'), function () { return e[1]; });
    });
    return t;
  }
  function fixedOf(t) {
    var e = fxAll().map[(t || '').trim().replace(/['’]s$/, '').toLowerCase()];
    return e ? e[1] : '';
  }
  function catOfText(t) {
    t = (t || '').trim(); var k = t.replace(/['’]s$/, '');
    return own(user.terms, t) || own(user.terms, k) || known[t] || known[k] || known[k.toLowerCase()] || null;
  }
  function catLabel(c) { return c; }
  function realmOf(t) {
    var l = (t || '').trim().toLowerCase(), R = X.realms || [];
    for (var i = 0; i < R.length; i++) { if (R[i].n.toLowerCase() === l || (R[i].ar && R[i].ar === (t || '').trim()) || (R[i].a || []).some(function (a) { return a.toLowerCase() === l; })) return i; }
    return -1;
  }
  /* ---- text direction follows the text itself (right-to-left languages included) ---- */
  function bidiEl(css, text) {
    var d = el('div', css, text);
    d.dir = 'auto'; d.style.textAlign = 'start';
    return d;
  }
  /* ---- info shown ABOVE the translation: type, fixed translation, slang, cultivation stage ---- */
  function infoTop(t) {
    var d = el('div', 'margin-bottom:6px;font-size:.95em;line-height:1.6;'), any = false, cat = catOfText(t), fx = fixedOf(t), ri = realmOf(t);
    if (cat) {
      var c = el('span', 'display:inline-block;border-radius:10px;padding:1px 10px;margin-left:6px;font-weight:bold;color:#000;background:' + colorOf(cat) + ';', catLabel(cat));
      d.appendChild(c); any = true;
    }
    if (fx) { d.appendChild(bidiEl('margin-top:3px;', 'Fixed translation: ' + fx)); any = true; }
    if (ri >= 0) {
      var R = X.realms, w = el('div', 'margin-top:4px;');
      w.appendChild(el('div', 'opacity:.85;', 'Cultivation stage ' + (ri + 1) + ' of ' + R.length));
      var row2 = el('div', 'direction:ltr;text-align:left;margin-top:3px;');
      R.forEach(function (x, i) {
        var on = i === ri;
        row2.appendChild(el('span', 'display:inline-block;margin:2px;padding:2px 8px;border-radius:10px;font-size:.85em;background:' + (on ? '#3DDC84' : 'rgba(127,127,127,.3)') + ';color:' + (on ? '#000' : 'inherit') + ';', (i + 1) + '. ' + x.n));
      });
      w.appendChild(row2); d.appendChild(w); any = true;
    }
    return any ? d : null;
  }
  /* ---- word extras: level badge, simple English definition (C1/C2), origin ---- */
  var xcache = {};
  /* v19: definitions are remembered on the phone, so a word looked up (or preloaded) once opens instantly in every later chapter */
  var DEFKEY = 'lnr_def_v1', defStore = {}, defSaveT = 0, defErr = 0;
  try { defStore = JSON.parse(localStorage.getItem(DEFKEY) || '{}') || {}; } catch (e) { defStore = {}; }
  Object.keys(defStore).forEach(function (w) { xcache['d:' + w] = defStore[w]; });
  function defSaveSoon() {
    clearTimeout(defSaveT);
    defSaveT = setTimeout(function () {
      var ks = Object.keys(defStore);
      if (ks.length > 2500) ks.slice(0, ks.length - 2500).forEach(function (k) { delete defStore[k]; });
      try { localStorage.setItem(DEFKEY, JSON.stringify(defStore)); }
      catch (e) { Object.keys(defStore).slice(0, Math.floor(ks.length / 2)).forEach(function (k) { delete defStore[k]; }); try { localStorage.setItem(DEFKEY, JSON.stringify(defStore)); } catch (e2) {} }
    }, 3000);
  }
  function xjson(u) { return withTimeout(fetch(u).then(function (r) { if (!r.ok) throw new Error('x'); return r.json(); }), 6500); }
  function fetchDef(w) {
    w = w.toLowerCase().replace(/[^a-z\-]/g, '');
    var k = 'd:' + w; if (xcache[k] !== undefined) return Promise.resolve(xcache[k]);
    return withTimeout(fetch('https://api.dictionaryapi.dev/api/v2/entries/en/' + encodeURIComponent(w)).then(function (r) {
      if (r.status === 404) return null;                   // the word is simply not in that dictionary: remember it
      if (!r.ok) throw new Error('x');
      return r.json();
    }), 6500).then(function (j) {
      var best = '';
      try { j[0].meanings.slice(0, 2).forEach(function (m) { m.definitions.slice(0, 3).forEach(function (d) { var s = d.definition; if (s && (!best || s.length < best.length)) best = s; }); }); } catch (e) {}
      if (best.length > 170) best = best.slice(0, 167).replace(/\s+\S*$/, '') + '\u2026';
      defErr = 0;
      xcache[k] = best; defStore[w] = best; defSaveSoon();
      return best;
    }, function () { defErr++; return ''; });
  }
  function fetchEtym(w) {
    w = w.toLowerCase().replace(/[^a-z\-]/g, '');
    var k = 'e:' + w; if (xcache[k] !== undefined) return Promise.resolve(xcache[k]);
    return xjson('https://en.wiktionary.org/w/api.php?action=query&prop=extracts&explaintext=1&exsectionformat=wiki&redirects=1&format=json&origin=*&titles=' + encodeURIComponent(w)).then(function (j) {
      var out = '';
      try {
        var pg = j.query.pages, id = Object.keys(pg)[0], tx = pg[id].extract || '', i = tx.indexOf('== English ==');
        if (i >= 0) tx = tx.slice(i);
        var m = tx.match(/={2,}\s*Etymology(?: \d+)?\s*={2,}\s*([\s\S]*?)(?:\n\s*={2,}|$)/);
        if (m) out = m[1].replace(/\s+/g, ' ').trim();
      } catch (e) {}
      if (out.length > 260) out = out.slice(0, 257).replace(/\s+\S*$/, '') + '…';
      return (xcache[k] = out);
    }, function () { return ''; });
  }
  function wordExtras(w, my) {
    w = (w || '').trim();
    if (!w || !englishNovel() || /\s/.test(w) || !/^[A-Za-z][A-Za-z'’\-]*$/.test(w)) return;
    var lv = prefs.lvl ? lvOf(w) : '', box = el('div', 'margin-top:8px;padding-top:6px;border-top:1px solid rgba(127,127,127,.35);direction:ltr;text-align:left;line-height:1.5;font-size:.95em;'), n = 0;
    if (lv) { box.appendChild(el('span', 'display:inline-block;border-radius:10px;padding:1px 10px;font-weight:bold;color:#000;background:' + LVCOL[lv] + ';', 'Level ' + lv)); n++; }
    function add(icon, txt) { if (my !== trToken || !txt) return; if (!box.parentNode) panelT.appendChild(box); box.appendChild(el('div', 'margin-top:4px;', icon + ' ' + txt)); }
    if (lv) panelT.appendChild(box);
    if (navigator.onLine === false) return;
    if ((lv === 'C1' || lv === 'C2') && prefs.cdef) fetchDef(w).then(function (d) { add('📘', d); });
    if (prefs.etym) fetchEtym(w).then(function (e) { add('🌱', e); });
  }

  /* ================= v19: level underline, C1/C2 preload, unit conversion strip ================= */



  function selOffset(rg) {
    var n = rg.commonAncestorContainer;
    if (n.nodeType === 3) n = n.parentNode;
    while (n && n !== document.body && !/^(P|DIV|LI|H[1-6]|BLOCKQUOTE)$/.test(n.nodeName)) n = n.parentNode;
    if (!n || n === document.body) return -1;
    var pre = document.createRange();
    pre.selectNodeContents(n); pre.setEnd(rg.startContainer, rg.startOffset);
    return pre.toString().replace(/[\s\u00A0]+/g, ' ').replace(/^ /, '').length;
  }
  var curOff = -1;

  /* ---- translation bar: auto-hide, theme, size/font/opacity, online dot ---- */
  var hideT = 0, hideAt = 0, bStop = false, netDotEl = null, touchHeld = false;
  function pauseHide() { clearTimeout(hideT); hideAt = 0; }
  function autoHide() {
    pauseHide();
    if (bStop || touchHeld || !prefs.bAuto || !barOpen()) return;
    clearSel(); curText = ''; hideBar();
  }
  /* v19: the bar closes `bSec` seconds after it is armed. A deadline + a 0.5 s ticker back up the timeout, so a timer that was
     throttled / cleared by another handler can no longer leave the bar open. */
  function armHide(extra) {
    pauseHide();
    if (!prefs.bAuto || bStop || !barOpen()) return;
    var ms = ((+prefs.bSec || 2) + (extra || 0)) * 1000;
    hideAt = Date.now() + ms;
    hideT = setTimeout(autoHide, ms);
  }
  setInterval(function () {
    try {
      if (!barOpen()) { hideAt = 0; touchHeld = false; return; }
      if (hideAt && Date.now() >= hideAt) autoHide();
      if (touchHeld && Date.now() - barTouched > 10000) { touchHeld = false; armHide(6); }
    } catch (e) {}
  }, 500);
  function netDot() {
    if (!netDotEl) return;
    var on = navigator.onLine !== false;
    netDotEl.style.display = prefs.bDot ? 'inline-block' : 'none';
    netDotEl.style.background = on ? '#3DDC84' : '#FF5252';
    netDotEl.title = on ? 'online' : 'offline';
  }
  window.addEventListener('online', netDot); window.addEventListener('offline', netDot);
  function rgbOf(s) { var m = (s || '').match(/[\d.]+/g) || []; return [+m[0] || 0, +m[1] || 0, +m[2] || 0]; }
  function styleBar() {
    if (!bar) return;
    var n = document.getElementById('LNReader-chapter') || document.body, bg = null;
    try { while (n && n.nodeType === 1) { var c = getComputedStyle(n).backgroundColor; if (c && !/rgba\(\s*0,\s*0,\s*0,\s*0\)|transparent/.test(c)) { bg = c; break; } n = n.parentNode; } } catch (e) {}
    var b = rgbOf(bg || 'rgb(28,28,32)'), lum = 0.299 * b[0] + 0.587 * b[1] + 0.114 * b[2], dark = lum < 140, th = prefs.bTheme;
    var base = th ? b.map(function (v) { return Math.max(0, Math.min(255, v + (dark ? 20 : -16))); }) : [28, 28, 32];
    bar.style.background = 'rgba(' + base.join(',') + ',' + ((+prefs.bOp || 97) / 100) + ')';
    bar.style.color = th ? (dark ? '#f2f2f2' : '#1a1a1a') : '#fff';
    bar.style.fontSize = (prefs.bsz || 13) + 'px';
    var ff = prefs.bfont === 'serif' ? 'Georgia,serif' : prefs.bfont === 'reader' ? ((window.__lnrFB && window.__lnrFB.stack) || 'inherit') : 'sans-serif';
    bar.style.fontFamily = ff;
    if (panelT) panelT.style.background = (th && !dark) ? 'rgba(0,0,0,.07)' : 'rgba(255,255,255,.09)';
    netDot();
  }
  /* ---- tap on a colored name: category, fixed translation, change / remove ---- */
  var nmPop = null, nmT = 0;
  function closeNm() { if (nmPop) { try { nmPop.remove(); } catch (e) {} nmPop = null; } }
  function dropCached(term) {
    var l = (term || '').toLowerCase(); if (!l) return;
    Object.keys(trCache).forEach(function (k) { if (k.toLowerCase().indexOf(l) >= 0) delete trCache[k]; });
  }
  function nmDone() { saveAll(); fxCache = null; buildRe(); closeNm(); resetColors(); run(true); }
  function showNm(b) {
    closeNm();
    var term = b.getAttribute('data-t') || b.textContent, cat = b.getAttribute('data-c'), r = b.getBoundingClientRect();
    var p = ui(el('div', 'position:fixed;left:8px;right:8px;z-index:99999;background:rgba(28,28,32,.98);color:#fff;border-radius:12px;padding:10px;font:14px sans-serif;box-shadow:0 2px 14px rgba(0,0,0,.7);max-height:50vh;overflow:auto;'));
    if (r.top > window.innerHeight / 2) p.style.bottom = (window.innerHeight - r.top + 8) + 'px'; else p.style.top = (r.bottom + 8) + 'px';
    var h = el('div', 'display:flex;align-items:center;gap:8px;margin-bottom:6px;');
    h.appendChild(el('span', 'width:12px;height:12px;border-radius:50%;background:' + colorOf(cat) + ';'));
    h.appendChild(el('b', 'flex:1;direction:ltr;text-align:left;', term));
    var x = el('button', 'border:0;border-radius:8px;padding:4px 10px;background:#444;color:#fff;', '✕'); x.addEventListener('click', closeNm); h.appendChild(x);
    p.appendChild(h);
    p.appendChild(el('div', 'margin-bottom:6px;', 'Category: ' + catLabel(cat)));
    var inp = document.createElement('input'); inp.type = 'text'; inp.value = fixedOf(term); inp.placeholder = 'Fixed translation (empty = none)';
    inp.style.cssText = 'width:62%;padding:7px;border-radius:8px;border:0;background:#333;color:#fff;font:14px sans-serif;';
    inp.dir = 'auto';
    var wr = el('div', 'margin-bottom:8px;'); wr.appendChild(inp);
    wr.appendChild(mkBtn('Save', '#3DDC84', '#000', function () { user.fx = user.fx || {}; user.fx[term] = inp.value.trim(); dropCached(term); nmDone(); banner('Saved: ' + term, '#067'); }));
    p.appendChild(wr);
    p.appendChild(mkBtn('🗑 Remove color', '#FF5252', '#fff', function () { user.block[term.toLowerCase()] = 1; delete user.terms[term]; delete learned[term]; nmDone(); }));
    document.body.appendChild(p); nmPop = p;
  }
  document.addEventListener('click', function (e) {
    if (!prefs.tapName) return;
    var t = e.target; if (!t || !t.closest || t.closest('.lnr-ui')) return;
    var b = t.closest('b.nh');
    if (!b) { closeNm(); return; }
    if (selActive() || barOpen()) return;
    e.stopPropagation(); e.preventDefault();
    clearTimeout(nmT);
    if (isDbl()) nmT = setTimeout(function () { if (b.isConnected && !selActive() && !barOpen()) showNm(b); }, 370);
    else showNm(b);
  }, true);
  /* ---- double tap instead of long press ---- */
  var lastTap = { t: 0, x: 0, y: 0 };
  document.addEventListener('touchend', function (e) {
    if (!isDbl() || !e.changedTouches || !e.changedTouches.length || !inContent(e.target)) return;
    var t = e.changedTouches[0], now = Date.now();
    if (moved || swiped || fling || barHeld || now - tStart.t > 350) { lastTap.t = 0; return; }   // scroll / long press are not taps
    if (now - lastTap.t < 350 && Math.abs(t.clientX - lastTap.x) < 30 && Math.abs(t.clientY - lastTap.y) < 30) {
      lastTap.t = 0; clearTimeout(nmT); dropHeldHide(); lockNow(1500); selectWordAt(t.clientX, t.clientY);
    } else lastTap = { t: now, x: t.clientX, y: t.clientY };
  }, { passive: true, capture: true });
  /* ---- settings tab ---- */
  function renderXbar(b) {
    function h(s) { b.appendChild(el('div', 'margin-top:10px;font-weight:bold;', s)); }
    h('Translation bar');
    b.appendChild(toggleRow('Auto-hide the bar', 'bAuto'));
    b.appendChild(sliderRow('Hide after the translation appears', 'bSec', 1, 30, 1, ' s', 2));
    b.appendChild(sliderRow('Extra time when Listen is pressed', 'bExtra', 0, 10, 1, ' s', 1));
    b.appendChild(toggleRow('Touching the bar pauses auto-hide (restarts +6 s after you let go)', 'bTouch'));
    b.appendChild(toggleRow('Bar color follows the reading theme', 'bTheme', styleBar));
    b.appendChild(sliderRow('Text size', 'bsz', 11, 20, 1, ' px', 13));
    b.appendChild(segRow('Font', 'bfont', [['sans', 'Normal'], ['serif', 'Serif'], ['reader', 'Reader font']], styleBar));
    b.appendChild(sliderRow('Opacity', 'bOp', 40, 100, 5, '%', 97));
    b.appendChild(toggleRow('Online / offline dot', 'bDot', netDot));
    b.appendChild(toggleRow('App bars open by long press only (double tap = translate)', 'barsHold', renderTab));
    b.appendChild(segRow('Word bubble position', 'bubPos', [['auto', 'Auto'], ['top', 'Above'], ['bottom', 'Below']]));
    if (!prefs.barsHold) b.appendChild(segRow('Open translation with', 'gest', [['hold', 'Long press'], ['dbl', 'Double tap']]));
    h('Word meaning');
    b.appendChild(toggleRow('Level A1–C2 badge', 'lvl'));
    b.appendChild(toggleRow('Simple English definition (C1 / C2 only)', 'cdef'));
    b.appendChild(toggleRow('Word origin (online)', 'etym'));
    b.appendChild(toggleRow('Slang / +18 dictionary', 'slang'));
    b.appendChild(toggleRow('Tap a colored name to see its category', 'tapName'));
  }

  /* ================= Run ================= */
  styleEl = document.createElement('style');
  document.head.appendChild(styleEl);
  ensureFont();
  applyAll();
  buildGear();
  run(false);
  try { snapAdd('auto'); } catch (e) {}
  updateFooter();
  setInterval(updateFooter, 1500);

  function isOurs(n) {
    if (n.nodeType === 3) { return seen.has(n) || !n.parentNode || !!(n.parentNode.closest && n.parentNode.closest('.lnr-ui,#reader-footer-wrapper,#reader-ui')); }
    if (n.nodeType !== 1) return true;
    return !!(n.closest && n.closest('.lnr-ui,.nh,.lnr-meta,#reader-footer-wrapper,#reader-ui'));
  }
  var obsT = null, rescanT = null;
  new MutationObserver(function (muts) {
    var rel = false;
    for (var i = 0; i < muts.length && !rel; i++) {
      var add = muts[i].addedNodes;
      for (var j = 0; j < add.length; j++) { if (!isOurs(add[j])) { rel = true; break; } }
    }
    if (rel) { clearTimeout(obsT); obsT = setTimeout(function () { run(false); }, 350); }
  }).observe(document.documentElement, { childList: true, subtree: true });
  function rescan() { clearTimeout(rescanT); rescanT = setTimeout(function () { try { ensureFont(); run(false); updateFooter(); } catch (e) {} }, 150); }
  window[APP_KEY].onExec = function (ctx) { try { rescan(); setTimeout(rescan, 800); } catch (e) {} };
  window[APP_KEY].rescan = rescan;

  /* ---- Watchdog: if the app re-renders the page, put our style / ⚙ / bars back and rescan ---- */
  var wdChap = document.getElementById('LNReader-chapter');
  setInterval(function () {
    try {
      var fixed = false;
      if (styleEl && !styleEl.isConnected) { document.head.appendChild(styleEl); fixed = true; }
      [gear, sheet, bar, warmEl, dimEl].forEach(function (x) { if (x && !x.isConnected && document.body) { document.body.appendChild(x); fixed = true; } });
      if (fixed) { applyAll(); }
      var ch = document.getElementById('LNReader-chapter');
      if (ch !== wdChap) { wdChap = ch; if (ch) run(true); }
      ensureFont();
    } catch (e) {}
  }, 1500);
  ['pageshow', 'visibilitychange', 'load'].forEach(function (ev) { window.addEventListener(ev, function () { try { rescan(); } catch (e) {} }); });

  } catch (e) { banner('JS ERROR: ' + e.message, '#c00'); }
  /* Built-in font: Patrick Hand, unmodified. Copyright (c) 2012 Patrick Wagesreiter (mail@patrickwagesreiter.at)
     Licensed under the SIL Open Font License 1.1 (https://openfontlicense.org). Kept at the end so the code above stays readable. */
  function builtInFont() { return window.__LNR_FONT || ''; }   // the font is in lnreader-1-levels.js
})();
