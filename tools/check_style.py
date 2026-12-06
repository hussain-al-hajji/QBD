#!/usr/bin/env python3
"""فاحص أسلوب النصوص العربية (أداة داخلية، لا تُنشر للمستخدمين).

الاستخدام:
  python3 tools/check_style.py                 # يفحص مسارات المشروع الافتراضية
  python3 tools/check_style.py src/content/u1.txt README.md
  python3 tools/check_style.py --type A,B      # أنواع محددة
  python3 tools/check_style.py --summary       # الملخص فقط

الأنواع:
  A نمط التضاد (عالي)   B رموز (عالي)   C أسلوب الجملة (متوسط)
  D محتوى يحتاج تحققًا بشريًا (عالي، لا يُحذف آليًا)   E بنية (منخفض، تقرير فقط)

رمز الخروج: 1 عند وجود نتائج عالية الخطورة، وإلا 0.
"""
import argparse
import os
import re
import sys
from collections import Counter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

DEFAULT_PATHS = ['README.md', 'CLAUDE.md', 'src/content', 'src/js', 'src/build.js']
SCAN_EXT = {'.txt', '.md', '.js', '.yml', '.yaml'}
EXCLUDE_NAMES = {'index.html', 'package-lock.json', 'database.rules.json'}
EXCLUDE_DIRS = {'node_modules', '.git', 'dist', 'build', 'vendor', 'tests', 'tools'}

# ------------------------------------------------------------ القوائم (عدّلها هنا)
# تُطبَّق على نسخة مُطبَّعة: بلا تشكيل، وكل أشكال الألف تصبح «ا».
AR = 'ء-ي'
NEG = r'(?:ليس|ليست|ليسوا|لا|لم|لن|ما)'
PIVOT = r'(?:بل|وانما|انما|ولكن|لكن)'
B = r'(?<![' + AR + r'])'   # لا يسبقه حرف عربي
A_ = r'(?![' + AR + r'])'   # لا يليه حرف عربي
CONTRAST_SPAN = 120

PATTERNS = {
    ('A', 'high', 'تضاد بـ بل/لكن'): re.compile(
        B + NEG + A_ + r'[^.!؟?؛\n]{1,%d}?' % CONTRAST_SPAN + B + PIVOT + A_),
    ('A', 'high', 'وليس كذا'): re.compile(B + r'وليس' + A_),
    ('A', 'high', 'ختام قصير لا X'): re.compile(r'[،,] لا [^\s.!؟?]+(?: [^\s.!؟?]+){0,5}[.!؟?]?\s*$'),
    ('A', 'review', 'نفي ثم إثبات العكس بلا بل (راجع يدويًا)'): re.compile(
        B + r'(?:ليس|ليست|ليسوا)' + A_ + r'[^.!؟?؛\n]{1,60}?[،,] ' + B + r'(?:هو|هي|هم|انه|انها)' + A_),
    ('C', 'medium', 'افتتاحية فارغة'): re.compile(
        r'في عالم اليوم|في عصرنا|في عصر |لا شك ان|من الجدير بالذكر|يجدر بنا|في الختام يمكن القول|في ظل التطور'),
    ('C', 'medium', 'مبالغة'): re.compile(
        B + r'(?:ثوره|ثوري|سحري|سحريه|غير مسبوق|يغير قواعد اللعبه|رحله ملهمه|نسيج|لوحه فنيه)' + A_),
    ('C', 'medium', 'إطلاق بلا دليل'): re.compile(B + r'(?:دائما|الجميع|لا احد|كل شيء)' + A_),
    ('C', 'medium', 'خاتمة بلاغية'): re.compile(r'وهكذا (?:نرى|ندرك)|خلاصه القول|وفي النهايه'),
    ('D', 'high', 'نسبة مئوية'): re.compile(r'\d+(?:[.,]\d+)?\s*(?:%|٪|بالمئه|في المئه)'),
    ('D', 'high', 'سنة/تاريخ'): re.compile(r'(?<!\d)(?:19|20)\d{2}(?!\d)'),
    ('D', 'high', 'ذكر دراسة/تقرير'): re.compile(
        B + r'(?:دراسه|دراسات|استطلاع|تقرير|احصائيه|احصائيات|وفقا ل|بحسب|استنادا الى)' + A_),
    ('D', 'high', 'مبلغ بالمليون/المليار'): re.compile(r'\d[\d.,]*\s*(?:مليون|مليار|الف دولار|الف ريال)'),
}

SYMBOLS = [
    ('شرطة طويلة', '—'),
    ('شرطة متوسطة', '–'),
    ('سهم', '[←-⇿⟰-⟿⤀-⥿]'),
    ('نجمتان **', r'\*\*'),
    ('علامة حذف', '…'),
]
ELLIPSIS_DOTS = re.compile(r'\.\.\.(?![A-Za-z_$(\[{])')   # يستثني عامل الانتشار في الشيفرة
EMOJI = re.compile('[\U0001F300-\U0001FAFF☀-➿⭐✅❌]')
EMOJI_LIMIT = 2   # عدد الإيموجي في السطر الواحد الذي يُعد كثيرًا
# ---------------------------------------------------------------------------

NEVER = re.compile('(?<![\u0621-\u064A])[أا]بد[\u064B]?ا(?![\u0621-\u064A])')
ARABIC = re.compile('[؀-ۿ]')
DIACRITICS = re.compile('[ً-ْـٰ]')
ALEF = str.maketrans({'أ': 'ا', 'إ': 'ا', 'آ': 'ا'})


def norm(s):
    """تطبيع للمطابقة: حذف التشكيل وتوحيد أشكال الألف، مع خريطة مواضع إلى النص الأصلي."""
    out, pos = [], []
    for i, ch in enumerate(s):
        if DIACRITICS.match(ch):
            continue
        out.append(ch.translate(ALEF)); pos.append(i)
    return ''.join(out), pos


def excerpt(line, pos, width=80):
    a = max(0, pos - width // 3)
    return line[a:a + width].replace('​', '').strip()


def reader_lines(path, text):
    ext = os.path.splitext(path)[1]
    in_block = False
    for i, line in enumerate(text.split('\n'), 1):
        if not ARABIC.search(line) or 'style-ok' in line:
            continue   # style-ok: علامة تجاهل لسطر يذكر النمط الممنوع نفسه
        s = line.strip()
        if ext == '.js':
            if in_block:
                if '*/' in s:
                    in_block = False
                continue
            if s.startswith('/*'):
                if '*/' not in s:
                    in_block = True
                continue
            if s.startswith('//') or s.startswith('*'):
                continue
            line = re.sub(r'\s//\s[^\'"`]*$', '', line)
        yield i, line


def first_words(s, k=2):
    return ' '.join(re.sub(r'^[\s\-*#>+|0-9.]+', '', norm(s)[0]).split()[:k])


def structure(path, text):
    out = []
    if os.path.splitext(path)[1] not in ('.txt', '.md'):
        return out
    rows = list(enumerate(text.split('\n'), 1))
    run, last = 0, None
    for i, l in rows:
        if not l.strip() or not ARABIC.search(l):
            run, last = 0, None
            continue
        fw = first_words(l)
        if fw and fw == last:
            run += 1
            if run == 2:
                out.append((path, i, 'E', 'low', 'ثلاثة أسطر متتالية تبدأ بالكلمتين نفسيهما', excerpt(l, 0)))
        else:
            run = 0
        last = fw
    bullets = 0
    for i, l in rows:
        if re.match(r'\s*(?:[-*•]|\d+[.)])\s', l):
            bullets += 1
            if bullets == 8:
                out.append((path, i, 'E', 'low', 'قائمة نقطية طويلة (8 بنود فأكثر)', excerpt(l, 0)))
        else:
            bullets = 0
    return out


def scan_file(path, text):
    found = []
    for no, line in reader_lines(path, text):
        n, pos = norm(line)
        for (typ, sev, mark), rx in PATTERNS.items():
            m = rx.search(n)
            if m:
                found.append((path, no, typ, sev, mark, excerpt(line, pos[m.start()] if m.start() < len(pos) else 0)))
        m = NEVER.search(line)   # «أبدًا» تُفحص على النص الأصلي حتى لا تختلط بالفعل «ابدأ»
        if m:
            found.append((path, no, 'C', 'medium', 'إطلاق بلا دليل', excerpt(line, m.start())))
        for mark, rx in SYMBOLS:
            if rx == r'\*\*' and path.endswith('.md'):
                continue   # الخط العريض في ماركداون صياغة مشروعة
            m = re.search(rx, line)
            if m:
                found.append((path, no, 'B', 'high', mark, excerpt(line, m.start())))
        m = ELLIPSIS_DOTS.search(line)
        if m:
            found.append((path, no, 'B', 'high', 'ثلاث نقاط', excerpt(line, m.start())))
        emo = EMOJI.findall(line)
        if len(emo) >= EMOJI_LIMIT:
            found.append((path, no, 'B', 'medium', 'إيموجي كثيرة (%d)' % len(emo),
                          excerpt(line, EMOJI.search(line).start())))
    return found + structure(path, text)


def collect(paths):
    files = []
    for p in paths:
        ap = p if os.path.isabs(p) else os.path.join(ROOT, p)
        if os.path.isfile(ap):
            files.append(ap)
            continue
        for d, dirs, names in os.walk(ap):
            dirs[:] = sorted(x for x in dirs if x not in EXCLUDE_DIRS)
            for n in sorted(names):
                if n in EXCLUDE_NAMES or '.min.' in n:
                    continue
                if os.path.splitext(n)[1] in SCAN_EXT:
                    files.append(os.path.join(d, n))
    return files


def main():
    ap = argparse.ArgumentParser(description='فاحص أسلوب النصوص العربية')
    ap.add_argument('paths', nargs='*')
    ap.add_argument('--type', default='', help='أنواع مفصولة بفواصل مثل A,B')
    ap.add_argument('--summary', action='store_true')
    ap.add_argument('--limit', type=int, default=0)
    a = ap.parse_args()

    wanted = {x.strip().upper() for x in a.type.split(',') if x.strip()}
    findings = []
    for f in collect(a.paths or DEFAULT_PATHS):
        with open(f, encoding='utf-8') as fh:
            findings += scan_file(os.path.relpath(f, ROOT), fh.read())
    if wanted:
        findings = [x for x in findings if x[2] in wanted]
    findings.sort(key=lambda x: (x[0], x[1], x[2]))

    if not a.summary:
        for k, (p, no, typ, sev, mark, ex) in enumerate(findings):
            if a.limit and k >= a.limit:
                break
            print('%s:%d: [%s/%s] %s | %s' % (p, no, typ, sev, mark, ex))

    by_type = Counter(x[2] for x in findings)
    by_file = Counter(x[0] for x in findings)
    print('\nالملخص: ' + '  '.join('%s=%d' % (t, by_type.get(t, 0)) for t in 'ABCDE'), file=sys.stderr)
    print('أكثر الملفات: ' + '  '.join('%s(%d)' % kv for kv in by_file.most_common(10)), file=sys.stderr)
    sys.exit(1 if any(x[3] == 'high' for x in findings) else 0)


if __name__ == '__main__':
    main()
