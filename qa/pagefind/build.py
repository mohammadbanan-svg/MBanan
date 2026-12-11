import json,re,html,pathlib,os
root=pathlib.Path('site')
root.mkdir(exist_ok=True)
for old in root.glob('*.html'): old.unlink()
def aliases(s):
 return ' '.join(x.replace(chr(8204), '') for x in s.split() if chr(8204) in x) if os.environ.get('ALIASES') else ''
def norm(s):
 return s.translate(str.maketrans('يك۰۱۲۳۴۵۶۷۸۹','یک0123456789')).replace('\u200c',' ')
if not os.environ.get('NORMALIZE'): norm=lambda s:s
j=json.loads((pathlib.Path(__file__).resolve().parents[2]/'academy-data.json').read_text(encoding='utf-8'))
for e in j['events']:
 content=' '.join(str(e.get(k,'')) for k in ('title','desc','host','role','date'))
 s=f'<!doctype html><html lang="fa"><meta charset="utf-8"><title>{html.escape(e["title"])}</title><article data-pagefind-body><h1>{html.escape(e["title"])}</h1><p>{html.escape(norm(content))} {html.escape(norm(aliases(content)))}</p></article></html>'
 (root/(e['id']+'.html')).write_text(s)
for i,p in enumerate(['بررسی ویرایش پنجم استاندارد ۲۸۰۰','مدل‌سازی رایانه‌ای','نکات اجرایی سازه‌های بتن‌آرمه']):
 (root/f'fixture-{i}.html').write_text(f'<!doctype html><html lang="fa"><meta charset="utf-8"><title>Fixture {i}</title><article data-pagefind-body><h1>{norm(p)}</h1><p>{norm(aliases(p))}</p></article></html>')
