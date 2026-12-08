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
  await ctx.route(/translate\.google/, r => r.abort());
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
  await T.p.evaluate(() => {
    const A = Content.assess(); const ans = f => A.items.map((it, i) => f(i) ? it.answer : (+it.answer + 1) % 4);
    const mk = (n, f) => ({ done: true, ts: Date.now(), name: n, answers: ans(f) });
    Store.assess = { pre: { u1: mk('سارة أحمد', i => i < 3), u2: mk('علي حسن', i => i < 5) }, post: { u1: mk('سارة أحمد', i => i < 8), u3: mk('منى سالم', i => i < 9) } };
  });
  const dl = T.p.waitForEvent('download', { timeout: 60000 }).catch(() => null);
  await T.p.evaluate(() => buildAssessPdf()); const d = await dl;
  R.file = d ? d.suggestedFilename() : null; ok('تنزيل ملف PDF', !!d);
  if (d) { const pth = process.env.OUT || '/tmp/as.pdf'; await d.saveAs(pth); R.size = fs.statSync(pth).size; ok('الملف غير فارغ', R.size > 5000); }
  R.err = await T.p.evaluate(() => (document.querySelector('.toast') || {}).innerText || '');
  ok('بلا أخطاء صفحة', !T.errs.length);
  R.fails = fails; console.log(JSON.stringify(R, null, 1)); await browser.close(); process.exit(fails.length ? 1 : 0);
})();
