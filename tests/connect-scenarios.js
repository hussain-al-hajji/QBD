// شاشة الاتصال: عند التأخر تذكر المرحلة العالقة (جلسة الدخول / الاتصال بالخادم / عقدة لا تصل)، وفي الحالة السليمة لا تظهر
// محاكاة Firebase بقواعد الملف الفعلي، دون اتصال حقيقي
const { chromium } = (() => { try { return require('playwright'); } catch (e) { return require('/opt/node22/lib/node_modules/playwright'); } })();
const fs = require('fs'); const path = require('path');
const MOCK = fs.readFileSync(path.join(__dirname, 'fbmock.js'), 'utf8');
const RULES = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'database.rules.json'), 'utf8'));
const U = 'file://' + path.resolve(__dirname, '..', 'index.html');
const fails = []; const ok = (k, v) => { if (!v) fails.push(k); return v; };
(async () => {
  const b = await chromium.launch(); const R = {};
  async function run(label, cfg) {
    const c = await b.newContext(); const p = await c.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await c.route(/firebaseio|identitytoolkit|securetoken|fonts\.|cdnjs|translate/, r => r.abort());
    await c.route(/firebase-app-compat\.js/, r => r.fulfill({ body: MOCK, contentType: 'application/javascript' }));
    await c.route(/firebase-(database|auth|app-check)-compat\.js/, r => r.fulfill({ body: '', contentType: 'application/javascript' }));
    await p.addInitScript(([r, cfg]) => { window.__MOCKCFG = Object.assign({ data: { admins: { adm1: true } }, rules: r, delayFirst: 50 }, cfg); window.__FB_TEST_CONFIG = { apiKey: 'k', authDomain: 't', projectId: 't' }; }, [RULES, cfg]);
    await p.goto(U); await p.waitForTimeout(9500);
    R[label] = await p.evaluate(() => ({ screen: !!document.querySelector('.connect-screen'), btn: !!document.querySelector('.connect-screen button'), diag: (document.querySelector('.cs-diag') || {}).innerText || '' }));
    R[label].errs = errs; await c.close();
  }
  await Promise.all([run('normal', {}), run('auth', { anonDelay: 12000 }), run('offline', { connected: false }), run('node', { silentPaths: ['posts'] })]);
  ok('الحالة السليمة: لا شاشة اتصال', !R.normal.screen && !R.normal.btn);
  ok('جلسة دخول معلقة: يُذكر السبب', R.auth.screen && R.auth.btn && /auth: pending/.test(R.auth.diag) && /جلسة الدخول/.test(R.auth.diag));
  ok('بلا اتصال بالخادم: يُذكر السبب', R.offline.screen && /db: offline/.test(R.offline.diag) && /WebSocket/.test(R.offline.diag));
  ok('عقدة لا تصل: يُسمّى اسمها', R.node.screen && /waiting: posts/.test(R.node.diag));
  ok('بلا أخطاء صفحة', ![].concat(R.normal.errs, R.auth.errs, R.offline.errs, R.node.errs).length);
  R.fails = fails; console.log(JSON.stringify(R, null, 1)); await b.close(); process.exit(fails.length ? 1 : 0);
})();
