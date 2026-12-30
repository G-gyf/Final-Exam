from src import *
from PIL import Image,ImageDraw
t=Path("财富管理期末复习/核校")
for i in ['01','02','05']:
 a=sorted(t.glob(i+'*.png'))
 for j in range(0,len(a),32):
  im=Image.new("RGB",(1440,1512),'white')
  for k,f in enumerate(a[j:j+32]):
   pic=Image.open(f);im.paste(pic.resize((357,186)),(k%4*360,k//4*189))
  im.save(t/f"s{i}{j}.jpg",quality=92)
for n in [92,89,46,71,72,103,109]:
 p=d[n+10];p.get_pixmap(matrix=fitz.Matrix(850/p.rect.width,850/p.rect.width)).save(t/f'b{n}.jpg')
