"""originals/ の写真から、サイトで使うWebP画像を書き出す。 python images.py
box = (中心x, 中心y, 幅) を元画像に対する割合で指定。縦は比率から計算。"""
import json, sys
from pathlib import Path
from PIL import Image
O=Path('originals'); D=Path('../assets/img'); D.mkdir(parents=True,exist_ok=True)
def cut(src,name,box,ratio,widths,q=78):
    im=Image.open(O/(src+'.jpg')).convert('RGB'); W,H=im.size
    cx,cy,w=box; w=w*W; h=w/ratio
    if h>H: h=H; w=h*ratio
    x=min(max(cx*W-w/2,0),W-w); y=min(max(cy*H-h/2,0),H-h)
    im=im.crop((round(x),round(y),round(x+w),round(y+h)))
    for i in widths:
        im.resize((i,round(i/ratio)),Image.LANCZOS).save(D/f'{name}-{i}.webp',quality=q,method=6)
P={ # 商品：全体 / 寄り（どちらも 4:5）
'ranunculus':('ran-three',(.5,.55,1),'ran-close',(.5,.5,.5)),
'tulip-red':('p-tulip-red',(.5,.5,1),None,(.62,.24,.62)),
'tulip-pink':('p-tulip-pink',(.5,.56,.86),None,(.5,.38,.48)),
'rose-eucalyptus':('p-rose-euc',(.62,.38,.76),None,(.62,.42,.62)),
'pale-pink':('p-palepink',(.55,.55,.9),None,(.54,.36,.6)),
'anemone':('p-anemone-a',(.62,.6,.8),None,(.45,.52,.5)),
'dry-white':('p-dry-bq',(.5,.5,.95),None,(.5,.35,.55)),
'dry-small':('p-dry-bq2',(.5,.54,.8),None,(.5,.42,.46)),
'dry-blue':('p-dry-blue',(.5,.52,1),None,(.52,.42,.58)),
'dry-vase':('p-dry-vase',(.52,.58,.95),None,(.52,.46,.6)),
'peach-vase':('p-peach-vase',(.5,.6,1),None,(.48,.46,.62)),
'red-vase':('p-red-vase',(.44,.6,.95),None,(.46,.5,.58)),
'orange-vase':('p-orange-vase',(.47,.6,.92),None,(.47,.52,.5)),
'yellow-vase':('p-yellow-vase',(.5,.58,.95),None,(.5,.56,.58)),
'lilac-vase':('p-lilac-vase',(.5,.52,.95),None,(.5,.44,.6)),
'white-vase':('p-white-vase',(.47,.5,.95),None,(.48,.4,.5)),
'lily-vase':('p-lily-vase',(.5,.55,1),None,(.5,.45,.62)),
'sweetpea':('p-sweetpea',(.5,.62,.95),None,(.5,.52,.6)),
}
M={1:('ran-hang',(.5,.5,1)),2:('m-tulip',(.5,.45,1)),3:('m-mimosa',(.45,.55,.9)),4:('m-lilac',(.5,.4,1)),5:('m-peony',(.5,.65,1)),6:('m-hydrangea',(.45,.6,.55)),
7:('m-sunflower',(.5,.35,1)),8:('m-zinnia',(.45,.45,.9)),9:('m-dahlia',(.45,.5,.6)),10:('m-cosmos',(.55,.35,.9)),11:('m-mum',(.55,.45,.85)),12:('m-anemone',(.5,.55,1))}
R=[ # 場面写真
('s-buckets','shop-front',(.5,.55,1),16/10,(900,1800)),('s-inside','shop-inside',(.5,.5,1),3/2,(800,1400)),('s-blur','shop-shelf',(.7,.5,.55),4/5,(560,1000)),
('s-pails','shop-pails',(.5,.5,1),3/2,(800,1400)),('h-stems','hand-stems',(.5,.5,1),3/2,(800,1600)),('h-tie','hand-tie',(.5,.5,1),4/5,(560,1100)),
('h-pale','hand-pale',(.5,.45,1),4/5,(560,1100)),('h-wrap','hand-wrap',(.55,.55,.9),1,(560,1100)),('h-table','hand-table',(.5,.5,1),3/2,(800,1400)),
('ran-close','ran-close',(.5,.5,1),3/2,(800,1800)),('ran-hang','ran-hang',(.5,.5,1),2/3,(560,1100)),('ran-three','ran-three',(.5,.5,1),2/3,(560,1100)),
('hero-c','ran-stand',(.52,.55,.86),16/10,(800,1600)),('h-scissors','tools',(.6,.62,.75),4/5,(560,1000))]
def jobs():
    for k,(a,b,c,d) in P.items(): yield a,'p-'+k,b,4/5,(480,1080); yield c or a,'p-'+k+'-b',d,4/5,(480,1080)
    for k,(a,b) in M.items(): yield a,f'month-{k:02}',b,4/5,(560,1000)
    for a,n,b,r,ws in R: yield a,n,b,r,ws
def run(j): cut(*j)
if __name__=='__main__':   # 引数を付けると、名前にその文字を含む画像だけ作り直す
    from concurrent.futures import ProcessPoolExecutor
    with ProcessPoolExecutor(4) as ex: list(ex.map(run,[j for j in jobs() if len(sys.argv)<2 or sys.argv[1] in j[1]]))
