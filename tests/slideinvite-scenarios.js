// دعوة المدرب إلى الشريحة الحالية: الزر للمدرب فقط، وينقل المتدرب المسجل فورًا، ولا تنقل دعوة قديمة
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
  await T.p.evaluate(() => { Router.go('axis', { id: 'u1' }); UIState.deck.u1 = 5; App.render(); }); await T.p.waitForTimeout(500);
  ok('زر «دعوة» يظهر للمدرب في الشريحة', !!(await T.p.$('.deck-invite')));
  await B.p.evaluate(() => { Router.go('axis', { id: 'u1' }); }); await B.p.waitForTimeout(400);
  ok('المتدرب لا يرى زر الدعوة', !(await B.p.$('.deck-invite')));
  await B.p.evaluate(() => { Router.go('home'); }); await B.p.waitForTimeout(300);
  await T.p.click('.deck-invite'); await T.p.waitForTimeout(1500);
  R.b = await B.p.evaluate(() => ({ view: Router.cur.view, id: Router.cur.id, idx: UIState.deck.u1 }));
  ok('المتدرب نُقل فورًا إلى المحور والشريحة نفسها', R.b.view === 'axis' && R.b.id === 'u1' && R.b.idx === 5);
  R.inv = await S(T.p, 'invite'); ok('الدعوة محفوظة بمعرّف الشريحة', !!R.inv && /^slide:u1:5$/.test(R.inv.ex));
  // ملء الشاشة: الزر داخل العنصر الذي يُعرض ملء الشاشة
  R.fs = await T.p.evaluate(() => { const d = document.querySelector('[data-deck="u1"]'); return !!d.querySelector('.deck-viewport .deck-invite'); }); ok('الزر داخل مشغّل الشرائح فيبقى ظاهرًا في ملء الشاشة', R.fs);
  // دعوة قديمة لا تنقل أحدًا
  await B.p.evaluate(() => { Router.go('home'); }); await T.p.evaluate(() => DB.set('invite', { id: 'old1', ex: 'slide:u1:3', title: 'قديمة', ts: DB.now() - 600000 }, { quiet: true })); await B.p.waitForTimeout(1200);
  R.b2 = await B.p.evaluate(() => Router.cur.view); ok('الدعوة القديمة لا تنقل المتدرب', R.b2 === 'home');
  ok('بلا أخطاء صفحة', ![].concat(T.errs, B.errs).length); ok('بلا اتصال حقيقي', !(T.net.real + B.net.real));
  R.fails = fails; console.log(JSON.stringify(R, null, 1)); await browser.close(); process.exit(fails.length ? 1 : 0);
})();
