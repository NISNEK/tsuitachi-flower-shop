"""ファーストビュー用：背景紙を上に延長した写真と、花だけを切り抜いた前景（透過）を作る。
見出しを「写真」と「花の前景」の間に挟み、花の後ろに文字があるように見せる。"""
import sys
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage as ni
W,EXT=2400,.42                      # 書き出し幅、上に足す背景（元の高さ比）
im=Image.open('originals/hero-d.jpg').convert('RGB'); im=im.resize((W,round(im.height*W/im.width)),Image.LANCZOS)
a=np.asarray(im).astype(float); h,w,_=a.shape
yy,xx=np.mgrid[0:h,0:w]; X=xx/w; Y=yy/h
B=np.stack([np.ones_like(X),X,Y,X*Y,X*X,Y*Y],-1)
def fit(m):
    s=np.flatnonzero(m)[::97]; b=B.reshape(-1,6)[s]
    return np.stack([B@np.linalg.lstsq(b,a.reshape(-1,3)[s,c],rcond=None)[0] for c in range(3)],-1)
m=Y<.16; m&=~((X<.25)&(Y>.1))
for i in range(6):                  # 背景紙の色を推定 → 近い画素を背景に加えて再推定
    bg=fit(m); d=np.sqrt(((a-bg)**2).sum(-1)); m=(d<16)&(Y<.8)
d=ni.gaussian_filter(d,1.0)
hard=d>19
hard=np.pad(hard,20,mode="edge"); hard=ni.binary_closing(hard,iterations=7)[20:-20,20:-20]; hard=ni.binary_fill_holes(hard)
lab,n=ni.label(hard); sz=ni.sum(hard,lab,range(1,n+1)); hard=np.isin(lab,1+np.flatnonzero(sz>9000))
soft=ni.gaussian_filter(ni.binary_erosion(hard,iterations=2,border_value=1).astype(float),1.3)
# 上へ延長：推定した背景の最上段の色＋わずかな粒子で自然につなぐ
e=round(h*EXT); top=ni.gaussian_filter1d(a[:12].mean(0),60,axis=0)
rng=np.random.default_rng(1); ext=np.repeat(top[None],e,0)
slope=np.linspace(-5,0,e)[:,None,None]; ext=ext+slope+rng.normal(0,1.4,(e,w,1))
k=60; r=np.linspace(0,1,k)[:,None,None]; a[:k]=top[None]*(1-r)+a[:k]*r
full=(np.vstack([ext,a])*1.05+2).clip(0,255).astype('uint8'); al=np.vstack([np.zeros((e,w)),soft])
Image.fromarray(full).save('work-hero.png'); Image.fromarray(np.dstack([full,(al*255).astype('uint8')])).save('work-hero-fg.png')
import os; os.makedirs('../assets/img',exist_ok=True)
for nm,arr,md in (('hero',full,'RGB'),('hero-fg',np.dstack([full,(al*255).astype('uint8')]),'RGBA')):
    I=Image.fromarray(arr)
    for ww in (2400,1600):
        I.resize((ww,round(I.height*ww/I.width)),Image.LANCZOS).save('../assets/img/%s-%d.webp'%(nm,ww),quality=80,method=6)
    # スマホ用：中央の花を中心に縦長で切り出す
    x0=round(I.width*.225); cw=round(I.height*.62); I.crop((x0,0,x0+cw,I.height)).resize((960,round(I.height*960/cw)),Image.LANCZOS).save('../assets/img/%s-m.webp'%nm,quality=78,method=6)
print(full.shape, 'bg', top.mean(0))
t=Image.new('RGB',(w,h+e),(70,10,40)); f=Image.open('work-hero-fg.png'); t.paste(f,(0,0),f)
o=Image.new('RGB',(2400,(h+e)//2)); o.paste(Image.fromarray(full).resize((1200,(h+e)//2)),(0,0)); o.paste(t.resize((1200,(h+e)//2)),(1200,0)); o.save(sys.argv[1])
