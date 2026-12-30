import fitz,pathlib
t=pathlib.Path('财富管理期末复习/核校')
for f in pathlib.Path('课件').glob('0*'):
 for p in fitz.open(f):
  r=p.rect
  for i in range(2):
   clip=fitz.Rect(.08*r.width,(.09+i*.34)*r.height,.92*r.width,(.435+i*.34)*r.height)
   p.get_pixmap(matrix=fitz.Matrix(2,2),clip=clip).save(t/f'{f.name[:2]}-{p.number+1:02}-{i}.png')
