// إعادة ترتيب الشرائح داخل المحور من حساب الإدارة: يُحفظ في تراكب المحور، ولا يراه المتدرب إلا بعد الحفظ، ولا يمسّ المعرّفات. محاكاة دون اتصال حقيقي
const { chromium } = (() => { try { return require('playwright'); } catch (e) { return require('/opt/node22/lib/node_modules/playwright'); } })();
const fs = require('fs'); const path = require('path');
const MOCK = fs.readFileSync(path.join(__dirname, 'fbmock.js'), 'utf8');
const RULES = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'database.rules.json'), 'utf8'));
const OLD_RULES = JSON.parse(JSON.stringify(RULES)); delete OLD_RULES.rules.presence; delete OLD_RULES.rules.invite; delete OLD_RULES.rules.removed;
const U = 'file://' + path.resolve(__dirname, '..', 'index.html');
const OLD = Date.now() - 7 * 3600 * 1000;
const SEED = { admins: { adm1: true }, users: { u1: { name: 'سارة أحمد', member: 1001, ts: 1, group: 2, gkey: 'g2' }, u2: { name: 'علي حسن', member: 1002, ts: 1 } },
  secrets: { u1: 'ABCDEF', u2: 'GHJKLM' }, presence: { a1e3: { stale1: { n: 'قديم', u: '', g: 0, ts: OLD } } } };
const ME1 = { uid: 'u1', name: 'سارة أحمد', member: 1001, ts: 1, code: 'ABCDEF', group: 2 };
const ME2 = { uid: 'u2', name: 'علي حسن', member: 1002, ts: 1, code: 'GHJKLM' };
let browser; let master = { tree: null }; let pages = [];
const fails = []; const ok = (k, v) => { if (!v) fails.push(k); return v; };
async function dev(o = {}) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 850 } }); const p = await ctx.newPage(); const net = { real: 0 }; const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await ctx.exposeBinding('__srvPush', (src, json) => { master.tree = JSON.parse(json); pages.forEach(x => { if (x !== src.page) x.evaluate(j => window.__mock && __mock.replace(j), json).catch(() => {}); }); });
  pages.push(p);
  await ctx.route(/firebaseio\.com|identitytoolkit|securetoken/, r => { net.real++; return r.abort(); });
  await ctx.route(/firebase-app-compat\.js/, r => r.fulfill({ body: MOCK, contentType: 'application/javascript' }));
  await ctx.route(/firebase-(database|auth|app-check)-compat\.js/, r => r.fulfill({ body: '', contentType: 'application/javascript' }));
  await ctx.route(/fonts\.|cdnjs|translate\.google/, r => r.abort());
  await p.addInitScript(([d, r, x, me]) => { window.__MOCKCFG = Object.assign({ data: d, rules: r, delayFirst: 80 }, x || {}); window.__FB_TEST_CONFIG = { apiKey: 'k', authDomain: 't', projectId: 't' };
    if (me && !sessionStorage.getItem('__seeded')) { sessionStorage.setItem('__seeded', '1'); localStorage.setItem('qbd:ec_me', JSON.stringify(me)); localStorage.setItem('__mock_auth', JSON.stringify({ uid: me.uid, isAnonymous: true })); } }, [master.tree || o.data || SEED, o.rules || RULES, o.cfg, o.me]);
  await p.goto(U + (o.hash || '')); await p.waitForTimeout(900);
  if (o.admin) { await p.evaluate(() => LoginModal.open()); await p.click('.trainer-lock'); await p.waitForTimeout(200); await p.click('[data-google]'); await p.waitForTimeout(900); }
  return { ctx, p, net, errs };
}
const go = (p, v, id) => p.evaluate(([v, id]) => { Router.go(v, id ? { id } : {}); }, [v, id]);
const S = (p, pth) => p.evaluate(pth => { let n = window.__mock.server; for (const s of pth.split('/').filter(Boolean)) n = n == null ? null : n[s]; return n === undefined ? null : n; }, pth);
const tryW = (p, src) => p.evaluate(async src => { try { await (new Function('return (' + src + ')()'))(); return 'allowed'; } catch (e) { return 'denied'; } }, src);
const tryR = (p, pth) => p.evaluate(async pth => { try { await DB.get(pth); return 'readable'; } catch (e) { return 'denied'; } }, pth);
const count = async p => { const el = await p.$('.ex-head ~ .live-bar .live-count'); return el ? await el.evaluate(e => e.textContent.replace(/\s+/g, ' ').trim()) : null; };
(async () => {
  browser = await chromium.launch(); const R = {};
  const T = await dev({ admin: true, cfg: { googleUser: { uid: 'adm1', email: 't@x' } } });
  const B = await dev({ me: ME2, hash: '#/home' });
  const ids = p => p.evaluate(() => Content.axis('u1').slides.slice(0, 4).map(s => s.id));
  R.before = await ids(T.p);
  await T.p.evaluate(() => { Router.go('axis', { id: 'u1' }); UIState.deck.u1 = 1; App.render(); }); await T.p.waitForTimeout(500);
  ok('أزرار الترتيب تظهر للإدارة', !!(await T.p.$('[data-act="slide-move"][data-d="1"]')));
  await T.p.click('[data-act="slide-move"][data-d="1"]'); await T.p.waitForTimeout(700);
  R.after = await ids(T.p); R.idx = await T.p.evaluate(() => UIState.deck.u1);
  ok('الشريحة تأخرت موضعًا واحدًا', R.after[1] === R.before[2] && R.after[2] === R.before[1] && R.after[0] === R.before[0]);
  ok('الدليل يتبع الشريحة المنقولة', R.idx === 2);
  R.saved = await S(T.p, 'content/axes/u1/slides'); ok('محفوظ في تراكب المحور بالمعرّفات نفسها', R.saved && R.saved[2].id === R.before[1] && R.saved.length > 10);
  R.trainee = await ids(B.p); ok('المتدرب يرى الترتيب الجديد مباشرة', R.trainee[1] === R.before[2]);
  await T.p.click('[data-act="slide-move"][data-d="-1"]'); await T.p.waitForTimeout(700);
  R.back = await ids(T.p); ok('التقديم يعيد الترتيب', R.back.join() === R.before.join());
  await B.p.evaluate(() => { Router.go('axis', { id: 'u1' }); }); await B.p.waitForTimeout(400);
  ok('المتدرب لا يرى أزرار الترتيب', !(await B.p.$('[data-act="slide-move"]')));
  // نافذة تعديل ترتيب شرائح الوحدة
  R.cover = await T.p.evaluate(() => Content.axes({ all: true }).every(x => x.slides[0].type === 'cover'));
  ok('غلاف الوحدة أول شريحة في كل المحاور', R.cover);
  await T.p.evaluate(() => { Router.go('axis', { id: 'u1' }); UIState.deck.u1 = 0; App.render(); }); await T.p.waitForTimeout(400);
  ok('زر «تعديل» يظهر للإدارة بجانب ملء الشاشة', !!(await T.p.$('[data-act="slides-edit"]')));
  await T.p.click('[data-act="slides-edit"]'); await T.p.waitForTimeout(300);
  R.rows = await T.p.$$eval('.so-row', r => r.length); ok('النافذة تعرض كل الشرائح', R.rows === R.before.length || R.rows > 10);
  ok('الغلاف مقفل ولا يتحرك', await T.p.$eval('.so-row.lock', r => !r.querySelector('[data-so]')));
  await T.p.click('.so-row[data-i="1"] [data-so="1"]'); await T.p.waitForTimeout(150);
  await T.p.click('[data-so-save]'); await T.p.waitForTimeout(700);
  R.after2 = await ids(T.p); ok('الترتيب المحفوظ من النافذة', R.after2[0] === R.before[0] && R.after2[1] === R.before[2] && R.after2[2] === R.before[1]);
  ok('الغلاف ما زال أولًا بعد الحفظ', await T.p.evaluate(() => Content.axis('u1').slides[0].type === 'cover'));
  // إخفاء وحذف من نافذة التعديل
  await T.p.evaluate(() => { Router.go('axis', { id: 'u1' }); UIState.deck.u1 = 0; App.render(); }); await T.p.waitForTimeout(400);
  const allIds = await T.p.evaluate(() => Content.axis('u1').slides.map(s => s.id)); const hid = allIds[3], del = allIds[4];
  await T.p.click('[data-act="slides-edit"]'); await T.p.waitForTimeout(300);
  ok('الغلاف بلا أزرار إخفاء أو حذف', await T.p.$eval('.so-row.lock', r => !r.querySelector('[data-so-hide],[data-so-del]')));
  await T.p.click('.so-row[data-i="3"] [data-so-hide]'); await T.p.click('.so-row[data-i="4"] [data-so-del]');
  ok('الصف المحذوف يظهر مشطوبًا قبل الحفظ', await T.p.$eval('.so-row[data-i="4"]', r => r.classList.contains('del')));
  await T.p.click('[data-so-save]'); await T.p.waitForTimeout(300); await T.p.click('[data-ok]'); await T.p.waitForTimeout(800);
  R.adm2 = await T.p.evaluate(() => Content.axis('u1').slides.map(s => [s.id, !!s.hidden]));
  ok('الأدمن يرى الشريحة المخفية بعلامة', R.adm2.some(x => x[0] === hid && x[1]));
  ok('الشريحة المحذوفة اختفت', !R.adm2.some(x => x[0] === del));
  ok('علامة «مخفية» على الشريحة للأدمن', (await T.p.$$('.slide-hid')).length === 1);
  R.trn = await ids(B.p).then(() => B.p.evaluate(() => Content.axis('u1').slides.map(s => s.id)));
  ok('المتدرب لا يرى المخفية ولا المحذوفة', R.trn.indexOf(hid) < 0 && R.trn.indexOf(del) < 0);
  await T.p.click('[data-act="slides-edit"]'); await T.p.waitForTimeout(300);
  await T.p.click('.so-row[data-i="3"] [data-so-hide]'); await T.p.click('[data-so-save]'); await T.p.waitForTimeout(800);
  R.trn2 = await B.p.evaluate(() => Content.axis('u1').slides.map(s => s.id)); ok('إعادة الإظهار تعيدها للمتدرب', R.trn2.indexOf(hid) > -1);
  // رسم شريحة قديمة لا ينتقل إلى شريحة أخرى حملت معرّفها بعد تغيّر المواضع
  R.chartDrift = await T.p.evaluate(() => { const sl = Content.axis('intro').slides.map(s => JSON.parse(JSON.stringify(s))); const c = sl.find(s => s.type === 'careers'); const withChart = sl.find(s => s.type === 'principle' && /من يعمل خلف المتجر/.test(s.title)); c.id = withChart.id; Store.contentAxes.intro = { slides: sl }; const got = Content.axis('intro').slides.find(s => s.type === 'careers').chart; delete Store.contentAxes.intro; return !got; });
  ok('الرسم لا ينتقل إلى شريحة أخرى بسبب تطابق المعرّف', R.chartDrift);
  // تراكب قديم ينقصه شرائح أُضيفت بعد حفظه: تظهر في أماكنها ولا تتكرر المعرّفات
  R.stale = await T.p.evaluate(() => { const full = Content.axis('intro').slides.length; const sl = Content.axis('intro').slides.slice(0, 26).map(s => JSON.parse(JSON.stringify(s))); Store.contentAxes.intro = { slides: sl }; const m = Content.axis('intro').slides; const ids = m.map(s => s.id); const r = { full, got: m.length, dup: ids.length !== new Set(ids).size, cover: m[0].type };
    Store.contentAxes.intro = { slides: sl, slidesSeen: Content.axis('intro').slides.map(s => s.title) }; delete Store.contentAxes.intro; return r; });
  ok('التراكب القديم يستكمل بالشرائح الجديدة', R.stale.got === R.stale.full && !R.stale.dup && R.stale.cover === 'cover');
  await B.p.evaluate(() => { Router.go('axis', { id: 'u1' }); }); await B.p.waitForTimeout(400);
  ok('المتدرب لا يرى زر «تعديل»', !(await B.p.$('[data-act="slides-edit"]')));
  ok('بلا أخطاء صفحة', ![].concat(T.errs, B.errs).length); ok('بلا اتصال حقيقي', !(T.net.real + B.net.real));
  R.fails = fails; console.log(JSON.stringify(R, null, 1)); await browser.close(); process.exit(fails.length ? 1 : 0);
})();
