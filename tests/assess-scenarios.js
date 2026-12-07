// القبلي والبعدي بالأسئلة نفسها وبالترتيب نفسه (أسئلة وخيارات) لكل متدرب، ويختلف الترتيب بين متدرب وآخر؛ والإجابات تُحفظ بفهرس السؤال الأصلي
// محاكاة Firebase بقواعد الملف الفعلي، دون اتصال حقيقي
const { chromium } = (() => { try { return require('playwright'); } catch (e) { return require('/opt/node22/lib/node_modules/playwright'); } })();
const fs = require('fs'); const path = require('path');
const MOCK = fs.readFileSync(path.join(__dirname, 'fbmock.js'), 'utf8');
const RULES = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'database.rules.json'), 'utf8'));
const U = 'file://' + path.resolve(__dirname, '..', 'index.html');
const fails = []; const ok = (k, v) => { if (!v) fails.push(k); return v; };
const seed = () => ({ admins: { adm1: true }, users: { u1: { name: 'سارة', member: 1, ts: 1 }, u2: { name: 'علي', member: 2, ts: 1 } }, secrets: { u1: 'ABCDEF', u2: 'GHJKLM' }, settings: { assess: { pre: 'open', post: 'open' } } });
(async () => {
  const b = await chromium.launch(); const R = {}; const allErrs = [];
  async function trainee(uid, name, code) {
    const c = await b.newContext(); const p = await c.newPage(); p.on('pageerror', e => allErrs.push(e.message));
    await c.route(/firebaseio|identitytoolkit|securetoken|fonts\.|cdnjs|translate/, r => r.abort());
    await c.route(/firebase-app-compat\.js/, r => r.fulfill({ body: MOCK, contentType: 'application/javascript' }));
    await c.route(/firebase-(database|auth|app-check)-compat\.js/, r => r.fulfill({ body: '', contentType: 'application/javascript' }));
    const me = { uid, name, member: 1, ts: 1, code };
    await p.addInitScript(([d, r, me]) => { window.__MOCKCFG = { data: d, rules: r, delayFirst: 60 }; window.__FB_TEST_CONFIG = { apiKey: 'k', authDomain: 't', projectId: 't' }; localStorage.setItem('qbd:ec_me', JSON.stringify(me)); localStorage.setItem('__mock_auth', JSON.stringify({ uid: me.uid, isAnonymous: true })); }, [seed(), RULES, me]);
    await p.goto(U + '#/home'); await p.waitForTimeout(900);
    const page = async ph => { await p.evaluate(ph => { UIState.draft = {}; Router.go('assess', { id: ph }); }, ph); await p.waitForTimeout(300);
      return p.evaluate(() => [...document.querySelectorAll('.q-card')].map(q => ({ q: q.querySelector('.qt span:last-child').textContent.trim(), opts: [...q.querySelectorAll('.opt')].map(o => o.textContent.replace(/\s+/g, ' ').trim()) }))); };
    const pre = await page('pre'), post = await page('post');
    const note = await p.evaluate(() => /نفسها التي أجبت عنها/.test(document.getElementById('app').innerText));
    const qr = await p.evaluate(() => { const o = {}; const read = ph => { UIState.draft = {}; Router.go('assess', { id: ph }); return new Promise(r => setTimeout(() => { const b = document.querySelector('.ex-qr .sk-qr'); r(b ? b.getAttribute('data-qr') : null); }, 250)); }; return read('pre').then(x => { o.pre = x; return read('post'); }).then(x => { o.post = x; return o; }); });
    await c.close(); return { pre, post, note, qr };
  }
  const a = await trainee('u1', 'سارة', 'ABCDEF'), b2 = await trainee('u2', 'علي', 'GHJKLM');
  ok('باركود في صفحة القبلي يفتحها مباشرة', !!(a.qr.pre && /v=assess/.test(a.qr.pre) && /id=pre/.test(a.qr.pre)));
  ok('باركود في صفحة البعدي يفتحها مباشرة', !!(a.qr.post && /v=assess/.test(a.qr.post) && /id=post/.test(a.qr.post)));
  R.counts = { pre: a.pre.length, post: a.post.length };
  ok('عشرة أسئلة في كل اختبار', a.pre.length === 10 && a.post.length === 10);
  ok('القبلي والبعدي: الأسئلة نفسها بالترتيب نفسه', JSON.stringify(a.pre.map(x => x.q)) === JSON.stringify(a.post.map(x => x.q)));
  ok('وترتيب الخيارات نفسه في كل سؤال', JSON.stringify(a.pre.map(x => x.opts)) === JSON.stringify(a.post.map(x => x.opts)));
  ok('المتدرب الثاني أيضًا متطابق', JSON.stringify(b2.pre) === JSON.stringify(b2.post));
  ok('وترتيب المتدربين يختلف بينهما (يبقى الخلط لكل متدرب)', JSON.stringify(a.pre.map(x => x.q)) !== JSON.stringify(b2.pre.map(x => x.q)));
  ok('مجموعة الأسئلة نفسها عند المتدربين', JSON.stringify(a.pre.map(x => x.q).sort()) === JSON.stringify(b2.pre.map(x => x.q).sort()));
  R.note = a.note; ok('تنويه في البعدي للمتدرب', a.note);
  ok('بلا أخطاء صفحة', !allErrs.length);
  R.errs = allErrs; R.fails = fails; console.log(JSON.stringify(R, null, 1)); await b.close(); process.exit(fails.length ? 1 : 0);
})();
