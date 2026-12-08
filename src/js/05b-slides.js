// ---------------------------------------------------------------------
// أنماط الشرائح الإبداعية: افتتاحية بالأرقام، خرافة أم حقيقة، موقف وقرار، أرقام تهمّك،
// إطار عمل، قائمة تحقق، قبل وبعد، ومسار رحلة — مع تفاعلات تُحفظ حالتها في UIState
// صيغة العناصر في ملفات المحتوى: سطر لكل عنصر وأجزاؤه مفصولة بـ ::
// ---------------------------------------------------------------------
const SLIDE_ICONS = { opening: '🎬', principle: '🧠', examples: '🔎', mistakes: '⚠️', tools: '🧰', summary: '🎯', hook: '⚡', myth: '🃏', scenario: '🧭', numbers: '📊', framework: '🧩', checklist: '✅', versus: '🔁', journey: '🛤️', cover: '📘', challenge: '🧩', teaser: '•', decide: '🧭', careers: '💼', ideas: '💡', sector: '🕸️', problem: '🔎', lesson: '🎯', gtool: '🧰', part: '🧰', ask: '💭', lab: '🧪', chat: '💬' };
const SlideKit = {
  ui(key) { return (UIState.slideUI = UIState.slideUI || {})[key]; },
  set(key, v) { (UIState.slideUI = UIState.slideUI || {})[key] = v; },
  parts(it) { return String(it || '').split('::').map(x => x.trim()); },
  sid(s, a, i) { return (s.id || (a.id + 's' + (i + 1))); },
  checks(sid) { try { return JSON.parse(SafeLS.get('ec_chk_' + sid) || '{}') || {}; } catch (e) { return {}; } },
  // ---- كل نمط يعيد HTML محتوى الشريحة كاملًا (بعد العنوان) ----
  hook(s, a, i, col) {
    const big = String(s.big || '').trim();
    return '<div class="sk-hook"><div class="sk-hook-num"><div class="sk-ring"><svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="52" class="bg"/><circle cx="60" cy="60" r="52" class="fg" style="--p:' + (/%/.test(big) && parseFloat(big) ? Math.min(100, parseFloat(big)) : 100) + '"/></svg><b class="num">' + h(big) + '</b></div>' + (s.label ? '<div class="sk-hook-lbl">' + h(s.label) + '</div>' : '') + (s.src ? '<div class="sk-src">المصدر: ' + h(s.src) + '</div>' : '') + '</div>' +
      '<div class="sk-hook-txt"><div class="slide-text">' + withLede(richHtml(s.text)) + '</div>' + (s.rule ? '<div class="sk-ask"><span>🎤 سؤال للقاعة</span>' + richHtml(s.rule) + '</div>' : '') + '</div></div>';
  },
  myth(s, a, i) {
    const sid = SlideKit.sid(s, a, i);
    return (s.intro ? '<div class="slide-text">' + richHtml(s.intro) + '</div>' : '') + '<div class="sk-myths">' + arr(s.items).map((it, k) => { const [m, f] = SlideKit.parts(it); const on = SlideKit.ui(sid + ':m' + k);
      return '<button class="sk-flip ' + (on ? 'on' : '') + '" data-act="sk-flip" data-k="' + h(sid + ':m' + k) + '" aria-pressed="' + (on ? 'true' : 'false') + '"><span class="sk-face front"><em>خرافة شائعة</em><b>«' + h(m) + '»</b><small>اضغط لتكشف الحقيقة</small></span><span class="sk-face back"><em>الحقيقة</em><b>' + h(f || '') + '</b></span></button>'; }).join('') + '</div>' + SlideKit.rule(s);
  },
  scenario(s, a, i) {
    const sid = SlideKit.sid(s, a, i); const pick = SlideKit.ui(sid + ':pick');
    const opts = arr(s.items).map(it => { let t = String(it); const best = t.trim().startsWith('*'); if (best) t = t.trim().slice(1); const [o, fb] = SlideKit.parts(t); return { o, fb, best }; });
    return '<div class="sk-scn"><div class="sk-scn-case"><span class="sk-tag">📍 الموقف</span>' + richHtml(s.text) + '</div><div class="sk-scn-q">ماذا تفعل؟ اختر قرارك:</div><div class="sk-opts">' +
      opts.map((x, k) => { const chosen = pick === k; const cls = pick == null ? '' : (x.best ? 'best' : chosen ? 'wrong' : 'dim');
        return '<button class="sk-opt ' + cls + (chosen ? ' chosen' : '') + '" data-act="sk-pick" data-k="' + h(sid) + '" data-i="' + k + '"><span class="sk-l">' + LETTERS[k] + '</span><span class="grow"><b>' + h(x.o) + '</b>' + (pick != null && (chosen || x.best) && x.fb ? '<small>' + (x.best ? '✅ ' : '⚠️ ') + h(x.fb) + '</small>' : '') + '</span></button>'; }).join('') + '</div>' +
      (pick != null ? SlideKit.rule(s) + '<button class="btn btn-ghost btn-xs" data-act="sk-pick" data-k="' + h(sid) + '" data-i="-1">جرّب مرة أخرى</button>' : '') + '</div>';
  },
  numbers(s) {
    const its = arr(s.items).map(SlideKit.parts);
    return (s.intro ? '<div class="slide-text">' + richHtml(s.intro) + '</div>' : '') + '<div class="sk-nums">' + its.map((p, k) => { const mm = String(p[0]).match(/^([\d.,%+\-]+)\s+(\S.*)$/); const big = mm ? mm[1] : p[0]; const unit = mm ? mm[2] : ''; return '<div class="sk-num" style="--i:' + k + '"><b class="num' + (String(big).length > 6 ? ' long' : '') + '">' + h(big) + '</b>' + (unit ? '<em class="sk-unit">' + h(unit) + '</em>' : '') + '<span>' + h(p[1] || '') + '</span>' + (p[2] ? '<small>' + h(p[2]) + '</small>' : '') + '</div>'; }).join('') + '</div>' + (s.src ? '<div class="sk-src">المصادر: ' + h(s.src) + '</div>' : '') + SlideKit.rule(s);
  },
  framework(s) {
    const its = arr(s.items).map(SlideKit.parts);
    return (s.big ? '<div class="sk-fw-name notranslate' + (/[\u0600-\u06FF]/.test(s.big) ? ' word' : '') + '" translate="no">' + h(s.big) + '</div>' : '') + (s.intro ? '<div class="slide-text">' + richHtml(s.intro) + '</div>' : '') +
      '<div class="sk-fw" style="--n:' + its.length + '">' + its.map((p, k) => '<div class="sk-fw-col" style="--i:' + k + '"><span class="sk-fw-l notranslate' + (String(p[0]).length > 2 ? ' word' : '') + '" translate="no">' + h(p[0]) + '</span><b>' + h(p[1] || '') + '</b><p>' + h(p[2] || '') + '</p></div>').join('') + '</div>' + SlideKit.rule(s);
  },
  checklist(s, a, i) {
    const sid = SlideKit.sid(s, a, i); const st = SlideKit.checks(sid); const its = arr(s.items).map(SlideKit.parts); const done = its.filter((_, k) => st[k]).length; const pct = its.length ? Math.round(done / its.length * 100) : 0;
    return '<div class="sk-chk-head">' + (s.intro ? '<div class="slide-text grow">' + richHtml(s.intro) + '</div>' : '<span class="grow"></span>') + '<div class="sk-chk-ring" data-chk-ring="' + h(sid) + '" style="--p:' + pct + '"><b class="num">' + done + '/' + its.length + '</b><small>جاهزية متجرك</small></div></div>' +
      '<div class="sk-chk">' + its.map((p, k) => '<label class="sk-chk-it ' + (st[k] ? 'on' : '') + '"><input type="checkbox" data-chk="' + h(sid) + '" data-i="' + k + '" ' + (st[k] ? 'checked' : '') + '><span class="box"></span><span class="grow"><b>' + h(p[0]) + '</b>' + (p[1] ? '<small>' + h(p[1]) + '</small>' : '') + '</span></label>').join('') + '</div>' + SlideKit.rule(s);
  },
  versus(s, a, i) {
    const sid = SlideKit.sid(s, a, i); const after = !!SlideKit.ui(sid + ':vs'); const its = arr(s.items).map(SlideKit.parts);
    return (s.intro ? '<div class="slide-text">' + richHtml(s.intro) + '</div>' : '') + '<div class="sk-vs ' + (after ? 'after' : '') + '" data-vs="' + h(sid) + '"><div class="sk-vs-sw"><button data-act="sk-vs" data-k="' + h(sid) + '" data-v="0" class="' + (after ? '' : 'on') + '">😐 قبل</button><button data-act="sk-vs" data-k="' + h(sid) + '" data-v="1" class="' + (after ? 'on' : '') + '">🚀 بعد التحسين</button></div>' +
      its.map(p => '<div class="sk-vs-row"><span class="sk-vs-k">' + h(p[0]) + '</span><span class="sk-vs-v"><span class="b4">' + h(p[1] || '') + '</span><span class="af">' + h(p[2] || '') + '</span></span></div>').join('') + '</div>' + SlideKit.rule(s);
  },
  journey(s) {
    const its = arr(s.items).map(SlideKit.parts);
    return (s.intro ? '<div class="slide-text">' + richHtml(s.intro) + '</div>' : '') + '<div class="sk-jr">' + its.map((p, k) => '<div class="sk-jr-st" style="--i:' + k + '"><span class="sk-jr-dot">' + h(p[0]) + '</span><span class="sk-jr-n num">' + String(k + 1).padStart(2, '0') + '</span><b>' + h(p[1] || '') + '</b><p>' + h(p[2] || '') + '</p></div>').join('') + '</div>' + SlideKit.rule(s);
  },
  ideas(s) {
    const its = arr(s.items).map(SlideKit.parts);
    const step = (cls, lbl, txt) => '<div class="sk-id-st ' + cls + '"><span class="sk-id-dot"></span><div><em>' + lbl + '</em><p>' + h(txt || '') + '</p></div></div>';
    return (s.intro ? '<div class="slide-text">' + richHtml(s.intro) + '</div>' : '') + '<div class="sk-id">' + its.map((p, k) => '<article class="sk-id-card" style="--i:' + k + '"><header><h3>' + h(p[0]) + '</h3><span>' + h(p[1] || '') + '</span></header><div class="sk-id-flow">' + step('need', 'الحاجة القائمة', p[2]) + step('sol', 'الحل الذي يقدمه', p[3]) + step('go', 'كيف تبدأ', p[4]) + '</div>' + (p[5] ? '<footer><b>انتبه</b>' + h(p[5]) + '</footer>' : '') + '</article>').join('') + '</div>' + SlideKit.rule(s);
  },
  careers(s) {
    const its = arr(s.items).map(SlideKit.parts); const chips = (t, cls) => String(t || '').split(/[،,]/).map(x => x.trim()).filter(Boolean).map(x => '<i class="' + cls + '">' + h(x) + '</i>').join('');
    const kindCls = { 'يُدرَس': 'k-study', 'بالممارسة': 'k-practice', 'الاثنان': 'k-both' };
    return (s.intro ? '<div class="slide-text">' + richHtml(s.intro) + '</div>' : '') + '<div class="sk-cr">' + its.map((p, k) => '<article class="sk-cr-card" style="--i:' + k + '"><header><h3>' + h(p[0]) + '</h3>' + (p[1] && p[1] !== 'الاثنان' ? '<span class="sk-cr-kind ' + (kindCls[p[1]] || '') + '">' + h(p[1]) + '</span>' : '') + '</header>' +
      '<div class="sk-cr-row"><em>المهارات</em><div class="sk-cr-chips">' + chips(p[2], 'sk') + '</div></div>' +
      '<div class="sk-cr-row"><em>أبرز الأدوات</em><div class="sk-cr-chips">' + chips(p[3], 'tl notranslate') + '</div></div>' +
      '<div class="sk-cr-row"><em>تنمية ذاتية</em><p>' + h(p[4] || '') + '</p></div>' +
      '<div class="sk-cr-row road"><em>موقعه ومساره</em><p>' + h(p[5] || '') + '</p></div></article>').join('') + '</div>' + SlideKit.rule(s);
  },
  sector(s) {
    const its = arr(s.items).map(SlideKit.parts); const n = its.length; const pos = [[0, 0], [1, 0], [2, 0], [0, 1], [2, 1], [0, 2], [1, 2], [2, 2]];
    const pos6 = [[0, 0], [2, 0], [0, 1], [2, 1], [0, 2], [2, 2]]; const cell = k => (n === 8 ? pos[k] : n === 6 ? pos6[k] : [k % 3, Math.floor(k / 3)]);
    const lines = its.map((_, k) => { const c = cell(k); return '<line x1="1.5" y1="1.5" x2="' + (c[0] + .5) + '" y2="' + (c[1] + .5) + '" style="--i:' + k + '"/>'; }).join('');
    return (s.intro ? '<div class="slide-text">' + richHtml(s.intro) + '</div>' : '') + '<div class="sk-sec"><svg class="sk-sec-lines" viewBox="0 0 3 3" preserveAspectRatio="none" aria-hidden="true">' + lines + '</svg>' +
      '<div class="sk-sec-core" style="grid-column:2;grid-row:2"><span class="sk-sec-pulse" aria-hidden="true"></span><b>' + h(s.big || 'التجارة الإلكترونية') + '</b><small>' + h(s.label || 'قطاع متصل بالقطاعات') + '</small></div>' +
      its.map((p, k) => { const c = cell(k); return '<article class="sk-sec-node" style="--i:' + k + ';grid-column:' + (c[0] + 1) + ';grid-row:' + (c[1] + 1) + '"><span class="sk-sec-ico" aria-hidden="true">' + h(p[0]) + '</span><h3>' + h(p[1] || '') + '</h3><p>' + h(p[2] || '') + '</p></article>'; }).join('') + '</div>' + SlideKit.rule(s);
  },
  problem(s, a, i) {
    const sid = SlideKit.sid(s, a, i);
    return (s.intro ? '<div class="slide-text">' + richHtml(s.intro) + '</div>' : '') + '<div class="sk-pb">' + arr(s.items).map(SlideKit.parts).map((p, k) => { const on = SlideKit.ui(sid + ':p' + k);
      return '<button class="sk-flip sk-pb-card ' + (on ? 'on' : '') + '" data-act="sk-flip" data-k="' + h(sid + ':p' + k) + '" aria-pressed="' + (on ? 'true' : 'false') + '" style="--i:' + k + '">' +
        '<span class="sk-face front"><span class="sk-pb-no num">' + (k + 1) + '</span><span class="sk-pb-ico" aria-hidden="true">' + h(p[0]) + '</span><b>' + h(p[1] || '') + '</b><span class="sk-pb-sit">' + h(p[2] || '') + '</span><span class="sk-pb-q">' + h(p[3] || '') + '</span><small>اضغط لترى فكرة ممكنة</small></span>' +
        '<span class="sk-face back"><em>نموذج العمل</em><b>' + h(p[4] || '') + '</b><span class="sk-pb-idea">' + h(p[5] || '') + '</span></span></button>'; }).join('') + '</div>' + SlideKit.rule(s);
  },
  lesson(s, a) {
    const its = arr(s.items).map(SlideKit.parts); const by = k => its.filter(p => p[0] === k);
    const ex = by('مثال')[0] || by('طلب')[0]; const isPrompt = !!by('طلب')[0] && !by('مثال')[0];
    const safe = u => /^https:\/\//i.test(u || '') ? u : '';
    const pls = by('منصة'); const bens = by('فائدة');
    return (s.intro ? '<div class="slide-text sk-ls-intro">' + richHtml(s.intro) + '</div>' : '') + '<div class="sk-l2">' +
      (ex ? '<figure class="sk-l2-ex' + (isPrompt ? ' prompt' : '') + '"' + (isPrompt ? ' data-copy-box' : '') + '><span class="sk-l2-tag">' + (isPrompt ? 'طلب جاهز للتجربة' : 'مثال متخيل') + '</span>' + (isPrompt ? '<button type="button" class="sk-lb-copy" data-act="lab-copy">نسخ الأمر</button><textarea class="sk-lb-raw" hidden>' + h(ex[1] || '') + '</textarea>' : '') + '<p>' + h(ex[1] || '') + '</p>' + (isPrompt && s.id ? '<div class="sk-pq"><div class="sk-qr" data-qr="' + h(promptUrl(s, a)) + '" aria-label="رمز QR لنسخ الأمر من الجوال"></div><span>امسح الرمز لتفتح الأمر على جوالك وتنسخه</span></div>' : '') + '</figure>' : '') +
      (bens.length ? '<div class="sk-l2-ben">' + bens.map((p, k) => '<div class="sk-l2-b" style="--i:' + k + '"><b class="num">' + (k + 1) + '</b><span>' + h(p[1] || '') + '</span></div>').join('') + '</div>' : '') +
      (pls.length ? '<div class="sk-l2-pl"><span class="sk-l2-pt">جرّب بنفسك</span>' + pls.map(p => { const u = safe(p[3]); const inner = '<b class="notranslate" translate="no">' + h(p[1] || '') + '</b><small>' + h(p[2] || '') + '</small>'; return u ? '<a class="sk-l2-chip" href="' + h(u) + '" target="_blank" rel="noopener noreferrer">' + inner + '</a>' : '<span class="sk-l2-chip">' + inner + '</span>'; }).join('') + '</div>' : '') + '</div>';
  },
  gtool(s) {
    const its = arr(s.items).map(SlideKit.parts); const by = k => its.filter(p => p[0] === k);
    const safe = u => /^https:\/\//i.test(u || '') ? u : '';
    const bens = by('فائدة'); const steps = by('خطوة'); const lk = by('رابط')[0]; const act = by('نشاط')[0]; const url = lk ? safe(lk[2]) : '';
    return (s.intro ? '<div class="slide-text sk-gt-intro">' + richHtml(s.intro) + '</div>' : '') + '<div class="sk-gt">' +
      '<div class="sk-gt-tiles">' + bens.map((p, k) => '<article class="sk-gt-tile" style="--i:' + k + '"><span class="sk-gt-ico" aria-hidden="true">' + h(p[1] || '') + '</span><h3>' + h(p[2] || '') + '</h3><p>' + h(p[3] || '') + '</p></article>').join('') + '</div>' +
      '<aside class="sk-gt-side"><em>ابدأ بثلاث خطوات</em><ol>' + steps.map(p => '<li><span>' + h(p[1] || '') + '</span></li>').join('') + '</ol>' +
        (url ? '<a class="sk-gt-open notranslate" translate="no" href="' + h(url) + '" target="_blank" rel="noopener noreferrer">افتح ' + h(lk[1] || '') + '</a><div class="sk-gt-qr"><div class="sk-qr" data-qr="' + h(url) + '" aria-label="رمز QR لفتح ' + h(lk[1] || '') + '"></div><span>امسح الرمز لفتح الأداة من جوالك</span></div>' : '') + '</aside></div>' +
      '';
  },
  chat(s) {
    const its = arr(s.items).map(SlideKit.parts);
    return (s.text ? '<div class="slide-text">' + richHtml(s.text) + '</div>' : '') + '<div class="sk-chat"><div class="sk-chat-bar"><span class="sk-chat-dot"></span>' + h(s.chatTitle || 'محادثة') + '</div><div class="sk-chat-body">' +
      its.map((p, k) => '<div class="sk-msg ' + (p[0] === 'me' ? 'out' : 'in') + '" style="--i:' + k + '"><span>' + h(p[1] || '') + '</span></div>').join('') + '</div></div>' + SlideKit.rule(s);
  },
  lab(s, a) {
    const its = arr(s.items).map(SlideKit.parts); const raw = String(s.prompt || '').trim();
    const shown = h(raw).replace(/\[([^\]]+)\]/g, '<mark>[$1]</mark>');
    return '<div class="sk-lb"><div class="sk-lb-top">' + (s.tool ? '<span class="sk-lb-tool notranslate" translate="no">' + h(s.tool) + '</span>' : '') + (s.why ? '<span class="sk-lb-why">' + h(s.why) + '</span>' : '') + '</div>' +
      '<div class="sk-lb-pr" data-copy-box><button type="button" class="sk-lb-copy" data-act="lab-copy">نسخ الأمر</button><pre dir="rtl">' + shown + '</pre><textarea class="sk-lb-raw" hidden>' + h(raw) + '</textarea></div>' +
      '<div class="sk-lb-bottom"><div class="sk-lb-tiles">' + its.map((p, k) => '<div class="sk-lb-t" style="--i:' + k + '"><span aria-hidden="true">' + h(p[0]) + '</span><div><b>' + h(p[1] || '') + '</b><small>' + h(p[2] || '') + '</small></div></div>').join('') + '</div>' + (s.id ? '<div class="sk-pq"><div class="sk-qr" data-qr="' + h(promptUrl(s, a)) + '" aria-label="رمز QR لنسخ الأمر من الجوال"></div><span>امسح الرمز لتفتح الأمر على جوالك وتنسخه</span></div>' : '') + '</div></div>';
  },
  decide(s) {
    const its = arr(s.items).map(SlideKit.parts);
    return (s.intro ? '<div class="slide-text">' + richHtml(s.intro) + '</div>' : '') + '<div class="sk-dc">' + its.map((p, k) => { const m = String(p[0]).match(/^(\S+)\s+(.+)$/); const ico = m && !/[\u0600-\u06FF]/.test(m[1]) ? m[1] : ''; const who = ico ? m[2] : p[0];
      return '<div class="sk-dc-card p' + (k % 3) + '" style="--i:' + k + '">' + (ico ? '<span class="sk-dc-ico" aria-hidden="true">' + h(ico) + '</span>' : '') + '<div class="sk-dc-who">' + h(who) + '</div><div class="sk-dc-do"><em>قرارك</em><b>' + h(p[1] || '') + '</b></div>' + (p[2] ? '<p class="sk-dc-out"><em>مخرجك</em>' + h(p[2]) + '</p>' : '') + '</div>'; }).join('') + '</div>' + SlideKit.rule(s);
  },
  challenge(s, a, i) {
    const e = s.ex ? Content.ex(s.ex) : null;
    if (e && e.format === 'mcq' && e.items && e.items.length) { // تصويت حي داخل الشريحة مع رمز QR يفتح الشريحة نفسها على جوال المتدرب
      const url = location.origin + location.pathname + buildHash({ v: 'axis', id: a.id, s: i });
      const caseCard = s.hideCase ? '' : '<div class="sk-scn-case sk-ch-case"><span class="sk-tag">🧩 الموقف</span>' + stripDupList(String(richHtml(s.text)), e.items[0].options) + (s.task ? '<div class="sk-ch-task-in">' + richHtml(s.task) + '</div>' : '') + '</div>';
      return caseCard +
        '<div class="sk-live"><div class="sk-live-poll" data-livepoll="' + h(e.id) + '">' + livePollHtml(e) + '</div>' +
        '<div class="sk-live-qr"><div class="sk-qr" data-qr="' + h(url) + '" aria-label="رمز الدخول إلى هذه الشريحة"></div><b>امسح الرمز وصوّت من جوالك</b></div></div>';
    }
    return '<div class="sk-scn-case sk-ch-case"><span class="sk-tag">🧩 الموقف</span>' + richHtml(s.text) + '</div>' +
      (s.task ? '<div class="sk-ch-task">' + richHtml(s.task) + '</div>' : '') +
      (s.ex ? '<div class="sk-ch-go"><button class="btn btn-primary" data-go="ex" data-id="' + h(s.ex) + '">🗳️ افتح السؤال الحي</button></div>' : '') + SlideKit.rule(s, '🎤 السؤال');
  },
  teaser(s, a, i, col) {
    if (s.style === 'quote') return '<figure class="sk-q"><blockquote>' + richHtml(s.text) + '</blockquote>' + (s.who ? '<figcaption>' + h(s.who) + '</figcaption>' : '') + '</figure>' + SlideKit.rule(s, '🤔 فكّر');
    const its = arr(s.items).map(SlideKit.parts); const q = SlideKit.rule(s, '🤔 فكّر'); const txt = s.text ? '<div class="slide-text">' + richHtml(s.text) + '</div>' : '';
    if (s.style === 'whynow') return '<div class="sk-wn"><div class="sk-wn-hero"><b>اليوم</b><span class="sk-wn-clock" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>' + (s.big ? '<em>' + h(s.big) + '</em>' : '') + '</div><div class="sk-wn-grid">' + its.map((p, k) => '<div class="sk-wn-r" style="--i:' + k + '"><span class="sk-wn-n num">' + (k + 1) + '</span><b>' + h(p[0]) + '</b><p>' + h(p[1] || '') + '</p></div>').join('') + '</div>' + (s.text ? '<div class="sk-wn-go"><span>ابدأ صغيرًا</span><div>' + richHtml(s.text) + '</div></div>' : '') + '</div>' + q;
    if (s.style === 'poster') return '<div class="sk-poster"><b>' + h(s.big || '') + '</b>' + (s.text ? '<span>' + richHtml(s.text) + '</span>' : '') + '</div>' + q;
    if (s.style === 'ladder') return txt + '<ol class="sk-lad">' + its.map((p, k) => '<li style="--i:' + k + '"><span class="n num">' + (k + 1) + '</span><span>' + h(p[0]) + '</span></li>').join('') + '</ol>' + q;
    if (s.style === 'twocol') return txt + '<div class="sk-2c"><div class="sk-2c-h"><b>' + h((its[0] || [])[0] || '') + '</b><b>' + h((its[0] || [])[1] || '') + '</b></div>' + its.slice(1).map(p => '<div class="sk-2c-r"><span>' + h(p[0]) + '</span><span>' + h(p[1] || '') + '</span></div>').join('') + '</div>' + q;
    if (s.style === 'spectrum') return txt + '<div class="sk-sp"><div class="sk-sp-poles"><b>' + h((its[0] || [])[0] || '') + '</b><b>' + h((its[0] || [])[1] || '') + '</b></div><div class="sk-sp-track">' + its.slice(1).map((p, k, all) => { const rk = all.filter(o => (+o[1] || 50) < (+p[1] || 50)).length; return '<span class="sk-sp-dot' + (+p[1] < 22 ? ' e-s' : +p[1] > 78 ? ' e-e' : '') + '" style="--x:' + Math.max(4, Math.min(96, +p[1] || 50)) + '%;--r:' + (rk % 2) + '"><i></i><em>' + h(p[0]) + '</em></span>'; }).join('') + '</div></div>' + q;
    if (s.chart) return txt + '<div class="sk-tz-chart">' + Charts.render(s.chart, col) + '</div>' + q;
    return txt + q;
  },
  rule(s, lbl) { return s.rule && lbl ? '<div class="rule-box"><span class="lbl">' + (lbl || '💡 الفكرة الذهبية') + '</span>' + richHtml(s.rule) + '</div>' : ''; }
};
// قائمة في نص الموقف تكرر خيارات التصويت نفسها تُحذف (مع جملة التمهيد القصيرة لها)؛ وقائمة تحمل معلومات أخرى تبقى
function stripDupList(html, opts) {
  const words = x => String(x).replace(/<[^>]+>/g, ' ').replace(/^\s*[أابجدهـوز]\)\s*/, '').replace(/[^ء-ي0-9a-zA-Z]+/g, ' ').split(' ').filter(w => w.length > 2);
  const ow = opts.map(words);
  return html.replace(/(<p>([^<]*)[:：]<\/p>\s*)?<ul>([\s\S]*?)<\/ul>/g, (m, lead, leadT, body) => {
    const lis = (body.match(/<li>[\s\S]*?<\/li>/g) || []).map(words);
    const dup = lis.filter(w => ow.some(o => o.length && o.filter(x => w.indexOf(x) > -1).length / Math.max(o.length, w.length) >= 0.5)).length;
    if (!lis.length || dup < lis.length / 2) return m;
    return lead ? (leadT.trim().length <= 30 ? '' : '<p>' + leadT + '.</p>') : '';
  });
}
// ---- التصويت الحي داخل شريحة التحدي: يُحدَّث في مكانه مع كل صوت جديد، حتى في ملء الشاشة ----
function livePollHtml(e) {
  const it = e.items[0]; const st = mcqStats(e)[0]; const mine = Me.canPost() ? ansList(((Store.posts[e.id] || {})[Me.uid()] || {}).answers, 1)[0] : null;
  const voted = mine !== null && mine !== undefined && mine !== ''; const show = voted || !Me.canPost() || Admin.ctl(); const mx = Math.max(1, ...st.counts);
  return '<div class="sk-lp-q">🗳️ ' + h(it.q) + '</div><div class="sk-lp-opts">' + it.options.map((o, k) => { const c = st.counts[k]; const pct = st.total ? Math.round(c / st.total * 100) : 0; const sel = voted && +mine === k;
    return '<button class="sk-lp-opt' + (sel ? ' sel' : '') + (show && c === mx && st.total ? ' top' : '') + '" data-act="vote" data-ex="' + h(e.id) + '" data-i="0" data-v="' + k + '" ' + (Me.canPost() ? '' : 'disabled') + '>' +
      (show ? '<span class="sk-lp-bar" style="width:' + pct + '%"></span>' : '') + '<span class="sk-lp-l">' + LETTERS[k] + '</span><span class="sk-lp-t">' + h(String(o).replace(/^\s*[أابجدهـوز]\)\s*/, '')) + '</span>' + (show ? '<span class="sk-lp-p num">' + pct + '%</span>' : '') + (sel ? '<span class="sk-lp-me">صوتك</span>' : '') + '</button>'; }).join('') + '</div>' +
    '<div class="sk-lp-foot"><span class="live-dot"></span> ' + (st.total ? '<span class="num">' + st.total + '</span> ' + (st.total === 1 ? 'صوت' : st.total === 2 ? 'صوتان' : st.total <= 10 ? 'أصوات' : 'صوتًا') : 'بانتظار أول صوت') + (Me.canPost() && !voted ? ' · اضغط خيارك للتصويت' : '') + '</div>';
}
const LivePoll = {
  refresh() { $$('[data-livepoll]').forEach(el => { const e = Content.ex(el.getAttribute('data-livepoll')); if (e) el.innerHTML = livePollHtml(e); }); },
  qr(root) {
    const boxes = $$('[data-qr]:not(.ok)', root || document); if (!boxes.length) return;
    loadScript(QR_LIB).then(() => boxes.forEach(b => { try { const q = window.qrcode(0, 'M'); q.addData(b.getAttribute('data-qr')); q.make(); b.innerHTML = q.createSvgTag({ cellSize: 6, margin: 1, scalable: true }); b.classList.add('ok'); } catch (e) {} }))
      .catch(() => boxes.forEach(b => { b.innerHTML = '<small class="sk-qr-off">' + h(b.getAttribute('data-qr')) + '</small>'; }));
  }
};
// أمر جاهز للنسخ في شريحة: مختبر، أو درس فيه بند «طلب». يُفتح من الجوال عبر رمز QR
function slidePrompt(s) {
  if (s.type === 'lab') return s.prompt ? { text: String(s.prompt).trim(), tool: s.tool || '' } : null;
  if (s.type === 'lesson') { const p = arr(s.items).map(SlideKit.parts).find(x => x[0] === 'طلب'); return p && p[1] ? { text: p[1], tool: '' } : null; }
  return null;
}
function promptUrl(s, a) { return location.origin + location.pathname + buildHash({ v: 'prompt', id: s.id, axis: a.id }); }
const SK_TYPES = ['hook', 'myth', 'scenario', 'numbers', 'framework', 'checklist', 'versus', 'journey', 'challenge', 'teaser', 'decide', 'careers', 'ideas', 'sector', 'problem', 'lesson', 'gtool', 'lab', 'chat'];

// تفاعلات الشرائح دون إعادة رسم الصفحة (حتى لا تتحرك الشريحة الحالية)
document.addEventListener('click', ev => {
  const t = ev.target.closest('[data-act^="sk-"]'); if (!t) return;
  const act = t.getAttribute('data-act'); const k = t.getAttribute('data-k');
  const slide = t.closest('.slide'); const deck = t.closest('[data-deck]');
  const did = deck && deck.getAttribute('data-deck');
  const rerender = () => { if (!slide || !deck) return; const idx = $$('.slide', deck).indexOf(slide); if (idx > -1) Deck.refresh(did, idx); };
  const sync = (key, v) => { if (did && Deck.bc) try { Deck.bc.postMessage({ t: 'sk', id: did, k: key, v }); } catch (e) {} };
  if (act === 'sk-flip') { const v = !SlideKit.ui(k); SlideKit.set(k, v); sync(k, v); t.classList.toggle('on', v); t.setAttribute('aria-pressed', v ? 'true' : 'false'); }
  else if (act === 'sk-pick') { const i = +t.getAttribute('data-i'); SlideKit.set(k + ':pick', i < 0 ? null : i); sync(k + ':pick', i < 0 ? null : i); rerender(); }
  else if (act === 'sk-vs') { const v = t.getAttribute('data-v') === '1'; SlideKit.set(k + ':vs', v); sync(k + ':vs', v); const box = t.closest('.sk-vs'); box.classList.toggle('after', v); $$('.sk-vs-sw button', box).forEach(b => b.classList.toggle('on', (b.getAttribute('data-v') === '1') === v)); }
});
document.addEventListener('change', ev => {
  const cb = ev.target.closest('[data-chk]'); if (!cb) return;
  const sid = cb.getAttribute('data-chk'); const st = SlideKit.checks(sid); st[cb.getAttribute('data-i')] = cb.checked; SafeLS.set('ec_chk_' + sid, JSON.stringify(st));
  cb.closest('.sk-chk-it').classList.toggle('on', cb.checked);
  const all = $$('[data-chk="' + CSS.escape(sid) + '"]'); const done = all.filter(x => x.checked).length; const ring = $('[data-chk-ring="' + CSS.escape(sid) + '"]');
  if (ring) { ring.style.setProperty('--p', Math.round(done / all.length * 100)); $('b', ring).textContent = done + '/' + all.length; }
  if (done === all.length && all.length) UI.toast('🎉 أحسنت! أكملت القائمة كاملة');
});


// ---- غلاف الوحدة: شريحة كاملة بخلفية داكنة من لون الوحدة، رقم ضخم، وبطاقات لأبرز المحتوى ----
function coverSlide(s, a, i, n, cur, col) {
  const parts = String(s.title || '').split(/\s*:\s*/); const its = arr(s.items); const dn = DAY_NAMES[s.day] || '';
  const num = String(a.unit || 0).padStart(2, '0');
  return '<div class="slide slide-cover' + (cur ? ' cur' : '') + '" style="--ac:' + col + ';--acg:' + tint(col, .1) + ';--acd:' + shade(col, -0.35) + ';--cv1:' + shade(col, -0.62) + ';--cv2:' + shade(col, -0.34) + '">' +
    '<span class="cv-orb o1" aria-hidden="true"></span><span class="cv-orb o2" aria-hidden="true"></span><span class="cv-dots" aria-hidden="true"></span>' +
    '<div class="slide-in cv-in"><div class="cv-top"><span class="cv-unit">' + h(s.kicker || '') + '</span>' + (dn ? '<span class="cv-chip">' + h(dn) + '</span>' : '') + (s.time ? '<span class="cv-chip">' + h(s.time) + '</span>' : '') + '</div>' +
    '<div class="cv-hero"><div class="cv-main"><h2>' + h(parts[0]) + '</h2>' + (parts[1] ? '<p class="cv-sub">' + h(parts.slice(1).join(': ')) + '</p>' : '') + (s.intro ? '<p class="cv-brief">' + h(s.intro) + '</p>' : '') + '</div><div class="cv-big num" aria-hidden="true">' + h(num) + '</div></div>' +
    (its.length ? '<div class="cv-list"><em>في هذه الوحدة</em><ol>' + its.map((x, k) => '<li style="--i:' + k + '"><b class="num">' + (k + 1) + '</b><span>' + h(x) + '</span></li>').join('') + '</ol></div>' : '') +
    '</div></div>';
}


// ---- غلاف محور داخلي ضمن الوحدة: بطاقة بدء لمجموعة شرائح لها عنوان واحد ----
function partSlide(s, a, i, n, cur, col) {
  const its = arr(s.items).map(SlideKit.parts);
  return '<div class="slide slide-part' + (cur ? ' cur' : '') + '" style="--ac:' + col + ';--acg:' + tint(col, .1) + ';--acd:' + shade(col, -0.35) + ';--cv1:' + shade(col, -0.66) + ';--cv2:' + shade(col, -0.3) + '">' +
    '<span class="pt-band b1" aria-hidden="true"></span><span class="pt-band b2" aria-hidden="true"></span><span class="pt-num num" aria-hidden="true">' + String(s.num || its.length).padStart(2, '0') + '</span>' +
    '<div class="slide-in pt-in"><div class="pt-top"><span class="pt-kick">' + h(s.kicker || 'محور داخلي') + '</span><span class="pt-chip">' + its.length + ' ' + h(s.unit || 'مواضيع') + '</span></div>' +
    '<div class="pt-main"><h2>' + h(s.title) + '</h2>' + (s.intro ? '<div class="pt-intro">' + richHtml(s.intro) + '</div>' : '') + '</div>' +
    '<ul class="pt-belt">' + its.map((p, k) => '<li style="--i:' + k + '"><span class="pt-bi" aria-hidden="true">' + h(p[0]) + '</span><b class="notranslate" translate="no">' + h(p[1] || '') + '</b></li>').join('') + '</ul></div></div>';
}


// ---- شريحة سؤال للنقاش: السؤال وحده على الشاشة بلا مساحة كتابة ----
function askSlide(s, a, i, n, cur, col) {
  return '<div class="slide slide-ask' + (cur ? ' cur' : '') + '" style="--ac:' + col + ';--acg:' + tint(col, .1) + ';--acd:' + shade(col, -0.35) + '">' +
    '<span class="ak-mark" aria-hidden="true">؟</span>' +
    '<div class="slide-in ak-in"><span class="ak-kick">💭 ' + h(s.kicker || 'سؤال للنقاش') + '</span><h2>' + h(s.title) + '</h2>' +
    (s.text ? '<div class="ak-text">' + richHtml(s.text) + '</div>' : '') + (s.rule ? '<div class="ak-rule">' + richHtml(s.rule) + '</div>' : '') + '</div></div>';
}
