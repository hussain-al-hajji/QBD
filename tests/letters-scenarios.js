// لعبة حروف وألوف: اللوحة والتسجيل والعدّاد وحفظ النتيجة على محاكاة Firebase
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
  await go(T.p, 'ex', 'l1'); await T.p.waitForTimeout(700);
  R.cells = await T.p.$$eval('.lt-c', c => c.length); ok('اللوحة تعرض 28 حرفًا', R.cells === 28);
  R.letters = await T.p.$$eval('.lt-c b', c => c.map(x => x.textContent).join(''));
  ok('الحروف بالترتيب المطلوب', R.letters === 'أبتثجحخدذرزسشصضطظعغفقكلمنهـوي');
  R.bank = await T.p.evaluate(() => { const b = Content.ex('l1').letters; return { n: b.letters.length, hard: b.letters.filter(x => x.lvl === 'hard').length, four: b.letters.every(x => x.opts.length === 4), first: b.letters.every(x => x.opts[0].replace(/^ال/, '')[0] === x.l[0]) }; });
  ok('28 سؤالًا بأربعة خيارات والجواب يبدأ بحرفه', R.bank.n === 28 && R.bank.four && R.bank.first); ok('أربعة عشر سؤالًا صعبًا', R.bank.hard === 14);
  // سؤال صحيح لحرف سهل
  await T.p.click('.lt-c[data-v="أ"]'); await T.p.waitForTimeout(250);
  ok('تظهر لوحة السؤال والعدّاد', !!(await T.p.$('.lt-panel.q')) && !!(await T.p.$('[data-lt-timer]')));
  const correctIdx = await T.p.evaluate(() => { const q = Content.ex('l1').letters.letters.find(x => x.l === 'أ'); return q.opts.map((o, i) => i).filter(i => i === 0)[0]; });
  await T.p.click('.lt-o[data-v="' + correctIdx + '"]'); await T.p.waitForTimeout(250);
  R.s1 = await T.p.evaluate(() => { const s = Sims.state(Content.ex('l1')); return { sa: s.sa, sb: s.sb, cell: s.cells['أ'] }; });
  ok('الإجابة الصحيحة تضيف عشر نقاط وتلوّن الحرف', R.s1.sa === 10 && R.s1.cell === 'a');
  await T.p.click('[data-lt="next"]'); await T.p.waitForTimeout(200);
  // إجابة خاطئة لحرف صعب (ث): ناقص 10
  await T.p.click('.lt-c[data-v="ث"]'); await T.p.waitForTimeout(200);
  await T.p.click('.lt-o[data-v="1"]'); await T.p.waitForTimeout(250);
  R.s2 = await T.p.evaluate(() => { const s = Sims.state(Content.ex('l1')); return { sa: s.sa, sb: s.sb, cell: s.cells['ث'] }; });
  ok('الخطأ في الصعب يخصم عشر نقاط من الفريق الثاني', R.s2.sb === -10 && R.s2.cell === 'x');
  await T.p.click('[data-lt="next"]'); await T.p.waitForTimeout(200);
  // الحرف الذهبي (ج): عشر نقاط وجائزة خمس عشرة
  await T.p.click('.lt-c[data-v="ج"]'); await T.p.waitForTimeout(200); await T.p.click('.lt-o[data-v="0"]'); await T.p.waitForTimeout(250);
  R.s3 = await T.p.evaluate(() => { const s = Sims.state(Content.ex('l1')); return { sa: s.sa, sb: s.sb }; });
  R.s3b = await T.p.evaluate(() => { const q = Content.ex('l1').letters.letters.find(x => x.l === 'ج'); const o = (function () { let seed = 11; for (const ch of q.l + q.q) seed = (seed * 31 + ch.charCodeAt(0)) % 1000003; const idx = q.opts.map((_, i) => i); for (let i = idx.length - 1; i > 0; i--) { seed = (seed * 9301 + 49297) % 233280; const j = Math.floor(seed / 233280 * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; } return idx; })(); return { o }; });
  ok('الحرف الذهبي يضيف جائزة خمس عشرة إلى عشر نقاط', R.s3.sa === 35);
  // حفظ النتيجة
  await T.p.evaluate(() => Sims.save('l1')); await T.p.waitForTimeout(700);
  R.saved = await S(T.p, 'posts/l1'); ok('حُفظت النتيجة في القاعدة التجريبية', !!R.saved && Object.keys(R.saved).length > 0);
  // أوامر الذكاء الاصطناعي: زر نسخ ورمز QR في كل شريحة أمر، وصفحة تفتح من الرمز
  R.prompts = await T.p.evaluate(() => { const a = Content.axis('a13'); const o = []; a.slides.forEach((s, i) => { const p = slidePrompt(s); if (!p) return; const html = renderSlide(s, a, i, a.slides.length, false); o.push({ id: s.id, copy: /data-act="lab-copy"/.test(html), qr: /data-qr="[^"]*v=prompt/.test(html), raw: /sk-lb-raw/.test(html) }); }); return o; });
  ok('خمس عشرة شريحة أمر على الأقل', R.prompts.length >= 15); ok('كل شريحة أمر فيها زر نسخ ورمز QR', R.prompts.every(x => x.copy && x.qr && x.raw));
  const pid = R.prompts[0].id; await T.p.evaluate(id => Router.go('prompt', { id, axis: 'a13' }), pid); await T.p.waitForTimeout(500);
  R.page = await T.p.evaluate(() => ({ pre: (document.querySelector('.sk-lb-pr pre') || {}).textContent || '', btn: !!document.querySelector('[data-act="lab-copy"]') }));
  ok('صفحة الأمر تعرض النص وزر النسخ', R.page.pre.length > 40 && R.page.btn);
  ok('بلا أخطاء صفحة', !T.errs.length); ok('بلا اتصال حقيقي', !T.net.real);
  R.fails = fails; console.log(JSON.stringify(R, null, 1)); await browser.close(); process.exit(fails.length ? 1 : 0);
})();
