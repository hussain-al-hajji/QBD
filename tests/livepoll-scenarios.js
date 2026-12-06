// التصويت الحي داخل شريحة التحدي: خيارات ونسب مباشرة، تحديث في مكانه حتى في ملء الشاشة، ورمز QR يفتح الشريحة نفسها. محاكاة دون اتصال حقيقي
const { chromium } = (() => { try { return require('playwright'); } catch (e) { return require('/opt/node22/lib/node_modules/playwright'); } })();
const fs = require('fs'); const path = require('path');
const MOCK = fs.readFileSync(path.join(__dirname, 'fbmock.js'), 'utf8');
const RULES = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'database.rules.json'), 'utf8'));
const U = 'file://' + path.resolve(__dirname, '..', 'index.html');
// مكتبة QR بديلة صغيرة (الاختبار لا يتصل بالشبكة): ترسم SVG يحمل الرابط المطلوب
const QR_STUB = "window.qrcode = function () { let d = ''; return { addData(x) { d = x; }, make() {}, createSvgTag() { return '<svg data-url=\"' + d.replace(/\"/g, '') + '\" viewBox=\"0 0 10 10\"><rect width=\"10\" height=\"10\"/></svg>'; } }; };";
const fails = []; const ok = (k, v) => { if (!v) fails.push(k); return v; };
const SEED = { users: { u1: { name: 'سارة أحمد', member: 1001, ts: 1 } }, devices: { u1: {} }, secrets: { u1: 'ABCDEF' } };
(async () => {
  const b = await chromium.launch(); const R = {}; const errs = []; let real = 0;
  const ctx = await b.newContext({ viewport: { width: 1280, height: 800 } }); const p = await ctx.newPage();
  p.on('pageerror', e => errs.push(e.message));
  await ctx.route(/firebaseio\.com|identitytoolkit|securetoken/, r => { real++; return r.abort(); });
  await ctx.route(/firebase-app-compat\.js/, r => r.fulfill({ body: MOCK, contentType: 'application/javascript' }));
  await ctx.route(/firebase-(database|auth|app-check)-compat\.js/, r => r.fulfill({ body: '', contentType: 'application/javascript' }));
  await ctx.route(/qrcode-generator/, r => r.fulfill({ body: QR_STUB, contentType: 'application/javascript' }));
  await ctx.route(/fonts\.|translate\.google/, r => r.abort());
  await p.addInitScript(([d, r]) => { window.__MOCKCFG = { data: d, rules: r }; window.__FB_TEST_CONFIG = { apiKey: 'k', authDomain: 't', projectId: 't', databaseURL: 'https://t.firebaseio.com' };
    localStorage.setItem('qbd:ec_me', JSON.stringify({ uid: 'u1', name: 'سارة أحمد', member: 1001, ts: 1, code: 'ABCDEF' })); localStorage.setItem('__mock_auth', JSON.stringify({ uid: 'u1', isAnonymous: true })); }, [SEED, RULES]);
  // رابط الرمز يفتح المحور على الشريحة المطلوبة
  await p.goto(U + '#v=axis&id=u1&s=0'); await p.waitForTimeout(1000);
  R.deepLink = await p.evaluate(() => ({ view: Router.cur.view, id: Router.cur.id, idx: UIState.deck.u1 }));
  ok('رابط الرمز يفتح الشريحة نفسها', R.deepLink.view === 'axis' && R.deepLink.id === 'u1' && R.deepLink.idx === 0);
  const cur = () => p.evaluate(() => { const s = document.querySelector('[data-deck="u1"] .slide.cur'); const pl = s && s.querySelector('.sk-live-poll');
    return pl ? { opts: pl.querySelectorAll('.sk-lp-opt').length, pcts: [...pl.querySelectorAll('.sk-lp-p')].map(x => x.textContent.trim()), mine: !!pl.querySelector('.sk-lp-opt.sel'), foot: pl.querySelector('.sk-lp-foot').textContent.replace(/\s+/g, ' ').trim(), qr: (s.querySelector('.sk-qr svg') || {}).outerHTML || '' } : null; });
  await p.waitForSelector('[data-deck="u1"] .slide.cur .sk-qr svg', { timeout: 5000 }).catch(() => {});
  R.before = await cur();
  ok('خيارات التصويت داخل الشريحة', R.before && R.before.opts === 4);
  ok('المتدرب لا يرى النسب قبل أن يصوّت', R.before && R.before.pcts.length === 0);
  ok('رمز QR يحمل رابط الشريحة نفسها', R.before && /v=axis/.test(R.before.qr) && /id=u1/.test(R.before.qr) && /s=0/.test(R.before.qr));
  // التصويت من داخل الشريحة
  await p.click('[data-deck="u1"] .slide.cur .sk-lp-opt[data-v="2"]'); await p.waitForTimeout(500);
  R.saved = await p.evaluate(() => (((__mock.server.posts || {}).u1opq || {}).u1 || {}).answers);
  ok('الصوت يُحفظ', R.saved && +R.saved[0] === 2);
  R.after = await cur(); ok('بعد التصويت تظهر النسب ويتميز صوته', R.after.pcts.length === 4 && R.after.pcts[2] === '100%' && R.after.mine);
  // أصوات المتدربين الآخرين تصل وتُحدّث النسب في مكانها، حتى في ملء الشاشة
  const vote = (uid, v) => p.evaluate(([uid, v]) => { const s = JSON.parse(JSON.stringify(__mock.server)); s.posts = s.posts || {}; s.posts.u1opq = s.posts.u1opq || {}; s.posts.u1opq[uid] = { answers: [v], name: uid, uid, ts: Date.now() }; __mock.replace(JSON.stringify(s)); }, [uid, v]);
  await p.click('[data-deck="u1"] [data-act="deck-fs"]').catch(() => {}); await p.waitForTimeout(500);
  R.fs = await p.evaluate(() => !!document.fullscreenElement);
  await vote('u2', 0); await vote('u3', 2); await vote('u4', 1); await p.waitForTimeout(500);
  R.live = await cur(); R.fsAfter = await p.evaluate(() => !!document.fullscreenElement);
  ok('النسب تتحدث مباشرة مع الأصوات الجديدة', R.live.pcts.join(',') === '25%,25%,50%,0%' && /4/.test(R.live.foot));
  ok('التحديث لا يخرج من ملء الشاشة', !R.fs || R.fsAfter);
  // الزائر يرى النتائج ولا يصوّت
  const g = await ctx.newPage(); g.on('pageerror', e => errs.push(e.message));
  await g.goto(U + '#v=axis&id=u1&s=0'); await g.waitForTimeout(900); await g.evaluate(() => { Me.setGuest(); App.render(); }); await g.waitForTimeout(400);
  R.guest = await g.evaluate(() => { const s = document.querySelector('[data-deck="u1"] .slide.cur'); return s ? { pcts: s.querySelectorAll('.sk-lp-p').length, disabled: [...s.querySelectorAll('.sk-lp-opt')].every(x => x.disabled) } : null; });
  ok('الزائر يرى النسب والخيارات معطلة', R.guest && R.guest.pcts === 4 && R.guest.disabled);
  ok('بلا أخطاء صفحة', !errs.length); ok('بلا اتصال حقيقي', !real);
  R.errs = errs; R.fails = fails; console.log(JSON.stringify(R, null, 1)); await b.close(); process.exit(fails.length ? 1 : 0);
})();
