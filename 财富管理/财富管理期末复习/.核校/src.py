from pathlib import Path
import re,fitz
d=fitz.open('课件/课本.pdf')
def book(*ns):
 for i in ns:
  print(i,' '.join(k for k in d[i+10].get_text().splitlines() if len(k)<22)[:340])
def scan(n,pat,size=55):
 a=sorted(Path('分章讲稿').glob('*'))[n-1].read_text(encoding='utf8')
 for k,v in re.findall(r'\*\*\[(.*?)\]\*\* (.*)',a):
  m=re.search(pat,v)
  if m:print(k,v[max(0,m.start()-10):m.start()+size])
