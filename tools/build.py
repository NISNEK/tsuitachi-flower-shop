"""サイトを組み立てる。 使い方: python tools/build.py
templates/ と data/ から HTML を書き出し、使っている文字だけのWebフォントを作る。"""
import hashlib, json, re, sys
from concurrent.futures import ProcessPoolExecutor
from html.parser import HTMLParser
from pathlib import Path
from jinja2 import Environment, FileSystemLoader, StrictUndefined
R=Path(__file__).resolve().parent.parent
CATS={'bouquet':'花束','vase':'花瓶つき','dry':'ドライフラワー'}
FORS={'birthday':'誕生日','anniversary':'結婚記念日','thanks':'お礼','farewell':'送別','opening':'開店・開業祝い','visit':'お見舞い','condolence':'お供え','home':'自宅用'}
MONTHS=[ # 月の花（3月と12月は写真に合わせる）
(1,'ラナンキュラス','薄い花びらが何十枚も重なり、つぼみから手のひらほどの大きさに開きます。'),
(2,'チューリップ','いろいろな品種がそろう月です。花瓶に挿してからも茎が伸びます。'),
(3,'ミモザ','3月8日の前後は、朝のうちに売り切れることがあります。取り置きもできます。'),
(4,'ライラック','枝のまま束ねます。出回るのは3週間ほどです。'),
(5,'シャクヤク','固いつぼみの状態で入荷します。花が開くまで3日ほどお待ちください。'),
(6,'アジサイ','花がしおれてきたら、花の部分ごと水に浸けると元気を取り戻します。'),
(7,'ヒマワリ','暑さに強い花です。花瓶の水は少なめのほうが長もちします。'),
(8,'ジニア','日本名は百日草。お盆の花にも使います。'),
(9,'ダリア','直径20cmを超える大輪の花も、1本からお求めいただけます。'),
(10,'コスモス','風で折れやすいため、店頭でのお渡しに限っています。'),
(11,'菊','洋花とも合わせやすい、丸く咲く菊を選んでいます。'),
(12,'アネモネ','昼に開き、夜になると閉じる花です。白と紫が人気です。')]
def subset(a):
    from fontTools import subset as S
    src,out,chars=a; o=S.Options(); o.flavor='woff2'; o.layout_features=['kern','palt','vert','vrt2','liga','tnum']
    f=S.load_font(str(src),o); s=S.Subsetter(o); s.populate(text=chars); s.subset(f); S.save_font(f,str(out),o)
class DisplayText(HTMLParser):
    VOID={'br','img','input','source','link','meta','hr','path','circle','rect'}
    def __init__(s): super().__init__(); s.st=[]; s.t=[]
    def handle_starttag(s,t,a):
        if t not in s.VOID: s.st.append((t,bool(s.st and s.st[-1][1]) or t in('h1','h2','h3') or 'd' in (dict(a).get('class') or '').split()))
    def handle_startendtag(s,t,a): pass
    def handle_endtag(s,t):
        while s.st and s.st.pop()[0]!=t: pass
    def handle_data(s,x):
        if s.st and s.st[-1][1]: s.t.append(x)
def display_text(h): p=DisplayText(); p.feed(h); return ''.join(p.t)
def main():
    prods=json.loads((R/'data/products.json').read_text('utf-8'))
    for p in prods:
        p['fors']=p.pop('for_'); p['min']=min(s['price'] for s in p['sizes'])
    news=json.loads((R/'data/news.json').read_text('utf-8'))
    ver=lambda f: hashlib.md5((R/f).read_bytes()).hexdigest()[:8]
    env=Environment(loader=FileSystemLoader(str(R/'templates')),undefined=StrictUndefined,autoescape=True,trim_blocks=True,lstrip_blocks=True)
    env.filters['yen']=lambda n:f'{n:,}'
    env.tests['has']=lambda a,b: b in a
    by={p['id']:p for p in prods}
    slim=[{k:p[k] for k in('id','name','cat','ship','sizes','fors','colors')} for p in prods]
    pages=[(n+'.html',n+'.html','',{}) for n in('index','flowers','occasions','order','shop','news','ranunculus','guide')]
    for i,p in enumerate(prods):
        rel=sorted((q for q in prods if q is not p),key=lambda q:-(2*len(set(q['fors'])&set(p['fors']))+3*(q['cat']==p['cat'])+2*len(set(q['colors'])&set(p['colors']))))[:4]
        pages.append(('product.html',f"products/{p['id']}.html",'../',dict(p=p,related=rel)))
    out={}
    for t,o,r,x in pages:
        out[o]=env.get_template(t).render(r=r,path=o,products=prods,by=by,cats=CATS,fors=FORS,months=MONTHS,news=news,slim=slim,v=ver,**x)
    js=''.join(f.read_text('utf-8') for f in (R/'assets/js').glob('*.js'))
    ascii_=''.join(map(chr,range(32,127)))
    body=''.join(sorted(set(''.join(out.values())+js+ascii_+'０１２３４５６７８９ー〜（）「」、。・％')-set('\n\r\t')))
    # 見出し書体は、見出しで使う文字だけ（data-d が付いた要素・h1〜h3・商品名）
    disp=''.join(map(display_text,out.values()))
    disp=''.join(sorted(set(disp+js+ascii_)-set('\n\r\t')))
    jobs=[]
    for name,src,ch in(('display','ZenAntique-Regular',disp),('body','ZenKakuGothicNew-Medium',body),('bold','ZenKakuGothicNew-Bold',body)):
        h=hashlib.md5(ch.encode()).hexdigest()[:8]; o=R/f'assets/fonts/{name}-{h}.woff2'
        for old in (R/'assets/fonts').glob(name+'-*.woff2'):
            if old!=o: old.unlink()
        if not o.exists(): jobs.append((R/f'tools/fonts-src/{src}.ttf',o,ch))
        out={k:v.replace(f'@@{name}@@',o.name) for k,v in out.items()}
    if jobs:
        with ProcessPoolExecutor(3) as ex: list(ex.map(subset,jobs))
    (R/'products').mkdir(exist_ok=True)
    for k,v in out.items(): (R/k).write_text(v,'utf-8',newline='\n') if sys.version_info>=(3,10) else open(R/k,'w',encoding='utf-8',newline='\n').write(v)
    print(len(out),'ページ', len(disp),'/',len(body),'字', {f.name:f.stat().st_size//1024 for f in (R/'assets/fonts').glob('*.woff2')})
if __name__=='__main__': main()
