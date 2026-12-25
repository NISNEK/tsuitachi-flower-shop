"""サイトを組み立てる。 使い方: python tools/build.py
templates/ と data/ から HTML を書き出し、使っている文字だけのWebフォントを作る。"""
import hashlib, json, re, sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
from jinja2 import Environment, FileSystemLoader, StrictUndefined
R=Path(__file__).resolve().parent.parent
CATS={'bouquet':'花束','vase':'花瓶つき','dry':'ドライフラワー'}
FORS={'birthday':'誕生日','anniversary':'結婚記念日','thanks':'お礼','farewell':'送別','opening':'開店・開業祝い','visit':'お見舞い','condolence':'お供え','home':'自宅用'}
MONTHS=[ # 月の花（3月と12月は写真に合わせる）
(1,'ラナンキュラス','薄い花びらが何十枚も重なる花。つぼみから大きく開きます。'),
(2,'チューリップ','品種がいちばんそろう月。飾ってからも茎が伸びます。'),
(3,'ミモザ','3月8日の前後は朝のうちに売り切れます。取り置きできます。'),
(4,'ライラック','枝のまま束ねます。出回るのは3週間ほどです。'),
(5,'シャクヤク','固いつぼみで入荷します。開くまで3日待ってください。'),
(6,'アジサイ','水が下がったら、花ごと水に浸けると戻ります。'),
(7,'ヒマワリ','暑さに強い花。水は少なめのほうが長くもちます。'),
(8,'ジニア','お盆の花にも使います。日本名は百日草です。'),
(9,'ダリア','直径20cmを超える大輪も、1本から買えます。'),
(10,'コスモス','風で折れやすいので、店頭でお渡ししています。'),
(11,'菊','洋花と合わせやすい、丸い咲き方の菊を選んでいます。'),
(12,'アネモネ','昼に開いて、夜に閉じます。白と紫が人気です。')]
def subset(a):
    from fontTools import subset as S
    src,out,chars=a; o=S.Options(); o.flavor='woff2'; o.layout_features=['kern','palt','vert','vrt2','liga','tnum']
    f=S.load_font(str(src),o); s=S.Subsetter(o); s.populate(text=chars); s.subset(f); S.save_font(f,str(out),o)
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
    disp=''.join(re.findall(r'<(?:h[1-3]|[a-z]+ [^>]*class="[^"]*\bd\b[^"]*")[^>]*>(.*?)</(?:h[1-3]|p|span|a|button|dt|select|b|div)>',''.join(out.values()),re.S))
    disp=''.join(sorted(set(re.sub(r'<[^>]+>','',disp)+js+ascii_)-set('\n\r\t')))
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
