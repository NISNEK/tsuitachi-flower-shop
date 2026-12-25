"""公開前の点検：リンク切れ・画像切れ・alt・見出し・文字色のコントラスト。 python tools/check.py"""
import re
from html.parser import HTMLParser
from pathlib import Path
R=Path(__file__).resolve().parent.parent; bad=[]; ids={}; links=[]
class H(HTMLParser):
    def __init__(s,f): super().__init__(); s.f=f; s.ids=set(); s.h=[]
    def handle_starttag(s,t,a):
        a=dict(a)
        if 'id' in a:
            if a['id'] in s.ids: bad.append((s.f.name,'id重複',a['id']))
            s.ids.add(a['id'])
        if t=='img' and 'alt' not in a: bad.append((s.f.name,'altなし',a.get('src')))
        if re.fullmatch('h[1-6]',t): s.h.append(int(t[1]))
        for k in('href','src','action'):
            if a.get(k): links.append((s.f,a[k]))
        for k in('srcset','imagesrcset'):
            for u in (a.get(k) or '').split(','):
                if u.strip(): links.append((s.f,u.split()[0]))
pages=list(R.glob('*.html'))+list(R.glob('products/*.html'))
for f in pages:
    h=H(f); h.feed(f.read_text('utf-8')); ids[f.resolve()]=h.ids
    if h.h.count(1)!=1: bad.append((f.name,'h1の数',h.h.count(1)))
    if any(b-a>1 for a,b in zip(h.h,h.h[1:])): bad.append((f.name,'見出しの段飛ばし',h.h))
for f,u in links:
    if re.match('(https?|tel|mailto|data):',u): continue
    p,_,fr=u.partition('#'); p=p.split('?')[0]; t=(f.parent/p).resolve() if p else f.resolve()
    if not t.exists(): bad.append((f.name,'リンク切れ',u))
    elif fr and t in ids and fr not in ids[t]: bad.append((f.name,'行き先なし',u))
def L(h):
    v=[int(h[i:i+2],16)/255 for i in(1,3,5)]; v=[x/12.92 if x<=.03928 else((x+.055)/1.055)**2.4 for x in v]; return .2126*v[0]+.7152*v[1]+.0722*v[2]
for n,a,b in[('本文/灰','#33101c','#ebe9ec'),('補足/灰','#694b56','#ebe9ec'),('補足/桃','#694b56','#f0dcdf'),('紅/灰','#8c1538','#ebe9ec'),('白/紅','#ffffff','#8c1538'),('見出し/ヒーロー左端の背景','#5a0f2a','#d2a0a8'),('エラー/灰','#a3201a','#ebe9ec'),('選べない日','#75606a','#ebe9ec'),('フッター','#f4e9ec','#2c1119'),('補足/お供えの灰','#694b56','#d8dbdc')]:
    x,y=sorted((L(a),L(b)),reverse=True); c=(x+.05)/(y+.05); print(f'{n} {c:.2f}'); c<4.5 and bad.append(('配色',n,c))
print(len(pages),'ページ',len(links),'リンク'); print(*bad or ['問題なし'],sep='\n')
