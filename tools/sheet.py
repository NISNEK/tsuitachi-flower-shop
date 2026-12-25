import sys
from PIL import Image,ImageDraw
from pathlib import Path
c=int(sys.argv[1]);s=int(sys.argv[2]);out=sys.argv[3];fs=sys.argv[4:]
r=-(-len(fs)//c);im=Image.new('RGB',(c*s,r*(s+14)),'white');d=ImageDraw.Draw(im)
for i,f in enumerate(fs):
    a=Image.open(f).convert('RGB');d0=a.size;a.thumbnail((s-4,s));x,y=i%c*s,i//c*(s+14)
    im.paste(a,(x,y));d.text((x,y+s),Path(f).stem+' %dx%d'%d0,fill='black')
im.save(out,quality=85)
