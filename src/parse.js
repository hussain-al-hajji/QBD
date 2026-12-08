// يحوّل ملفات المحتوى النصية (src/content/*.txt) إلى كائن JSON واحد يُضمَّن في الصفحة.
'use strict';
const fs = require('fs');
const path = require('path');

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// نص عادي متعدد الأسطر ← HTML (أسطر تبدأ بـ "- " أو "• " تصبح قائمة نقطية)
function toHtml(txt) {
  if (!txt) return '';
  const lines = String(txt).split('\n').map(l => l.trim()).filter(Boolean);
  let out = '', inList = false;
  for (const l of lines) {
    const m = l.match(/^[-•]\s+(.*)$/);
    if (m) { if (!inList) { out += '<ul>'; inList = true; } out += '<li>' + esc(m[1]) + '</li>'; }
    else { if (inList) { out += '</ul>'; inList = false; } out += '<p>' + esc(l) + '</p>'; }
  }
  if (inList) out += '</ul>';
  return out;
}

function parseChart(v) {
  const parts = v.split('|').map(s => s.trim());
  return { kind: parts[0], items: parts.slice(1) };
}

const RICH_SLIDE = ['text', 'rule', 'intro'];
const RICH_EX = ['scenario', 'task', 'hint', 'model'];

function parseFile(txt, data) {
  const lines = txt.split('\n');
  let cur = null, curType = null, lastKey = null, axis = null;
  const flushKey = () => {};
  for (let raw of lines) {
    const line = raw.replace(/\s+$/, '');
    if (!line.trim()) continue;
    let m;
    if ((m = line.match(/^=== AXIS (\S+)/))) {
      axis = { id: m[1], slides: [], exercises: [], highlights: [] };
      data.axes.push(axis); cur = axis; curType = 'axis'; lastKey = null; continue;
    }
    if ((m = line.match(/^=== ACTIVITY (\S+)/))) {
      cur = { id: m[1], kind: 'activity', format: 'text', steps: [] };
      data.activities.push(cur); curType = 'ex'; lastKey = null; continue;
    }
    if ((m = line.match(/^=== SURVEY (\S+)/))) {
      cur = { id: m[1], kind: 'survey', format: 'text', mode: 'individual', steps: [] };
      data.survey = cur; curType = 'ex'; lastKey = null; continue;
    }
    if ((m = line.match(/^=== STORY (\S+)/))) {
      cur = { id: m[1], numbers: [], lessons: [], sources: [] }; data.stories.push(cur); curType = 'story'; lastKey = null; continue;
    }
    if (line.match(/^=== ASSESSMENT/)) {
      cur = { items: [], steps: [] }; data.assessment = cur; curType = 'ex'; lastKey = null; continue;
    }
    if (line.match(/^=== LAB/)) {
      cur = { stages: [] }; data.lab = cur; curType = 'lab'; lastKey = null; continue;
    }
    if ((m = line.match(/^--- (\w+) \| (.*)$/))) {
      cur = { type: m[1], title: m[2].trim(), points: [], items: [] };
      axis.slides.push(cur); curType = 'slide'; lastKey = null; continue;
    }
    if ((m = line.match(/^\+\+\+ EX (\S+) \| (.*?) \| (.*?) \| (\w+) \| (\w+)/))) {
      cur = { id: m[1], title: m[2].trim(), icon: m[3].trim(), mode: m[4], format: m[5], steps: [], items: [] };
      axis.exercises.push(cur); curType = 'ex'; lastKey = null; continue;
    }
    if ((m = line.match(/^-\s+(.*)$/))) {
      const val = m[1].trim();
      if (curType === 'story') { if (lastKey && Array.isArray(cur[lastKey])) cur[lastKey].push(val); continue; }
      if (curType === 'axis') cur.highlights.push(val);
      else if (curType === 'slide') {
        if (cur.type === 'examples' || cur.type === 'mistakes' || cur.type === 'tools') cur.items.push(val.replace(/\s*::\s*/, '::'));
        else if (['hook', 'myth', 'scenario', 'numbers', 'framework', 'checklist', 'versus', 'journey', 'decide', 'careers', 'ideas', 'sector', 'problem', 'lesson', 'gtool', 'part', 'lab', 'chat'].indexOf(cur.type) > -1) cur.items.push(val.replace(/\s*::\s*/g, ' :: '));
        else cur.points.push(val);
      } else if (curType === 'ex') {
        if (lastKey === 'steps') cur.steps.push(val);
        else if (lastKey) cur[lastKey] = (cur[lastKey] ? cur[lastKey] + '\n' : '') + '- ' + val;
      }
      continue;
    }
    if ((m = line.match(/^(\w+):\s?(.*)$/))) {
      const k = m[1], v = m[2].trim();
      if (curType === 'ex' && k === 'q') {
        const p = v.split('||').map(s => s.trim());
        let answer = 0; const options = p.slice(1).map((o, i) => { if (o.startsWith('*')) { answer = i; return o.slice(1).trim(); } return o; });
        cur.items.push({ q: p[0], options, answer }); continue;
      }
      if (curType === 'ex' && k === 'rate') { (cur.rates = cur.rates || []).push(v); continue; }
      if (curType === 'ex' && k === 'tf') { const p = v.split('||').map(s => s.trim()); cur.items.push({ q: p[0], answer: p[1] === 'صح' }); continue; }
      if (curType === 'ex' && k === 'fb') { const p = v.split('||').map(s => s.trim()); cur.items.push({ text: p[0], answer: p[1] }); continue; }
      if (curType === 'ex' && k === 'cp') { const p = v.split('||').map(s => s.trim()); cur.items.push({ a: p[0], b: p[1], answer: p[2] }); continue; }
      if (curType === 'lab' && k === 'stage') { const p = v.split('|').map(s => s.trim()); cur.stages.push({ icon: p[0], title: p[1], task: p[2] }); continue; }
      if (k === 'chart') { cur.chart = parseChart(v); lastKey = null; continue; }
      if (k === 'highlights' || k === 'steps' || (curType === 'story' && ['numbers', 'lessons', 'sources'].indexOf(k) > -1)) { lastKey = k; continue; }
      cur[k] = v; lastKey = k; continue;
    }
    // سطر متابعة
    if (lastKey && cur) cur[lastKey] = (cur[lastKey] || '') + '\n' + line.trim();
  }
}

// خلط الخيارات بترتيب ثابت (بذرة من معرّف التمرين ورقم السؤال) حتى لا تتركز الإجابة الصحيحة في موضع واحد
function shuffleOpts(e) {
  (e.items || []).forEach((it, qi) => {
    if (!it.options) return;
    let seed = 7; for (const ch of String(e.id || 'assess') + ':' + qi) seed = (seed * 31 + ch.charCodeAt(0)) % 1000003;
    const rnd = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
    const idx = it.options.map((_, i) => i);
    for (let i = idx.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; }
    const correct = it.options[it.answer];
    it.options = idx.map(i => it.options[i]); it.answer = it.options.indexOf(correct);
  });
}
function finalize(data) {
  const exFix = e => {
    for (const k of RICH_EX) if (e[k] != null) e[k] = toHtml(e[k]);
    if (e.principle) e.principle = e.principle.trim();
    if (e.why) e.why = e.why.trim();
    if (!e.items || !e.items.length) delete e.items; else shuffleOpts(e);
    if (!e.steps || !e.steps.length) e.steps = [];
  };
  data.axes.forEach((a, ai) => {
    a.unit = +a.unit; a.color = +a.color; if (a.day) a.day = +a.day; a.desc = toHtml(a.desc);
    a.slides.forEach((s, i) => {
      s.id = a.id + 's' + (i + 1);
      for (const k of RICH_SLIDE) if (s[k] != null) s[k] = toHtml(s[k]);
      if (s.sources) s.sources = String(s.sources).split(' | ').map(x => x.split(' :: ')).filter(p => /^https?:\/\//.test((p[1] || '').trim())).map(p => ({ l: p[0].trim(), u: p[1].trim() }));
      if (!s.points.length) delete s.points;
      if (!s.items.length) delete s.items;
    });
    a.exercises.forEach(e => { e.axis = a.id; exFix(e); });
  });
  data.activities.forEach(e => { e.mode = e.mode || 'individual'; exFix(e); });
  if (data.survey) exFix(data.survey);
  data.stories.forEach(st => {
    st.story = toHtml(st.story); st.color = +st.color || 0;
    st.numbers = st.numbers.map(x => { const i = x.indexOf('::'); return { v: x.slice(0, i).trim(), l: x.slice(i + 2).trim() }; });
    st.sources = st.sources.map(x => { const i = x.lastIndexOf(' :: '); return { label: x.slice(0, i).trim(), url: x.slice(i + 4).trim() }; });
  });
  if (data.lab) { data.lab.intro = toHtml(data.lab.intro); data.lab.minutes = 4; }
  if (data.assessment) { delete data.assessment.steps; data.assessment.id = 'assess'; shuffleOpts(data.assessment); }
  return data;
}

// ملف دليل المدرب: أهداف ومنهجية وجدول اليومين ومخرجات المحاور + ملاحظة لكل شريحة
function parseNotes(txt, data) {
  const guide = { objectives: [], methodology: [], days: [[], []], outcomes: {} }; const notes = {}; let sec = null, key = null;
  txt.split('\n').forEach(raw => {
    const line = raw.trim(); if (!line) return; let m;
    if (line === '=== GUIDE') { sec = 'g'; return; } if (line === '=== NOTES') { sec = 'n'; return; }
    if (sec === 'n' && (m = line.match(/^(\w+):\s*(.*)$/))) { notes[m[1]] = m[2]; return; }
    if (sec === 'g') {
      if ((m = line.match(/^(objectives|methodology|day1|day2|outcomes):$/))) { key = m[1]; return; }
      if ((m = line.match(/^-\s+(.*)$/))) {
        const v = m[1];
        if (key === 'day1' || key === 'day2') { const p = v.split('|').map(x => x.trim()); guide.days[key === 'day1' ? 0 : 1].push({ t: p[0], min: +p[1] || 0, act: p[2] || '', note: p[3] || '' }); }
        else if (key === 'outcomes') { const i = v.indexOf('::'); guide.outcomes[v.slice(0, i).trim()] = v.slice(i + 2).trim(); }
        else if (key) guide[key].push(v);
      }
    }
  });
  data.axes.forEach(a => { a.slides.forEach(sl => { if (notes[sl.id]) sl.note = notes[sl.id]; }); if (guide.outcomes[a.id]) a.outcome = guide.outcomes[a.id]; });
  delete guide.outcomes; data.guide = guide;
}


// ---- شريحتا الافتتاح لكل محور (تحدٍّ ثم تمهيد) + سؤال التحدي الحي ----
// المصدر: src/content/openers.json. تُحقن في بداية المحور، وتبقى معرّفات الشرائح القديمة كما كانت
// (a1s1 ...) لأنها تُثبَّت قبل الإدراج. معرّفات الجديدة: <المحور>op و<المحور>tz والسؤال <المحور>opq.
const TEASER_STYLES = ['quote', 'poster', 'ladder', 'twocol', 'spectrum', 'chart', 'whynow'];                 // الأنماط المنفذة في العرض (تُوسَّع مع كل دفعة)
const FORBIDDEN = [[/—/, 'شرطة طويلة'], [/–/, 'شرطة متوسطة'], [/[←-⇿]/, 'سهم'], [/\.\.\.|…/, 'نقاط الحذف'], [/\*\*/, 'نجمتان'],
  [/(^|[^ء-ي])(ليس|ليست|ليسوا|لا|لم|لن|ما)(?![ء-ي])[^.!؟?؛\n]{1,120}?(?<![ء-ي])(بل|وإنما|إنما|ولكن|لكن)(?![ء-ي])/, 'نمط التضاد'],
  [/(^|[^ء-ي])(?:وليس|وليست|وليسوا)(?![ء-ي])/, 'وليس كذا'],
  [/في عالم اليوم|لا شك أن|من الجدير بالذكر|يجدر بنا|ثورة|سحري|غير مسبوق|يغير قواعد اللعبة/, 'مقدمة فارغة أو مبالغة'],
  [/\d\s*%|٪|دراسة(?!\s+(?:ال)?جدوى)|استطلاع|تقرير/, 'إحصاء أو دراسة']];
function flat(o, out) { out = out || []; if (typeof o === 'string') out.push(o); else if (o && typeof o === 'object') Object.keys(o).forEach(k => flat(o[k], out)); return out; }
function injectOpeners(data, dir) {
  const fp = path.join(dir, 'openers.json');
  if (!fs.existsSync(fp)) throw new Error('openers: الملف src/content/openers.json غير موجود');
  const op = JSON.parse(fs.readFileSync(fp, 'utf8'));
  const partial = !!op._partial; const errs = [];
  const seen = new Set(); data.axes.forEach(a => a.slides.forEach(s => seen.add(s.id)));
  let prev = null;
  data.axes.forEach(a => {
    const o = op[a.id];
    const why = m => errs.push('المحور ' + a.id + ': ' + m);
    if (!o) { if (!partial) why('لا يوجد له مدخل في openers.json'); prev = null; return; }
    const c = o.challenge, t = o.teaser, q = c && c.live;
    if (!c || !c.title || !c.text || !c.task || !c.note || !q) { why('التحدي ناقص (title وtext وtask وnote وlive مطلوبة)'); return; }
    if (!t || !t.tag || !t.title || !t.style || !t.note) { why('التمهيد ناقص (tag وtitle وstyle وnote مطلوبة)'); return; }
    if (TEASER_STYLES.indexOf(t.style) < 0) why('نمط التمهيد غير منفذ: ' + t.style);
    if (t.ex || t.live) why('التمهيد لا يحمل سؤالًا حيًا');
    if (q.format === 'mcq' && !(q.q && q.options && q.options.length >= 2)) why('سؤال التصويت يحتاج q وoptions');
    if (q.format === 'text' && !q.task) why('السؤال النصي يحتاج task');
    if (['mcq', 'text'].indexOf(q.format) < 0) why('نوع السؤال الحي يجب أن يكون mcq أو text');
    if (t.style === 'chart' && !t.chart) why('نمط chart يحتاج حقل chart');
    if (t.style === 'poster' && !t.big) why('نمط poster يحتاج big');
    if (t.style === 'quote' && !t.text) why('نمط quote يحتاج text');
    if ((t.style === 'ladder' && !(t.items && t.items.length >= 3)) || (t.style === 'twocol' && !(t.items && t.items.length >= 3)) || (t.style === 'spectrum' && !(t.items && t.items.length >= 3)) || (t.style === 'whynow' && !(t.items && t.items.length >= 3))) why('نمط ' + t.style + ' يحتاج items (3 على الأقل)');
    const layout = t.style + (t.chart ? ':' + t.chart.split('|')[0].trim() : '');
    if (prev && prev === layout) why('تخطيط التمهيد يتكرر مع المحور السابق: ' + layout);
    prev = layout;
    FORBIDDEN.forEach(([rx, name]) => flat(o).forEach(str => { if (rx.test(str)) why(name + ' في: «' + str.slice(0, 50) + '»'); }));
    const ids = [a.id + 'op', a.id + 'tz'];
    ids.forEach(i => { if (seen.has(i)) why('معرّف مكرر ' + i); seen.add(i); });
    // تثبيت معرّفات الشرائح القديمة قبل الإدراج
    a.slides.forEach((s, i) => { s.id = s.id || a.id + 's' + (i + 1); });
    const ex = { id: a.id + 'opq', title: q.title || 'سؤال التحدي', icon: q.icon || '🗳️', mode: 'individual', format: q.format, steps: [], axis: a.id };
    if (q.format === 'mcq') ex.items = [{ q: q.q, options: q.options.slice(), answer: 0 }]; else ex.task = toHtml(q.task);
    const slide = {
      id: ids[0], type: 'challenge', title: c.title, text: toHtml(c.text), task: toHtml(c.task), ex: ex.id, note: c.note, points: [], items: []
    };
    if (c.rule) slide.rule = toHtml(c.rule);
    if (c.hideCase) slide.hideCase = true; // الموقف يُحفظ للمدرب ولا يُعرض على الشريحة
    const tz = { id: ids[1], type: 'teaser', title: t.title, tag: t.tag, style: t.style, note: t.note, points: [], items: [] };
    ['text', 'rule'].forEach(k => { if (t[k]) tz[k] = toHtml(t[k]); });
    ['who', 'big', 'label'].forEach(k => { if (t[k]) tz[k] = t[k]; });
    if (t.items) tz.items = t.items.slice(); if (t.chart) tz.chart = parseChart(t.chart);
    delete slide.points; delete slide.items; delete tz.points; if (!tz.items.length) delete tz.items;
    const lead = [];
    if (o.ask) { // سؤال تفكير يسبق التحدي مباشرة بعد الغلاف
      const k = o.ask; if (!k.title || !k.note) why('سؤال التفكير يحتاج title وnote');
      const aid = a.id + 'aq'; if (seen.has(aid)) why('معرّف مكرر ' + aid); seen.add(aid);
      lead.push({ id: aid, type: 'ask', title: k.title, kicker: k.kicker || 'سؤال للتفكير', text: toHtml(k.text || ''), note: k.note, points: [], items: [] });
    }
    a.slides.unshift(...lead, slide, tz); a.exercises.unshift(ex);
  });
  if (errs.length) throw new Error('openers: ' + errs.length + ' مشكلة\n - ' + errs.join('\n - '));
}

// ---- غلاف كل وحدة: الشريحة الأولى، من بيانات المحور نفسها (العنوان والنبذة وأبرز المحتوى) ----
function injectCovers(data) {
  data.axes.forEach(a => {
    if (a.slides.some(s => s.type === 'cover')) return;
    const brief = String(a.desc || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    const list = (a.highlights || []).slice(0, 5);
    const label = a.unit === 0 ? 'مقدمة تمهيدية' : 'الوحدة ' + a.unit;
    const dur = String(a.duration || '').trim();
    const cv = { id: a.id + 'cv', type: 'cover', title: a.title, intro: brief, items: list, kicker: label, day: a.day || 0, time: dur, points: [] };
    cv.note = 'افتتح الوحدة بعنوانها: اقرأ النبذة ثم المحاور الرئيسية بسرعة، وقل للقاعة ما الذي سيخرجون به.' + (a.outcome ? ' مخرج الوحدة: ' + a.outcome : '');
    delete cv.points; a.slides.unshift(cv);
  });
}

// ---- منع التكرار: رسم يعيد نقاط الشريحة نفسها يُستبدل بشكل يحمل النقاط كاملة مرة واحدة ----
const SHAPE_OF = { steps: 'path', flow: 'path', vflow: 'path', journey: 'path', timeline: 'path', cycle: 'cycle', hub: 'hub', funnel: 'funnel', pyramid: 'funnel', equation: 'eq' };
const normW = s => String(s || '').replace(/<[^>]+>/g, ' ').replace(/[ً-ْ]/g, '').replace(/[أإآ]/g, 'ا').split(/[^ء-يa-zA-Z0-9]+/).filter(w => w.length >= 3).map(w => w.replace(/^(وال|بال|فال|ال|و)/, ''));
function chartRepeats(s) {
  const body = new Set(normW([s.intro, s.text, s.rule].concat(s.points || []).join(' ')));
  const labels = s.chart.items.filter(x => !/^\s*=/.test(x)).map(x => String(x).split('::')[0].split(';')[0]);
  const hit = labels.filter(l => { const w = normW(l); return w.length && w.filter(x => body.has(x)).length / w.length >= 0.5; }).length;
  return labels.length && hit / labels.length >= 0.5;
}
function shapeSlides(data) {
  data.axes.forEach(a => a.slides.forEach(s => {
    if (s.type !== 'principle' || !s.chart || !s.points || s.points.length < 2 || !chartRepeats(s)) return;
    if (s.points.filter(p => /^.{2,70}?\s*[:：]\s*\S/.test(p)).length < s.points.length / 2) return; // نقاط بلا عناوين: الرسم يضيف معنى مختلفًا
    const k = s.chart.kind; s.shape = SHAPE_OF[k] || 'tiles';
    const meta = {};
    if (k === 'hub') meta.center = String(s.chart.items[0] || '').replace(/^\s*[^؀-ۿa-zA-Z0-9]+\s*/, '');
    if (k === 'equation') { const r = s.chart.items.find(x => /^\s*=/.test(x)); if (r) meta.result = r.replace(/^\s*=\s*/, ''); }
    if (Object.keys(meta).length) s.shapeMeta = meta;
    delete s.chart;
  }));
}

// بنوك الأسئلة لألعاب مثل «حروف وألوف»: الحقل bank يشير إلى ملف JSON في src/content ويُرفق به التمرين
function attachBanks(data, dir) {
  const all = data.activities.concat(...data.axes.map(a => a.exercises));
  all.forEach(e => {
    if (!e.bank) return;
    const fp = path.join(dir, String(e.bank).trim() + '.json');
    if (!fs.existsSync(fp)) throw new Error('بنك الأسئلة غير موجود: ' + e.bank);
    const b = JSON.parse(fs.readFileSync(fp, 'utf8'));
    if (e.sim === 'letters') {
      const L = (b.letters || []).map(x => x.l);
      if (L.length !== 28 || new Set(L).size !== 28) throw new Error('بنك حروف وألوف يحتاج 28 حرفًا بلا تكرار: ' + e.bank);
      (b.letters || []).forEach(x => { if (!x.opts || x.opts.length !== 4) throw new Error('كل سؤال في بنك حروف وألوف يحتاج أربعة خيارات: ' + x.l); });
    }
    e.letters = b;
  });
}

function parseAll(dir) {
  const data = { axes: [], activities: [], survey: null, lab: null, assessment: null, stories: [] };
  for (const f of ['stories.txt', 'intro.txt', 'u1.txt', 'u2.txt', 'u3.txt', 'u4.txt', 'u5.txt', 'u6.txt', 'extra.txt']) parseFile(fs.readFileSync(path.join(dir, f), 'utf8'), data);
  finalize(data);
  if (fs.existsSync(path.join(dir, 'notes.txt'))) parseNotes(fs.readFileSync(path.join(dir, 'notes.txt'), 'utf8'), data);
  injectOpeners(data, dir);
  injectCovers(data);
  shapeSlides(data);
  attachBanks(data, dir);
  return data;
}

module.exports = { parseAll };
if (require.main === module) {
  const d = parseAll(path.join(__dirname, 'content'));
  const exCount = d.axes.reduce((n, a) => n + a.exercises.length, 0);
  const slCount = d.axes.reduce((n, a) => n + a.slides.length, 0);
  console.log('assessment', d.assessment && d.assessment.items.length, 'axes', d.axes.length, 'slides', slCount, 'exercises', exCount, 'activities', d.activities.length, 'lab stages', d.lab.stages.length);
  const fmt = {}; d.axes.forEach(a => a.exercises.forEach(e => { fmt[e.format + '/' + e.mode] = (fmt[e.format + '/' + e.mode] || 0) + 1; }));
  console.log(fmt);
  const charts = {}; d.axes.forEach(a => a.slides.forEach(s => { if (s.chart) charts[s.chart.kind] = (charts[s.chart.kind] || 0) + 1; }));
  console.log(charts);
  // تحقق من سلامة التمارين التفاعلية
  d.axes.forEach(a => a.exercises.forEach(e => {
    if (e.format !== 'text' && !(e.items && e.items.length)) console.log('NO ITEMS', e.id);
    if (e.format === 'fillblank' && e.mode !== 'group') console.log('MODE', e.id);
    if (e.format === 'comparePairs' && e.mode !== 'group') console.log('MODE', e.id);
    if ((e.format === 'mcq' || e.format === 'truefalse') && e.mode !== 'individual') console.log('MODE', e.id);
    if (e.format !== 'text' && e.items && e.items.length < 10) console.log('LESS THAN 10', e.id, e.items.length);
    if (e.format === 'fillblank') { const ans = e.items.map(i => i.answer); if (new Set(ans).size !== ans.length) console.log('DUP BANK', e.id, ans); e.items.forEach(i => { if (!/___/.test(i.text)) console.log('NO BLANK', e.id, i.text); }); }
  }));
}
