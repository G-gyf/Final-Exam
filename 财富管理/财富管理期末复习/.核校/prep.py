from pathlib import Path
import fitz,re
from PIL import Image,ImageDraw
w=Path('财富管理期末复习');w.mkdir(exist_ok=True)
t=w/'核校';t.mkdir(exist_ok=True)
for f in sorted(Path('课件').glob('0*')):
 d=fitz.open(f)
 for j in range(0,len(d),12):
  out=Image.new('RGB',(1440,1280),'white')
  for i,p in enumerate(list(d)[j:j+12]):
   pix=p.get_pixmap(matrix=fitz.Matrix(470/p.rect.width,470/p.rect.width))
   im=Image.frombytes('RGB',(pix.width,pix.height),pix.samples);im.thumbnail((470,315));out.paste(im,(i%3*480,i//3*320))
  out.save(t/f'{f.name[:2]}{j}.jpg',quality=88)
for f in sorted(Path('分章讲稿').glob('*')):
 a=re.findall(r'\*\*\[(.*?)\]\*\* (.*)',f.read_text(encoding='utf8'))
 print(f.name[:2],len(a),' '.join(k[3:]+v[0:16] for k,v in a[::max(1,len(a)//6)]))
