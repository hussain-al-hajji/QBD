// مؤشر العرض (Presenter/Clicker) وتوزيع الخطوط — في الوضع المحلي التجريبي ?demo=1 دون أي اتصال
const { chromium } = (() => { try { return require('playwright'); } catch (e) { return require('/opt/node22/lib/node_modules/playwright'); } })();
const path = require('path');
const U = 'file://' + path.resolve(__dirname, '..', 'index.html') + '?demo=1';
const fails = []; const ok = (k, v) => { if (!v) fails.push(k); return v; };
(async () => {
  const b = await chromium.launch(); const c = await b.newContext({ viewport: { width: 1280, height: 860 } }); const p = await c.newPage(); const errs = []; const net = { real: 0 };
  p.on('pageerror', e => errs.push(e.message));
  await c.route(/firebaseio\.com|identitytoolkit|securetoken/, r => { net.real++; return r.abort(); }); await c.route(/gstatic|fonts\.|cdnjs|translate\.google/, r => r.abort());
  await p.addInitScript(() => localStorage.setItem('qbd:ec_me', JSON.stringify({ uid: 'ud', name: 'تجربة', member: 1, ts: Date.now() })));
  await p.goto(U + '#/home'); await p.waitForTimeout(900);
  await p.evaluate(() => Router.go('axis', { id: 'u1' })); await p.waitForTimeout(500);
  const idx = () => p.evaluate(() => UIState.deck.u1 || 0); const R = { keys: {} };
  await p.evaluate(() => document.activeElement && document.activeElement.blur());
  for (const [k, d] of [['PageDown', 1], ['ArrowLeft', 1], [' ', 1], ['Enter', 1], ['ArrowDown', 1], ['PageUp', -1], ['ArrowRight', -1], ['Backspace', -1], ['ArrowUp', -1]]) {
    const a = await idx(); await p.keyboard.press(k === ' ' ? 'Space' : k); await p.waitForTimeout(120); const z = await idx(); R.keys[k] = z - a; ok('المفتاح ' + k, z - a === d);
  }
  // التعتيم بـ B أو النقطة، وأي مفتاح يلغيه
  await p.keyboard.press('b'); R.blackB = !!(await p.$('#blackout')); await p.keyboard.press('x'); R.blackOff = !(await p.$('#blackout'));
  await p.keyboard.press('.'); R.blackDot = !!(await p.$('#blackout')); await p.mouse.click(600, 400); R.blackClick = !(await p.$('#blackout'));
  ok('التعتيم بـ B', R.blackB && R.blackOff); ok('التعتيم بالنقطة والإلغاء بالنقر', R.blackDot && R.blackClick);
  // تجاهل الحقول والنوافذ والاختصارات
  const a0 = await idx(); await p.keyboard.press('Control+PageDown'); await p.keyboard.press('Alt+ArrowLeft'); R.modsIgnored = (await idx()) === a0; ok('تجاهل Ctrl/Alt', R.modsIgnored);
  await p.evaluate(() => UI.modal('<input id="tIn"><button data-x>x</button>')); await p.keyboard.press('PageDown'); R.modalIgnored = (await idx()) === a0; ok('تجاهل النوافذ المفتوحة', R.modalIgnored);
  await p.focus('#tIn'); await p.keyboard.press('ArrowLeft'); R.inputIgnored = (await idx()) === a0; ok('تجاهل الحقول', R.inputIgnored);
  await p.evaluate(() => document.querySelectorAll('.modal-back').forEach(x => x.remove()));
  // توزيع الخطوط والأرقام
  R.fonts = await p.evaluate(() => { const f = s => { const el = document.querySelector(s); return el ? getComputedStyle(el).fontFamily.split(',')[0].replace(/["']/g, '').trim() : null; };
    Router.go('home'); return { h: f('.sec-title, h2, h1'), btn: f('.hn-item, .btn'), pill: f('.pill'), body: f('.hero-desc'), input: f('#homeSearch'), num: getComputedStyle(document.querySelector('.stat b.num')).fontFamily.split(',')[0].replace(/["']/g, ''), numDir: getComputedStyle(document.querySelector('.num')).direction, numTab: getComputedStyle(document.querySelector('.num')).fontVariantNumeric, numIso: getComputedStyle(document.querySelector('.num')).unicodeBidi }; });
  ok('Cairo للعناوين والأرقام البارزة', R.fonts.h === 'Cairo' && R.fonts.num === 'Cairo'); ok('IBM Plex للواجهة', R.fonts.btn === 'IBM Plex Sans Arabic' && R.fonts.pill === 'IBM Plex Sans Arabic');
  ok('Noto للمحتوى والحقول', R.fonts.body === 'Noto Sans Arabic' && R.fonts.input === 'Noto Sans Arabic');
  ok('.num: tabular + ltr + isolate', R.fonts.numDir === 'ltr' && /tabular-nums/.test(R.fonts.numTab) && R.fonts.numIso === 'isolate');
  ok('بلا أخطاء', !errs.length); ok('بلا اتصال حقيقي', !net.real);
  // البطاقات التي تُقلب وشرائح «قبل وبعد»: السهم يكشف العناصر واحدًا واحدًا قبل الانتقال، والرجوع يعيدها
  R.step = await p.evaluate(async () => {
    const st = id => { const d = document.querySelector('[data-deck="' + id + '"]'); const s = d.querySelectorAll('.slide')[UIState.deck[id]]; return [UIState.deck[id], s.querySelectorAll('.sk-flip.on').length, !!s.querySelector('.sk-vs.after')]; };
    const w = () => new Promise(r => setTimeout(r, 120)); const out = [];
    Router.go('axis', { id: 'intro' }); await w(); const m = [...document.querySelectorAll('[data-deck="intro"] .slide')].findIndex(s => s.querySelector('.sk-flip')); Deck.to('intro', m); await w();
    const n = document.querySelectorAll('[data-deck="intro"] .slide')[m].querySelectorAll('.sk-flip').length;
    for (let k = 0; k <= n; k++) { Deck.move('intro', 1); await w(); out.push(st('intro')); }
    Deck.move('intro', -1); await w(); out.push(st('intro')); Deck.move('intro', -1); await w(); out.push(st('intro'));
    Router.go('axis', { id: 'u5' }); await w(); const v = [...document.querySelectorAll('[data-deck="u5"] .slide')].findIndex(s => s.querySelector('.sk-vs')); Deck.to('u5', v); await w();
    Deck.move('u5', 1); await w(); out.push(st('u5')); Deck.move('u5', 1); await w(); out.push(st('u5'));
    Router.go('axis', { id: 'intro' }); await w(); const c = [...document.querySelectorAll('[data-deck="intro"] .slide')].findIndex(s => s.querySelector('.sk-chk')); Deck.to('intro', c); await w();
    const nb = document.querySelectorAll('[data-deck="intro"] .slide')[c].querySelectorAll('.sk-chk-it input').length; const cs = () => document.querySelectorAll('[data-deck="intro"] .slide')[c].querySelectorAll('.sk-chk-it input:checked').length;
    const chk = []; for (let k = 0; k <= nb; k++) { Deck.move('intro', 1); await w(); chk.push([UIState.deck.intro, cs()]); } Deck.move('intro', -1); await w(); chk.push([UIState.deck.intro, cs()]);
    return { m, n, v, out, c, nb, chk };
  });
  { const { m, n, v, out, c, nb, chk } = R.step; ok('قائمة التحقق: السهم يؤشر البنود واحدًا واحدًا ثم ينتقل، والرجوع يلغي آخر بند', chk.slice(0, nb).every((x, k) => x[0] === c && x[1] === k + 1) && chk[nb][0] === c + 1 && chk[nb + 1][0] === c && chk[nb + 1][1] === nb);
ok('السهم يقلب البطاقات واحدة واحدة ثم ينتقل', out.slice(0, n).every((x, k) => x[0] === m && x[1] === k + 1) && out[n][0] === m + 1);
    ok('الرجوع يعيد آخر بطاقة قبل الانتقال للخلف', out[n + 1][0] === m && out[n + 1][1] === n && out[n + 2][1] === n - 1);
    ok('قبل وبعد: السهم يكشف «بعد» ثم ينتقل', out[n + 3][0] === v && out[n + 3][2] && out[n + 4][0] === v + 1); }
  R.fails = fails; R.errs = errs; console.log(JSON.stringify(R, null, 1)); await b.close(); process.exit(fails.length ? 1 : 0);
})();
