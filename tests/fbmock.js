// محاكاة firebase-app-compat + database-compat + auth-compat (تُحقن بدل ملفات المكتبة عبر Playwright route)
// تطبّق قواعد Realtime Database الفعلية (قراءة وكتابة) بمقيّم تعابير، وتحاكي الاتصال البطيء والانقطاع والجلسات.
// التحكم: window.__MOCKCFG قبل التحميل، و window.__mock بعده.
(function () {
  const cfg = Object.assign({ delayFirst: 0, connected: true, data: {}, rejectWrites: false, ackDelay: 30, rules: null, authUsers: {}, googleUser: null }, window.__MOCKCFG || {});
  const clone = v => v == null ? null : JSON.parse(JSON.stringify(v));
  const segs = p => String(p || '').split('/').filter(Boolean);
  const getAt = (t, p) => { let n = t; for (const s of segs(p)) { if (n == null || typeof n !== 'object') return null; n = n[s]; } return n === undefined ? null : n; };
  const prune = o => { if (!o || typeof o !== 'object') return; Object.keys(o).forEach(k => { if (o[k] && typeof o[k] === 'object') { prune(o[k]); if (!Object.keys(o[k]).length) delete o[k]; } }); };
  const setAt = (t, p, v) => { const s = segs(p); if (!s.length) return v == null ? {} : clone(v); let n = t; for (let i = 0; i < s.length - 1; i++) { if (n[s[i]] == null || typeof n[s[i]] !== 'object') n[s[i]] = {}; n = n[s[i]]; } if (v == null) delete n[s[s.length - 1]]; else n[s[s.length - 1]] = clone(v); prune(t); return t; };
  // حالة الخادم مشتركة بين الصفحات عبر localStorage (لمحاكاة زائرين على نفس القاعدة)
  const SKEY = '__mock_server';
  let initial = clone(cfg.data) || {}; try { const s = localStorage.getItem(SKEY); if (s && cfg.shared) initial = JSON.parse(s); const b = sessionStorage.getItem('__mock_server_boot'); if (b) { initial = JSON.parse(b); sessionStorage.removeItem('__mock_server_boot'); } } catch (e) {}
  // تمارين بالصيغ التي لم تعد في المحتوى الافتراضي (اختيار من متعدد، صح وخطأ، إكمال الفراغ، مقارنة، نصي) تُضاف كما يضيفها المدرب،
  // حتى تبقى الاختبارات تغطي هذه الصيغ. المصدر: tests/fixtures/legacy-ex.json. تعطيلها: __MOCKCFG.noLegacy = true
  const LEGACY_EX = {"a1e1": {"id": "a1e1", "title": "أين يبيع هذا المشروع؟", "icon": "🧭", "mode": "individual", "format": "mcq", "steps": [], "items": [{"q": "مخبز منزلي جديد يبيع يوميًا داخل الدوحة ولا يملك فريقًا تقنيًا. ما البداية الأنسب؟", "options": ["متجر Magento مخصص", "متجر على Etsy", "سوق Amazon عالمي", "تطبيق توصيل محلي مع قناة واتساب للطلبات"], "answer": 3}, {"q": "مورد مستلزمات فنادق يحتاج أسعارًا مختلفة لكل عميل وفواتير آجلة. ما أهم ما يبحث عنه في المنصة؟", "options": ["عدد كبير من القوالب المجانية", "تكامل مع تيك توك", "قوالب تصميم كثيرة", "دعم خصائص البيع للشركات (B2B)"], "answer": 3}, {"q": "حرفية تصنع إكسسوارات يدوية وتريد الوصول لعملاء خارج الخليج. أي سوق يناسب طبيعة منتجاتها أكثر؟", "options": ["Etsy", "منصة حجوزات", "تطبيق توصيل محلي", "سوق للأجهزة الإلكترونية"], "answer": 0}, {"q": "مركز استشارات يبيع جلسات بالمواعيد. ما الخاصية الحاسمة؟", "options": ["سلة شراء متعددة المنتجات", "بيع بالجملة", "تخزين في مستودعات السوق", "نظام حجز مواعيد مع دفع مقدم"], "answer": 3}, {"q": "علامة عطور ناشئة تريد اختبار الطلب في السعودية والإمارات قبل فتح فروع. ما الخطوة الأنسب؟", "options": ["إيقاف متجرها الخاص", "فتح مستودع في كل دولة فورًا", "البيع عبر البريد الإلكتروني فقط", "اختبار البيع عبر سوق إلكتروني إقليمي مثل Noon"], "answer": 3}, {"q": "متجر ملابس لديه فرع فعلي ويريد البيع أونلاين دون أن يبيع قطعة غير متوفرة. ما الذي يحتاجه أولًا؟", "options": ["قالبًا جديدًا", "مزامنة المخزون بين المتجر الفعلي والإلكتروني (POS)", "خصمًا دائمًا", "مزيدًا من الإعلانات"], "answer": 1}, {"q": "مشروع لديه مطور ويحتاج مرونة كاملة في التصميم والتكاملات مع ميزانية تشغيل محدودة للترخيص. أي نوع منصة يناسبه أكثر؟", "options": ["قناة اجتماعية فقط", "سوق إلكتروني فقط", "منصة حجوزات جاهزة", "منصة مفتوحة المصدر مثل WooCommerce"], "answer": 3}, {"q": "صاحب مشروع بلا خبرة تقنية يريد إطلاق متجر خلال أسبوعين. ما الأنسب؟", "options": ["Magento مخصص", "منصة مفتوحة المصدر بلا مطور", "منصة جاهزة (SaaS) مثل Shopify أو منصة إقليمية", "تطوير منصة من الصفر"], "answer": 2}, {"q": "ما أكبر خطر على مشروع يبيع 100% من مبيعاته عبر سوق إلكتروني واحد؟", "options": ["ارتفاع تكلفة التصميم", "تغيّر سياسات السوق أو إيقاف الحساب يوقف المبيعات كلها", "بطء الموقع", "صعوبة إضافة الصور"], "answer": 1}, {"q": "مشروع ينجح في البيع عبر إنستغرام لكن الطلبات أصبحت كثيرة وتضيع في الرسائل. ما الخطوة المنطقية التالية؟", "options": ["إضافة متجر أو نظام طلبات يربط القناة بعملية منظمة", "إغلاق حساب إنستغرام", "رفع الأسعار", "الرد على الرسائل بشكل أسرع فقط"], "answer": 0}], "scenario": "<p>ستقرأ عشرة مواقف لمشاريع صغيرة ومتوسطة في قطر. اختر لكل مشروع المسار أو المنصة الأنسب لمرحلته الحالية.</p>", "principle": "المنصة المناسبة تُشتق من نموذج العمل والعميل والمرحلة.", "hint": "<p>اسأل نفسك في كل موقف: ما الخاصية التي لا يعمل هذا المشروع بدونها؟</p>", "why": "يدرّبك على ربط الخيار التقني بسؤال تجاري واضح.", "axis": "u1", "ts": 1}, "a1e2": {"id": "a1e2", "title": "صح أم خطأ: حقائق المنصات", "icon": "⚖️", "mode": "individual", "format": "truefalse", "steps": [], "items": [{"q": "المنصة مفتوحة المصدر مجانية بالكامل ولا تحتاج أي مصاريف تشغيل.", "answer": false}, {"q": "في المنصة الجاهزة (SaaS) يتولى المزود الاستضافة والتحديثات الأمنية.", "answer": true}, {"q": "العميل الذي يشتري منك عبر سوق إلكتروني يصبح عميلك بالكامل وتملك كل بياناته.", "answer": false}, {"q": "السوق الإلكتروني يمنح وصولًا سريعًا لمشترين يبحثون عن المنتج مقابل عمولة وقواعد.", "answer": true}, {"q": "كل المنصات العالمية تتكامل تلقائيًا مع كل بوابات الدفع المحلية في قطر.", "answer": false}, {"q": "نموذج البيع للشركات (B2B) قد يحتاج أسعارًا مختلفة لكل عميل وطلبات بالجملة.", "answer": true}, {"q": "من الأفضل دائمًا الإطلاق على كل القنوات والأسواق في يوم واحد.", "answer": false}, {"q": "التكلفة الحقيقية للمنصة تشمل التطبيقات ورسوم المعاملات والتصميم والوقت، لا الاشتراك فقط.", "answer": true}, {"q": "البيع عبر واتساب وإنستغرام قد يكون بداية جيدة لكنه يحتاج نظامًا خلفيًا مع زيادة الطلبات.", "answer": true}, {"q": "شهرة المنصة كافية وحدها لضمان نجاح المتجر.", "answer": false}], "principle": "فهم طبيعة كل نوع من المنصات يمنع قرارات مكلفة يصعب التراجع عنها.", "hint": "<p>انتبه للكلمات المطلقة مثل «دائمًا» و«مجانًا» و«لا يحتاج».</p>", "why": "يصحّح التصورات الشائعة قبل الدخول في معايير الاختيار.", "axis": "u1", "ts": 1}, "a1e3": {"id": "a1e3", "title": "خريطة قنوات مشروعك", "icon": "🗺️", "mode": "individual", "format": "text", "steps": ["حدد نموذج عملك: تجزئة، خدمات، B2B، أو هجين.", "حدد عميلك الأول: من هو؟ وأين يشتري عادة؟", "اختر قناتين فقط للبداية مع سبب لكل منهما."], "scenario": "<p>فكّر في مشروعك الحالي أو مشروع تنوي إطلاقه. إن لم يكن لديك مشروع، اختر مشروعًا تعرفه جيدًا في السوق المحلي.</p>", "principle": "المشاريع الناجحة غالبًا تجمع قناة تمنحها الوصول وقناة تمنحها التحكم والعلاقة.", "task": "<p>اكتب: (1) نموذج عملك وعميلك الأول، (2) القناة الأولى التي ستمنحك الوصول ولماذا، (3) القناة الثانية التي ستمنحك التحكم والعلاقة ولماذا، (4) قناة واحدة ستؤجلها ولماذا.</p>", "why": "يحول الخريطة العامة إلى قرار شخصي قابل للتنفيذ في مشروعك.", "model": "<p>مثال من مجال مختلف: مدرب لياقة شخصي: عميله موظفون مشغولون يستخدمون إنستغرام. قناة الوصول: إنستغرام بمحتوى قصير. قناة التحكم: صفحة حجز ودفع مقدم باسمه. يؤجل: الأسواق الإلكترونية لأنها لا تناسب بيع الجلسات. طبّق الفكرة نفسها على مشروعك.</p>", "axis": "u1", "ts": 1}, "a1e4": {"id": "a1e4", "title": "أكمل الفراغ: مفردات المنصات", "icon": "🧩", "mode": "group", "format": "fillblank", "steps": [], "items": [{"text": "المنصة التي تدفع لها اشتراكًا ويتولى مزودها الاستضافة تسمى منصة ___.", "answer": "جاهزة"}, {"text": "السوق الإلكتروني يأخذ ___ من كل عملية بيع.", "answer": "عمولة"}, {"text": "WooCommerce مثال على منصة ___ المصدر.", "answer": "مفتوحة"}, {"text": "في السوق الإلكتروني يكون العميل عميل ___ لا عميلك بالكامل.", "answer": "السوق"}, {"text": "البيع للشركات يُختصر بالرمز ___.", "answer": "B2B"}, {"text": "المتجر الخاص يمنحك ___ في التجربة والبيانات.", "answer": "التحكم"}, {"text": "التكلفة ___ تشمل الاشتراك والتطبيقات والرسوم والوقت.", "answer": "الإجمالية"}, {"text": "النموذج الذي يجمع متجرًا فعليًا وإلكترونيًا يسمى ___.", "answer": "الهجين"}, {"text": "ربط المخزون بين المتجر الفعلي والإلكتروني يحتاج نظام نقطة ___.", "answer": "بيع"}, {"text": "البيع عبر إنستغرام وواتساب يوفر بداية ___ لكنه صعب التوسع.", "answer": "سريعة"}], "principle": "اللغة المشتركة تسهّل نقاش القرار داخل الفريق ومع المطورين والمزودين.", "hint": "<p>كل كلمة تُستخدم مرة واحدة. اضغط الكلمة ثم الفراغ، واضغط فراغًا ممتلئًا لإفراغه.</p>", "why": "يثبّت المصطلحات الأساسية للمحور بطريقة جماعية.", "axis": "u1", "ts": 1}, "a2e3": {"id": "a2e3", "title": "أي العبارتين أدق؟", "icon": "🔍", "mode": "group", "format": "comparePairs", "steps": [], "items": [{"a": "نختار المنصة الأرخص اشتراكًا لأنها الأوفر.", "b": "نقارن التكلفة الإجمالية للتشغيل خلال سنة قبل الحكم.", "answer": "b"}, {"a": "نصمم التصنيفات بناءً على طريقة بحث العميل.", "b": "نصمم التصنيفات بناءً على ترتيب رفوف المخزن.", "answer": "a"}, {"a": "نمنح كل خيار منتج رمزًا فريدًا (SKU).", "b": "نكتفي باسم المنتج لأنه واضح للجميع.", "answer": "a"}, {"a": "نؤجل أدوات التحليل حتى تزيد المبيعات.", "b": "نربط أدوات التحليل قبل الإطلاق.", "answer": "b"}, {"a": "نقيّم المنصة على حجمنا المتوقع بعد سنتين.", "b": "نقيّم المنصة على حجمنا الحالي فقط.", "answer": "a"}, {"a": "نطلق المتجر بعد إتمام طلب تجريبي كامل.", "b": "نطلق المتجر ثم نختبر الدفع مع أول عميل.", "answer": "a"}, {"a": "نختار المنصة التي يستخدمها أكبر منافس لنا.", "b": "نختار المنصة التي تطابق خصائص نموذج عملنا.", "answer": "b"}, {"a": "نركّب التطبيقات التي تحل مشكلة قائمة فقط.", "b": "نركّب كل تطبيق مفيد قد نحتاجه مستقبلًا.", "answer": "a"}, {"a": "نغيّر روابط المنتجات كلما حدّثنا أسماءها.", "b": "نحافظ على روابط منتجات ثابتة وواضحة.", "answer": "b"}, {"a": "نعرض سياسات الشحن والاسترجاع قبل الدفع.", "b": "نرسل السياسات للعميل بعد إتمام الطلب.", "answer": "a"}], "principle": "التمييز بين الممارسة الصحيحة والشائعة الخاطئة يبني حكمًا مهنيًا سريعًا.", "hint": "<p>في كل زوج اختاروا العبارة التي تعبّر عن الممارسة الأصح لنمو المتجر.</p>", "why": "يحفّز النقاش داخل المجموعة حول تفاصيل الإعداد والاختيار.", "axis": "u1", "ts": 1}};
  if (!cfg.noLegacy) { initial.added = Object.assign({}, initial.added); initial.added.ex = Object.assign({}, LEGACY_EX, initial.added.ex || {}); }
  const M = window.__mock = { server: initial, pending: [], writes: [], attempts: [], denied: [], deniedReads: [], loaded: false, connected: cfg.connected, rejectWrites: cfg.rejectWrites, listeners: [], connListeners: [], authUser: null };
  const persistServer = () => { if (cfg.shared) try { localStorage.setItem(SKEY, JSON.stringify(M.server)); } catch (e) {} };
  function applyOp(t, op) { if (op.kind === 'set') return setAt(t, op.path, op.value); if (op.kind === 'update') { Object.keys(op.value).forEach(k => { t = setAt(t, (op.path ? op.path + '/' : '') + k, op.value[k]); }); } return t; }
  const view = () => { let t = clone(M.server) || {}; M.pending.forEach(op => { t = applyOp(t, op); }); return t; };

  // ---------- مقيّم القواعد ----------
  if (!String.prototype.beginsWith) Object.defineProperty(String.prototype, 'beginsWith', { value: function (x) { return this.startsWith(x); } });
  if (!String.prototype.matches) Object.defineProperty(String.prototype, 'matches', { value: function (re) { return re.test(String(this)); } });
  function Snap(tree, path) { this._t = tree; this._p = segs(path).join('/'); }
  Snap.prototype.val = function () { return clone(getAt(this._t, this._p)); };
  Snap.prototype.exists = function () { return getAt(this._t, this._p) != null; };
  Snap.prototype.child = function (p) { return new Snap(this._t, this._p + '/' + p); };
  Snap.prototype.hasChild = function (k) { return this.child(k).exists(); };
  Snap.prototype.isNumber = function () { return typeof getAt(this._t, this._p) === 'number'; };
  Snap.prototype.isString = function () { return typeof getAt(this._t, this._p) === 'string'; };
  Snap.prototype.isBoolean = function () { return typeof getAt(this._t, this._p) === 'boolean'; };
  Snap.prototype.hasChildren = function (ks) { const v = getAt(this._t, this._p); if (!v || typeof v !== 'object') return false; return ks ? ks.every(k => v[k] != null) : Object.keys(v).length > 0; };
  function evalRule(expr, vars, ctx) {
    if (expr === true || expr === 'true') return true; if (expr == null || expr === false || expr === 'false') return false;
    const names = Object.keys(vars); try { return !!(new Function('auth', 'root', 'data', 'newData', ...names, 'return (' + expr + ');'))(ctx.auth, ctx.root, ctx.data, ctx.newData, ...names.map(n => vars[n])); } catch (e) { return false; }
  }
  function walk(path, kind, oldT, newT) {
    if (!cfg.rules) return true;
    const s = segs(path); let node = cfg.rules.rules; const vars = {}; const auth = M.authUser ? { uid: M.authUser.uid } : null;
    const at = i => { const p = s.slice(0, i).join('/'); return { auth, root: new Snap(oldT, ''), data: new Snap(oldT, p), newData: new Snap(newT || oldT, p) }; };
    if (node && evalRule(node[kind], vars, at(0))) return true;
    for (let i = 0; i < s.length; i++) {
      if (!node) return false; let next = node[s[i]];
      if (next === undefined) { const w = Object.keys(node).find(k => k.charAt(0) === '$'); if (!w) return false; vars[w] = s[i]; next = node[w]; }
      node = next; if (node && evalRule(node[kind], vars, at(i + 1))) return true;
    }
    return false;
  }
  // .validate: تُقيَّم على كل عقدة مكتوبة (وأسلافها وما تحتها) طالما البيانات الجديدة موجودة فيها
  function validate(path, oldT, newT) {
    if (!cfg.rules) return true; const s = segs(path); let node = cfg.rules.rules; const vars = {}; const auth = M.authUser ? { uid: M.authUser.uid } : null;
    const ctx = p => ({ auth, root: new Snap(oldT, ''), data: new Snap(oldT, p), newData: new Snap(newT, p) });
    const check = (n, p, v) => { if (!n || n['.validate'] === undefined) return true; if (getAt(newT, p) == null) return true; return evalRule(n['.validate'], v, ctx(p)); };
    for (let i = 0; i < s.length; i++) { if (!check(node, s.slice(0, i).join('/'), vars)) return false; let next = node && node[s[i]]; if (next === undefined && node) { const w = Object.keys(node).find(k => k.charAt(0) === '$'); if (!w) return true; vars[w] = s[i]; next = node[w]; } node = next; if (!node) return true; }
    const down = (n, p, v) => { if (!check(n, p, v)) return false; const val = getAt(newT, p); if (!val || typeof val !== 'object') return true; return Object.keys(val).every(k => { let c = n[k]; const vv = Object.assign({}, v); if (c === undefined) { const w = Object.keys(n).find(x => x.charAt(0) === '$'); if (!w) return true; vv[w] = k; c = n[w]; } return !c || down(c, p ? p + '/' + k : k, vv); }); };
    return down(node, s.join('/'), vars);
  }
  function allowed(op) { const oldT = M.server; const newT = applyOp(clone(M.server) || {}, op); const paths = op.kind === 'update' ? Object.keys(op.value).map(k => (op.path ? op.path + '/' : '') + k) : [op.path]; return paths.every(p => walk(p, '.write', oldT, newT)) && paths.every(p => validate(p, oldT, newT)); }
  M.explain = (kind, path, value) => { const op = { kind, path, value }; const oldT = M.server; const newT = applyOp(clone(M.server) || {}, op); const paths = kind === 'update' ? Object.keys(value).map(k => (path ? path + '/' : '') + k) : [path]; return paths.map(p => ({ p, write: walk(p, '.write', oldT, newT), validate: validate(p, oldT, newT) })); };
  const canRead = path => walk(path, '.read', M.server, null);

  function fire() { if (!M.loaded) return; const v = view(); M.listeners.forEach(l => { if ((cfg.silentPaths || []).indexOf(l.path) > -1) return; /* عقدة لا تصل (اختبار) */ if (!canRead(l.path)) { if (!l.denied) { l.denied = true; M.deniedReads.push(l.path); if (l.err) l.err(Object.assign(new Error('permission_denied'), { code: 'PERMISSION_DENIED' })); } return; } l.denied = false; try { l.cb(snap(getAt(v, l.path), l.path)); } catch (e) { console.error(e); } }); }
  function fireConn() { M.connListeners.forEach(cb => cb(snap(M.connected && M.loaded))); }
  const snap = (v, path) => ({ val: () => clone(v), key: segs(path).pop() || null });
  function flush() {
    if (!M.connected || !M.loaded) return;
    const ops = M.pending.slice(); M.pending = [];
    ops.forEach(op => setTimeout(() => {
      if (M.rejectWrites || !allowed(op)) { M.denied.push(op.path + (op.kind === 'update' ? ' {' + Object.keys(op.value).join(',') + '}' : '')); fire(); op.reject(Object.assign(new Error('PERMISSION_DENIED: Permission denied'), { code: 'PERMISSION_DENIED' })); return; }
      M.server = applyOp(M.server, op); persistServer(); if (window.__srvPush) try { window.__srvPush(JSON.stringify(M.server)); } catch (e) {} M.writes.push({ kind: op.kind, path: op.path || '(root)', keys: op.kind === 'update' ? Object.keys(op.value) : null, t: Date.now() }); fire(); op.resolve();
    }, cfg.ackDelay));
  }
  function queue(kind, path, value) { return new Promise((resolve, reject) => { const op = { kind, path, value: clone(value), resolve, reject }; M.attempts.push({ kind, path: path || '(root)', t: Date.now() }); M.pending.push(op); fire(); flush(); }); }
  M.replace = json => { M.server = JSON.parse(json) || {}; fire(); };
  M.load = () => { M.loaded = true; fireConn(); fire(); flush(); };
  M.onDisc = [];
  // انقطاع العميل كما يراه الخادم: تُنفَّذ عمليات onDisconnect المسجلة ثم تُنسى
  M.serverDrop = () => { const ops = M.onDisc; M.onDisc = []; ops.forEach(op => { M.server = applyOp(M.server, op); }); persistServer(); if (window.__srvPush) try { window.__srvPush(JSON.stringify(M.server)); } catch (e) {} fire(); };
  M.setConnected = c => { if (!c && M.connected) M.serverDrop(); M.connected = c; fireConn(); if (c && !M.loaded) M.load(); else if (c) flush(); };
  setTimeout(() => { if (M.connected) M.load(); }, cfg.delayFirst);
  window.addEventListener('storage', e => { if (e.key === SKEY && cfg.shared) { try { M.server = JSON.parse(e.newValue || '{}'); } catch (er) {} fire(); } });
  function ref(path) {
    path = segs(path).join('/');
    return {
      key: segs(path).pop() || null,
      on(ev, cb, err) { if (path === '.info/connected') { M.connListeners.push(cb); cb(snap(M.connected && M.loaded)); return cb; } if (path === '.info/serverTimeOffset') { cb(snap(0)); return cb; } const l = { path, cb, err }; M.listeners.push(l); if (M.loaded) fire(); return cb; },
      off(ev, cb) { M.listeners = M.listeners.filter(l => !(l.path === path && (!cb || l.cb === cb))); M.connListeners = M.connListeners.filter(x => x !== cb); },
      once() { return new Promise((res, rej) => { const tick = () => { if (M.loaded && M.connected) { if (!canRead(path)) { M.deniedReads.push(path); return rej(Object.assign(new Error('permission_denied'), { code: 'PERMISSION_DENIED' })); } res(snap(getAt(view(), path), path)); } else setTimeout(tick, 50); }; tick(); }); },
      set(v) { return queue('set', path, v); },
      update(o) { return queue('update', path, o); },
      remove() { return queue('set', path, null); },
      push() { return ref(path + '/p' + Math.random().toString(36).slice(2, 10)); },
      // onDisconnect: تُسجَّل العملية الآن (بعد فحص القواعد) وتُنفَّذ على الخادم عند انقطاع العميل
      onDisconnect() { const reg = (kind, v) => { const op = { kind, path, value: clone(v) }; if (cfg.rules && !allowed(op)) { M.denied.push('onDisconnect:' + path); return Promise.reject(Object.assign(new Error('PERMISSION_DENIED'), { code: 'PERMISSION_DENIED' })); } M.onDisc = M.onDisc.filter(o => o.path !== path); M.onDisc.push(op); return Promise.resolve(); };
        return { remove: () => reg('set', null), set: v => reg('set', v), cancel: () => { M.onDisc = M.onDisc.filter(o => o.path !== path); return Promise.resolve(); } }; },
      transaction(fn) { return new Promise((res, rej) => { const run = () => { if (!(M.loaded && M.connected)) return setTimeout(run, 50); const cur = getAt(view(), path); const nv = fn(clone(cur)); if (nv === undefined) return res({ committed: false, snapshot: snap(cur, path) }); queue('set', path, nv).then(() => res({ committed: true, snapshot: snap(nv, path) }), rej); }; run(); }); }
    };
  }
  // ---------- محاكاة Firebase Authentication (تُحفظ الجلسة عبر إعادة التحميل مثل المكتبة الحقيقية) ----------
  const AKEY = '__mock_auth';
  try { const a = localStorage.getItem(AKEY); if (a) M.authUser = JSON.parse(a); } catch (e) {}
  const authCbs = [];
  const setUser = u => { M.authUser = u; try { if (u) localStorage.setItem(AKEY, JSON.stringify(u)); else localStorage.removeItem(AKEY); } catch (e) {} authCbs.forEach(cb => cb(u)); fire(); };
  const auth = {
    onAuthStateChanged(cb) { authCbs.push(cb); setTimeout(() => cb(M.authUser), 10); return () => {}; },
    signInAnonymously() { if (cfg.noAnonymous) return Promise.reject(Object.assign(new Error('op'), { code: 'auth/operation-not-allowed' })); const u = { uid: 'anon' + Math.random().toString(36).slice(2, 12), isAnonymous: true }; setTimeout(() => setUser(u), cfg.anonDelay || 5); return cfg.anonDelay ? new Promise(r => setTimeout(() => r({ user: u }), cfg.anonDelay)) : Promise.resolve({ user: u }); },
    signInWithEmailAndPassword(email, pass) { const u = (cfg.authUsers || {})[email]; if (!u || u.pass !== pass) return Promise.reject(Object.assign(new Error('bad'), { code: 'auth/invalid-credential' })); const x = { uid: u.uid, email, isAnonymous: false }; setUser(x); return Promise.resolve({ user: x }); },
    signOut() { setUser(null); return Promise.resolve(); },
    sendPasswordResetEmail() { return Promise.resolve(); },
    signInWithPopup() { const g = cfg.googleUser; if (!g) return Promise.reject(Object.assign(new Error('closed'), { code: 'auth/popup-closed-by-user' })); const x = { uid: g.uid, email: g.email, isAnonymous: false }; setUser(x); return Promise.resolve({ user: x }); },
    signInWithRedirect() { return Promise.resolve(); }
  };
  function GoogleAuthProvider() { this.setCustomParameters = () => {}; }
  const authFn = () => auth; authFn.GoogleAuthProvider = GoogleAuthProvider;
  // App Check: يُسجَّل المفتاح المفعَّل للتحقق منه في الاختبار
  function ReCaptchaV3Provider(k) { this.key = k; }
  const appCheckFn = () => ({ activate(p) { M.appCheck = p && p.key ? p.key : p; } }); appCheckFn.ReCaptchaV3Provider = ReCaptchaV3Provider;
  window.firebase = { initializeApp() { return {}; }, database() { return { ref: p => ref(p || '') }; }, auth: authFn, appCheck: appCheckFn };
})();
