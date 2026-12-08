// ---------------------------------------------------------------------
// لعبة «حروف وألوف»: لوحة خلايا سداسية بـ 28 حرفًا، ومجموعات تتناوب تلقائيًا (الافتراضي 4)
//   الاختيار والإجابة من حساب الإدارة وحده، والمتدرب يرى ما يحدث لحظيًا دون أي تحكم.
//   الحالة تُحفظ في posts/<التمرين>/admin/state فتصل إلى أجهزة المتدربين مباشرة.
//   البنك: حقل letters في التمرين (ملف JSON في src/content): { pts, pen, hardPts, hardPen, secs, easySecs, hardSecs, letters: [ { l, kind, day, q, opts, why, lvl } ] }
//   الخيار الأول في opts هو الصحيح، ويُخلط ترتيب العرض بترتيب ثابت لكل حرف.
// ---------------------------------------------------------------------
const LT_COLORS = ['#C2410C','#2563B8','#0E7C70','#6D3FC4','#8A6200','#C2305A'];
const LT_MIN = 2, LT_MAX = 6, LT_DEFAULT = 4, LT_AUTO_MS = 3000;
const ltTimers = {};

function ltCfg(id) { const e = Content.ex(id); return (e && e.letters) || { letters: [] }; }
function ltQ(cfg, l) { return (cfg.letters || []).find(x => x.l === l); }
function ltSecs(cfg, q) { return q.lvl === 'hard' ? (cfg.hardSecs || 30) : q.kind === 'موقف' ? (cfg.secs || 20) : (cfg.easySecs || 15); }
function ltOrder(q) { // ترتيب ثابت للخيارات: فهرس الأصل
  let seed = 11; for (const ch of q.l + q.q) seed = (seed * 31 + ch.charCodeAt(0)) % 1000003;
  const idx = q.opts.map((_, i) => i);
  for (let i = idx.length - 1; i > 0; i--) { seed = (seed * 9301 + 49297) % 233280; const j = Math.floor(seed / 233280 * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; }
  return idx;
}
function ltDef(n) { n = n || LT_DEFAULT; return { n, cells: {}, sc: Array(n).fill(0), turn: 0, open: null, t0: 0, res: null }; }
function ltNorm(s) { // يضمن اتساق الحالة القادمة من القاعدة
  const d = ltDef(s && s.n >= LT_MIN && s.n <= LT_MAX ? s.n : LT_DEFAULT); const o = Object.assign(d, s || {});
  o.n = d.n; o.sc = Array.from({ length: o.n }, (_, i) => +(o.sc || [])[i] || 0); o.cells = o.cells || {}; o.turn = (+o.turn || 0) % o.n; return o;
}
function ltDone(s, cfg) { return (cfg.letters || []).length > 0 && (cfg.letters || []).every(q => s.cells[q.l]); }

const LettersSim = {
  kind: 'game',
  def() { return ltDef(); },
  form() { return ''; }, live() { return ''; },
  metric(s) { return Math.max.apply(null, s.sc || [0]); },
  summary(s) { return (s.sc || []).map((v, i) => 'م' + (i + 1) + ': ' + v).join(' · ') + ' · ' + Object.keys(s.cells || {}).length + ' من 28 حرفًا'; },
  fmt(v) { return v + ' نقطة'; },
  remote(id) { const p = (Store.posts[id] || {})[ADMIN_ID]; return p && p.state ? p.state : null; },
  state(id) {
    if (Admin.ok()) { UIState.lt = UIState.lt || {}; if (!UIState.lt[id]) UIState.lt[id] = ltNorm(JSON.parse(JSON.stringify(LettersSim.remote(id) || {}))); return UIState.lt[id]; }
    return ltNorm(LettersSim.remote(id));
  },
  // ---- العرض ----
  stage(id) { return '<div class="lt-stage" id="ltStage" data-ex="' + h(id) + '">' + LettersSim.inner(id) + '</div>'; },
  inner(id) {
    const s = LettersSim.state(id); const cfg = ltCfg(id); const adm = Admin.ok(); const turn = s.turn;
    const ctl = '<div class="lt-ctl"><span class="lt-turn">🎯 الدور الآن: <b style="color:' + LT_COLORS[turn] + '">مجموعة ' + (turn + 1) + '</b></span>' +
      (adm ? '<span class="lt-n">👥 عدد المجموعات: <button type="button" data-lt="n-" ' + (s.n <= LT_MIN ? 'disabled' : '') + '>−</button><b class="num">' + s.n + '</b><button type="button" data-lt="n+" ' + (s.n >= LT_MAX ? 'disabled' : '') + '>+</button></span>' : '') +
      '<button type="button" class="lt-b" data-lt="board">🏆 لوحة النقاط</button><button type="button" class="lt-b" data-lt="fs"><span class="lt-fs-on">⛶ ملء الشاشة</span><span class="lt-fs-off">✕ خروج من ملء الشاشة</span></button>' +
      (adm ? '<button type="button" class="lt-b" data-lt="reset">🔄 إعادة ضبط اللعبة</button>' : '') + '</div>';
    const scores = '<div class="lt-scores">' + s.sc.map((v, i) => '<div class="lt-sc ' + (i === turn ? 'on' : '') + '" style="--c:' + LT_COLORS[i] + '"><span>مجموعة ' + (i + 1) + '</span><b class="num">' + v + '</b></div>').join('') + '</div>';
    const L = cfg.letters || [];
    const hex = '<div class="lt-hex">' + L.map((q, k) => {
      const c = Math.floor(k / 4), r = k % 4; const cell = s.cells[q.l];
      const st = ' style="' + (typeof cell === 'number' ? '--c:' + LT_COLORS[cell % LT_COLORS.length] + ';' : '') + '--x:' + c + ';--y:' + r + ';--o:' + (c % 2) + '"';
      const cls = 'lt-h' + (typeof cell === 'number' ? ' won' : cell === 'x' ? ' miss' : '') + (s.open === q.l ? ' cur' : '');
      const dis = (!adm || cell != null || s.open || s.res) ? 'disabled' : '';
      return '<button type="button" class="' + cls + '"' + st + ' data-lt="open" data-v="' + h(q.l) + '" ' + dis + '><b>' + h(q.l) + '</b></button>';
    }).join('') + LettersSim.overlay(s, cfg, adm) + '</div>';
    return ctl + '<div class="lt-main">' + scores + '<div class="lt-hexwrap">' + hex + '</div></div>';
  },
  overlay(s, cfg, adm) {
    if (ltDone(s, cfg)) {
      const mx = Math.max.apply(null, s.sc); const w = s.sc.map((v, i) => v === mx ? i + 1 : 0).filter(Boolean);
      return '<div class="lt-ov"><div class="lt-pn win"><div class="lt-big">🏆</div><b>' + (w.length > 1 ? 'تعادل بين المجموعات ' + w.join(' و') : 'الفائزة: مجموعة ' + w[0]) + '</b></div></div>';
    }
    const col = LT_COLORS[s.turn];
    if (s.res) {
      const q = ltQ(cfg, s.res.l);
      return '<div class="lt-ov"><div class="lt-pn ' + (s.res.ok ? 'ok' : 'no') + '"><div class="lt-chip" style="background:' + LT_COLORS[s.res.g] + '">مجموعة ' + (s.res.g + 1) + '</div><b class="lt-rs">' + (s.res.ok ? '✅ إجابة صحيحة' : (s.res.timeout ? '⏱ انتهى العدّاد' : '❌ إجابة خاطئة')) + ' (' + (s.res.pts > 0 ? '+' : '') + s.res.pts + ')</b><span class="lt-ans">الجواب: ' + h(q ? q.opts[0] : '') + '</span><span class="muted">' + h(q ? q.why : '') + '</span></div></div>';
    }
    if (s.open) {
      const q = ltQ(cfg, s.open); if (!q) return '';
      const secs = ltSecs(cfg, q);
      return '<div class="lt-ov"><div class="lt-pn q" style="--c:' + col + '"><div class="lt-qhead"><span class="lt-chip" style="background:' + col + '">مجموعة ' + (s.turn + 1) + '</span><span class="lt-chip alt">' + h(q.kind) + '</span><span class="lt-chip alt">' + h(q.day) + '</span></div><div class="lt-clock"><svg viewBox="0 0 100 100" class="lt-ring" data-lt-timer data-secs="' + secs + '"><circle cx="50" cy="50" r="44" class="lt-rb"/><circle cx="50" cy="50" r="44" class="lt-rf" data-lt-bar pathLength="100" stroke-dasharray="100" stroke-dashoffset="0"/><text x="50" y="50" text-anchor="middle" dominant-baseline="central" class="lt-rt"><tspan class="num">' + secs + '</tspan></text></svg>' + (s.t0 ? '' : (adm ? '<button type="button" class="lt-go" data-lt="start">ابدأ الوقت</button>' : '<span class="muted">بانتظار بدء الوقت</span>')) + '</div>' +
        '<div class="lt-q"><span class="lt-l" style="background:' + col + '">' + h(q.l) + '</span>' + h(q.q) + '</div><div class="lt-opts">' + ltOrder(q).map((oi, k) => '<button type="button" class="lt-o" data-lt="pick" data-v="' + oi + '" ' + (adm ? '' : 'disabled') + '><span>' + 'أبتث'.charAt(k) + '</span>' + h(q.opts[oi]) + '</button>').join('') + '</div></div></div>';
    }
    return '';
  },
  draw(id) { const el = document.getElementById('ltStage'); if (!el) return; el.innerHTML = LettersSim.inner(id); LettersSim.tick(id); },
  // ---- العدّاد ----
  tick(id) {
    clearInterval(ltTimers.t);
    const s = LettersSim.state(id); if (!s.open || s.res) return; const cfg = ltCfg(id); const q = ltQ(cfg, s.open); if (!q) return; const secs = ltSecs(cfg, q);
    ltTimers.t = setInterval(() => {
      const el = document.querySelector('[data-lt-timer]'); if (!el) { clearInterval(ltTimers.t); return; }
      const cur = LettersSim.state(id); if (!cur.open) { clearInterval(ltTimers.t); return; }
      const left = cur.t0 ? Math.max(0, secs - (DB.now() - +cur.t0) / 1000) : secs;
      el.querySelector('tspan').textContent = Math.ceil(left); const bar = document.querySelector('[data-lt-bar]'); if (bar) bar.setAttribute('stroke-dashoffset', String(100 - left / secs * 100)); el.classList.toggle('low', !!cur.t0 && left <= 5);
      if (cur.t0 && left <= 0 && Admin.ok()) { clearInterval(ltTimers.t); LettersSim.resolve(id, -1); }
    }, 250);
  },
  // ---- مزامنة المتدرب مع حالة الإدارة ----
  sync() {
    if (Router.cur.view !== 'ex' || Admin.ok()) return; const e = Content.ex(Router.cur.id); if (!e || e.sim !== 'letters') return;
    const sig = JSON.stringify(LettersSim.remote(e.id) || {}); if (sig === LettersSim._sig) return; LettersSim._sig = sig; LettersSim.draw(e.id);
  },
  after() { const e = Content.ex(Router.cur.id); if (e && e.sim === 'letters') { LettersSim._sig = JSON.stringify(LettersSim.remote(e.id) || {}); LettersSim.tick(e.id); } },
  async push(id) {
    const s = LettersSim.state(id); if (!Admin.ok()) return;
    try { await DB.update('posts/' + id + '/' + ADMIN_ID, { state: JSON.parse(JSON.stringify(s)), metric: LettersSim.metric(s), summary: LettersSim.summary(s), name: ADMIN_NAME, role: '', ts: DB.now(), uid: ADMIN_ID }); } catch (er) { /* الكتابة الحية اختيارية */ }
  },
  // ---- أفعال الإدارة ----
  open(id, l) {
    const s = LettersSim.state(id); const q = ltQ(ltCfg(id), l); if (!Admin.ok() || !q || s.cells[l] || s.open || s.res) return;
    s.open = l; s.t0 = 0; LettersSim.draw(id); LettersSim.push(id);
  },
  start(id) { const s = LettersSim.state(id); if (!Admin.ok() || !s.open || s.res || s.t0) return; s.t0 = DB.now(); LettersSim.draw(id); LettersSim.push(id); },
  resolve(id, oi) {
    const s = LettersSim.state(id); const cfg = ltCfg(id); const q = ltQ(cfg, s.open); if (!Admin.ok() || !q) return;
    clearInterval(ltTimers.t);
    const ok = oi === 0; const hard = q.lvl === 'hard'; const g = s.turn;
    const pts = ok ? (hard ? cfg.hardPts || 20 : cfg.pts || 10) : -(hard ? cfg.hardPen || 10 : cfg.pen || 5);
    s.sc[g] += pts; s.cells[q.l] = ok ? g : 'x'; s.res = { l: q.l, ok, pts, g, timeout: oi === -1 }; s.open = null;
    LettersSim.draw(id); LettersSim.push(id);
    clearTimeout(ltTimers.n); ltTimers.n = setTimeout(() => LettersSim.next(id), LT_AUTO_MS);
  },
  next(id) { const s = LettersSim.state(id); if (!Admin.ok() || !s.res) return; s.res = null; s.turn = (s.turn + 1) % s.n; LettersSim.draw(id); LettersSim.push(id); },
  setN(id, d) {
    const s = LettersSim.state(id); if (!Admin.ok()) return; const n = Math.max(LT_MIN, Math.min(LT_MAX, s.n + d)); if (n === s.n) return;
    s.n = n; s.sc = Array.from({ length: n }, (_, i) => +s.sc[i] || 0); s.turn = s.turn % n; LettersSim.draw(id); LettersSim.push(id);
  },
  async reset(id) {
    if (!Admin.ok() || !(await UI.confirm('إعادة ضبط اللعبة من البداية؟ ستُصفَّر النقاط وتُفتح كل الحروف.', { ok: 'إعادة الضبط' }))) return;
    clearInterval(ltTimers.t); clearTimeout(ltTimers.n); const n = LettersSim.state(id).n; UIState.lt[id] = ltDef(n); LettersSim.draw(id); LettersSim.push(id);
  },
  board(id) {
    const s = LettersSim.state(id); const order = s.sc.map((v, i) => ({ v, i })).sort((a, b) => b.v - a.v);
    UI.modal('<h3>🏆 لوحة النقاط</h3><div class="lt-lb">' + order.map((x, k) => '<div class="lt-lbr" style="--c:' + LT_COLORS[x.i] + '"><span class="num">' + (k === 0 ? '🥇' : k === 1 ? '🥈' : k === 2 ? '🥉' : k + 1) + '</span><b>مجموعة ' + (x.i + 1) + '</b><em class="num">' + x.v + '</em></div>').join('') + '</div><div class="actions"><button class="btn btn-primary" data-ok>إغلاق</button></div>').el.querySelector('[data-ok]').onclick = ev => ev.target.closest('.modal-back').remove();
  },
  fs(id) {
    const el = document.getElementById('ltStage'); if (!el) return;
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); else if (el.requestFullscreen) el.requestFullscreen().catch(() => UI.alert('تعذر تفعيل ملء الشاشة.'));
  },
  // الصفحة: العنوان فقط ثم اللعبة، بلا تعليمات
  page(e, a, col) {
    return '<div style="--ac:' + col + ';--acg:' + tint(col, .1) + '">' + Layout.crumbs(a ? '<span class="crumb-tag">' + h(a.title) + '</span>' : '<span class="crumb-tag">أنشطة</span>') +
      '<div class="ex-head"><div class="ico">' + h(e.icon || '🔤') + '</div><div><h1>' + h(e.title) + '</h1></div></div>' +
      (Admin.ok() ? '<div class="live-bar">' + Presence.badge(e.id) + Invite.btn(e.id) + '</div>' : '') +
      '<div id="simZone">' + LettersSim.stage(e.id) + '</div></div>';
  }
};
SIMS.letters = LettersSim;
document.addEventListener('click', ev => {
  const b = ev.target.closest && ev.target.closest('[data-lt]'); if (!b || b.disabled) return;
  const st = document.getElementById('ltStage'); if (!st) return; const id = st.getAttribute('data-ex'); const act = b.getAttribute('data-lt'), v = b.getAttribute('data-v');
  if (act === 'start') LettersSim.start(id); else if (act === 'open') LettersSim.open(id, v); else if (act === 'pick') LettersSim.resolve(id, +v); else if (act === 'n+') LettersSim.setN(id, 1); else if (act === 'n-') LettersSim.setN(id, -1);
  else if (act === 'reset') LettersSim.reset(id); else if (act === 'board') LettersSim.board(id); else if (act === 'fs') LettersSim.fs(id);
});
SIM_PHILOSOPHY.letters = {
  idea: 'المنافسة الخفيفة تثبّت المصطلحات: الجواب الذي تقوله أمام فريقك تتذكره أكثر من جواب تقرؤه.',
  why: 'كل حرف يخفي مصطلحًا أو موقفًا من وحدات المقدمة التمهيدية والمنصة والقناة والتسويق الرقمي، وجوابه يبدأ بحرفه، فيربط الذاكرة بشكل الكلمة ومعناها معًا. العدّاد يضغط على الفريق ليستحضر ما تعلمه، والنقاط الإضافية في الأسئلة الصعبة تكافئ من يخاطر بعد تفكير.',
  trap: 'الاندفاع إلى الحرف الصعب بحثًا عن النقاط الكبيرة دون أن تتذكر الجواب. الخسارة في الصعب ضعف الخسارة في السهل.',
  take: 'ما أخطأتم فيه هو ما يستحق المراجعة: ارجعوا إلى شريحته في الوحدة واقرؤوها مرة أخرى.'
};

// ---- صفحة الأمر الجاهز: يفتحها المتدرب من رمز QR في شريحة المختبر وينسخ الأمر بزر واحد ----
Views.prompt = {
  html() {
    const st = Router.cur; const a = Content.axis(st.axis); const s = a && a.slides.find(x => x.id === st.id); const p = s ? slidePrompt(s) : null;
    if (!p) return Layout.crumbs() + '<div class="empty" style="margin-top:20px">هذا الأمر غير متاح.</div>';
    const shown = h(p.text).replace(/\[([^\]]+)\]/g, '<mark>[$1]</mark>');
    return Layout.crumbs('<span class="crumb-tag">أمر جاهز</span>') + '<div class="card pad" style="margin-top:12px"><h2 style="margin:0 0 6px">' + h(s.title) + '</h2>' + (p.tool ? '<span class="sk-lb-tool notranslate" translate="no">' + h(p.tool) + '</span>' : '') +
      '<div class="sk-lb-pr" data-copy-box style="margin-top:12px"><button type="button" class="sk-lb-copy" data-act="lab-copy">نسخ الأمر</button><pre dir="rtl">' + shown + '</pre><textarea class="sk-lb-raw" hidden>' + h(p.text) + '</textarea></div>' +
      '<p class="muted" style="margin-top:10px">اضغط «نسخ الأمر» ثم الصقه في الأداة، وعدّل ما بين الأقواس بمعلومات مشروعك قبل الإرسال.</p></div>';
  }
};
