// ---------------------------------------------------------------------
// لعبة «حروف وألوف»: لوحة من 28 حرفًا، فريقان يتناوبان، لكل حرف سؤال جوابه يبدأ بحرفه
//   البنك: حقل letters في التمرين (ملف JSON في src/content) بالصيغة: { pts, pen, hardPts, hardPen, giftPts, secs, easySecs, hardSecs, gifts, letters: [ { l, kind, day, q, opts, why, lvl } ] }
//   الخيار الأول في opts هو الصحيح، ويُخلط ترتيب العرض بترتيب ثابت لكل حرف.
//   الحالة (تُحفظ مع النتيجة): cells { الحرف: 'a' | 'b' | 'x' }، sa، sb، turn، open، res
// ---------------------------------------------------------------------
const LT_TEAMS = [{ k: 'a', n: 'الفريق الأحمر' }, { k: 'b', n: 'الفريق الأزرق' }];
const ltTimers = {};

function ltCfg(id) { const e = Content.ex(id); return (e && e.letters) || { letters: [] }; }
function ltQ(cfg, l) { return (cfg.letters || []).find(x => x.l === l); }
function ltSecs(cfg, q) { return q.lvl === 'hard' ? (cfg.hardSecs || 30) : q.kind === 'موقف' ? (cfg.secs || 20) : (cfg.easySecs || 15); }
function ltOrder(q) { // ترتيب ثابت للخيارات: index الأصلي
  let seed = 11; for (const ch of q.l + q.q) seed = (seed * 31 + ch.charCodeAt(0)) % 1000003;
  const idx = q.opts.map((_, i) => i);
  for (let i = idx.length - 1; i > 0; i--) { seed = (seed * 9301 + 49297) % 233280; const j = Math.floor(seed / 233280 * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; }
  return idx;
}
function ltDone(s, cfg) { return (cfg.letters || []).length > 0 && (cfg.letters || []).every(q => s.cells && s.cells[q.l]); }

const LettersSim = {
  kind: 'game',
  def() { return { cells: {}, sa: 0, sb: 0, turn: 0, open: null, t0: 0, res: null }; },
  metric(s) { return Math.max(s.sa || 0, s.sb || 0); },
  summary(s) { const n = Object.keys(s.cells || {}).length; return 'أحمر ' + (s.sa || 0) + ' · أزرق ' + (s.sb || 0) + ' · ' + n + ' من 28 حرفًا'; },
  fmt(v) { return v + ' نقطة'; },
  form(s, id, dis) {
    s._ex = id; const cfg = ltCfg(id); const L = cfg.letters || []; const gifts = cfg.gifts || [];
    const board = '<div class="lt-board" role="grid">' + L.map(q => {
      const c = s.cells[q.l]; const cls = 'lt-c' + (c === 'a' ? ' ta' : c === 'b' ? ' tb' : c === 'x' ? ' miss' : '') + (q.lvl === 'hard' ? ' hard' : '') + (gifts.indexOf(q.l) > -1 ? ' gift' : '') + (s.open === q.l ? ' cur' : '');
      const dd = (c || dis || s.open || s.res) ? 'disabled' : '';
      return '<button type="button" class="' + cls + '" data-lt="open" data-ex="' + h(id) + '" data-v="' + h(q.l) + '" ' + dd + ' aria-label="الحرف ' + h(q.l) + '"><b>' + h(q.l) + '</b>' + (gifts.indexOf(q.l) > -1 ? '<i aria-hidden="true">🎁</i>' : q.lvl === 'hard' ? '<i aria-hidden="true">★</i>' : '') + '</button>';
    }).join('') + '</div>';
    return board + LettersSim.panel(s, id, cfg, dis);
  },
  panel(s, id, cfg, dis) {
    const team = LT_TEAMS[s.turn % 2];
    if (ltDone(s, cfg)) {
      const w = s.sa === s.sb ? 'تعادل الفريقان' : (s.sa > s.sb ? LT_TEAMS[0].n : LT_TEAMS[1].n) + ' هو الفائز';
      return '<div class="lt-panel win"><div class="lt-big">🏆</div><b>' + h(w) + '</b><span class="muted">اكتملت اللوحة. احفظوا النتيجة أو أعيدوا اللعب.</span></div>';
    }
    if (s.res) {
      const q = ltQ(cfg, s.res.l);
      return '<div class="lt-panel ' + (s.res.ok ? 'ok' : 'no') + '"><div class="lt-res"><b>' + (s.res.ok ? '✅ إجابة صحيحة: ' : (s.res.timeout ? '⏱ انتهى العدّاد: ' : '❌ إجابة خاطئة: ') ) + (s.res.pts > 0 ? '+' : '') + s.res.pts + ' نقطة</b><span>الجواب: ' + h(q ? q.opts[0] : '') + '</span><span class="muted">' + h(q ? q.why : '') + '</span></div><button class="btn btn-primary btn-sm" data-lt="next" data-ex="' + h(id) + '" ' + dis + '>متابعة</button></div>';
    }
    if (s.open) {
      const q = ltQ(cfg, s.open); if (!q) return '';
      const ord = ltOrder(q); const secs = ltSecs(cfg, q);
      return '<div class="lt-panel q ' + (team.k === 'a' ? 'ta' : 'tb') + '"><div class="lt-qhead"><span class="lt-chip">' + h(team.n) + '</span><span class="lt-chip alt">' + h(q.kind) + '</span><span class="lt-chip alt">' + h(q.day) + '</span>' + (q.lvl === 'hard' ? '<span class="lt-chip star">★ صعب</span>' : '') + '<span class="lt-time" data-lt-timer="' + h(id) + '" data-secs="' + secs + '"><b class="num">' + secs + '</b> ث</span></div>' +
        '<div class="lt-bar"><i data-lt-bar="' + h(id) + '"></i></div>' +
        '<div class="lt-q"><span class="lt-l">' + h(q.l) + '</span>' + h(q.q) + '</div>' +
        '<div class="lt-opts">' + ord.map((oi, k) => '<button type="button" class="lt-o" data-lt="pick" data-ex="' + h(id) + '" data-v="' + oi + '" ' + dis + '><span>' + 'أبتث'.charAt(k) + '</span>' + h(q.opts[oi]) + '</button>').join('') + '</div></div>';
    }
    return '<div class="lt-panel turn ' + (team.k === 'a' ? 'ta' : 'tb') + '"><b>الدور على ' + h(team.n) + '</b><span class="muted">اختر حرفًا من اللوحة. الحرف الذهبي 🎁 يمنح جائزة، والنجمة ★ تعني سؤالًا صعبًا بنقاط أكثر وخسارة أكبر.</span></div>';
  },
  live(s) {
    const cfg = ltCfg(s._ex || ''); const n = Object.keys(s.cells || {}).length; const turn = LT_TEAMS[s.turn % 2];
    return '<div class="lt-score"><div class="lt-team ta ' + (turn.k === 'a' ? 'on' : '') + '"><span>' + LT_TEAMS[0].n + '</span><b class="num">' + (s.sa || 0) + '</b></div><div class="lt-team tb ' + (turn.k === 'b' ? 'on' : '') + '"><span>' + LT_TEAMS[1].n + '</span><b class="num">' + (s.sb || 0) + '</b></div></div>' +
      '<div class="lt-prog"><span>الحروف المجابة</span><b class="num">' + n + ' / ' + ((cfg.letters || []).length || 28) + '</b></div>' +
      '<div class="muted sim-note" style="margin-top:10px">صحيح: ' + (cfg.pts || 10) + ' نقاط (' + (cfg.hardPts || 20) + ' في الصعب)، خطأ: ناقص ' + (cfg.pen || 5) + ' (ناقص ' + (cfg.hardPen || 10) + ' في الصعب)، والحرف الذهبي يضيف ' + (cfg.giftPts || 15) + '.</div>';
  },
  // ---- أفعال اللعب ----
  open(id, l) {
    const e = Content.ex(id); if (!e) return; const s = Sims.state(e); const cfg = ltCfg(id); const q = ltQ(cfg, l); if (!q || s.cells[l] || s.open || s.res) return;
    s.open = l; s.t0 = Date.now(); Sims.rerender(id); LettersSim.tick(id);
  },
  tick(id) {
    clearInterval(ltTimers[id]);
    ltTimers[id] = setInterval(() => {
      const e = Content.ex(id); const el = document.querySelector('[data-lt-timer="' + CSS.escape(id) + '"]');
      if (!e || !el) { clearInterval(ltTimers[id]); return; }
      const s = Sims.state(e); const secs = +el.getAttribute('data-secs'); const left = Math.max(0, secs - (Date.now() - s.t0) / 1000);
      el.querySelector('b').textContent = Math.ceil(left); const bar = document.querySelector('[data-lt-bar="' + CSS.escape(id) + '"]'); if (bar) bar.style.width = (left / secs * 100) + '%'; el.classList.toggle('low', left <= 5);
      if (left <= 0) { clearInterval(ltTimers[id]); LettersSim.resolve(id, -1); }
    }, 200);
  },
  resolve(id, oi) {
    const e = Content.ex(id); if (!e) return; const s = Sims.state(e); const cfg = ltCfg(id); const q = ltQ(cfg, s.open); if (!q) return;
    clearInterval(ltTimers[id]);
    const ok = oi === 0; const hard = q.lvl === 'hard'; const gift = (cfg.gifts || []).indexOf(q.l) > -1; const team = LT_TEAMS[s.turn % 2].k;
    let pts = ok ? (hard ? cfg.hardPts || 20 : cfg.pts || 10) + (gift ? cfg.giftPts || 15 : 0) : -(hard ? cfg.hardPen || 10 : cfg.pen || 5);
    s['s' + team] = (s['s' + team] || 0) + pts; s.cells[q.l] = ok ? team : 'x';
    s.res = { l: q.l, ok, pts, timeout: oi === -1 }; s.open = null; Sims.rerender(id);
  },
  next(id) { const e = Content.ex(id); if (!e) return; const s = Sims.state(e); s.res = null; s.turn = (s.turn + 1) % 2; Sims.rerender(id); }
};
SIMS.letters = LettersSim;
document.addEventListener('click', ev => {
  const b = ev.target.closest && ev.target.closest('[data-lt]'); if (!b || b.disabled) return;
  const act = b.getAttribute('data-lt'), id = b.getAttribute('data-ex'), v = b.getAttribute('data-v');
  if (!Me.canPost() && !Admin.ok()) return;
  if (act === 'open') LettersSim.open(id, v); else if (act === 'pick') LettersSim.resolve(id, +v); else if (act === 'next') LettersSim.next(id);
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
