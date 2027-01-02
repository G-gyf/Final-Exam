import requests,json,hashlib,mimetypes,sys,time,re,urllib.parse
from pathlib import Path
here=Path(__file__).resolve().parent
site=here.parents[1]/'金融工程学习网站'
url='https://study-production-552063a4.up.railway.app'
def publish(files):
 s=requests.Session()
 def push():
  if not batch:return
  raw=json.dumps(meta).encode()+b'\n'+b''.join(batch)
  for i in range(4):
   try:
    r=s.post(url+'/publish',headers={'Authorization':(here/'upload.key').read_text()},data=raw,timeout=150,allow_redirects=False)
    assert r.text==str(len(batch)),(r.status_code,r.text[:80])
    print('verified',len(batch),len(raw),flush=True);break
   except Exception:
    if i==3:raise
    time.sleep(2)
  batch.clear();meta.clear()
 batch=[];meta=[]
 for path,f in files.items():
  b=f.read_bytes()
  if sum(map(len,batch))+len(b)>4000000:push()
  mime={'.js':'application/javascript','.css':'text/css','.html':'text/html;charset=utf-8','.webp':'image/webp'}.get(f.suffix,mimetypes.guess_type(f.name)[0] or 'application/octet-stream')
  meta.append([path,mime,len(b),hashlib.sha256(b).hexdigest()]);batch.append(b)
 push()
if __name__=='__main__':
 files={'/'+p.relative_to(site).as_posix():p for p in site.rglob('*') if p.is_file() and p.suffix in ['.html','.js','.css','.woff','.woff2','.ttf','.png','.webp']}
 for f in site.glob('*.html'):
  for x in re.findall('href="(\\.\\./[^"]+)"',f.read_text('utf8')):
   path=urllib.parse.unquote(x.split('#')[0])[3:]
   p=(site.parent/path).resolve()
   assert p.is_relative_to(site.parent) and p.suffix in ['.html','.pdf'] and p.is_file(),path
   files['/'+path]=p
 print(len(files),max(p.stat().st_size for p in files.values()),flush=True)
 publish(files)
