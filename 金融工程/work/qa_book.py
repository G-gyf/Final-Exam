import subprocess,websocket,json,time,base64,urllib.request,sys
from pathlib import Path as P
from PIL import Image
w=P('work').resolve();d=P('金融工程学习网站').resolve();profile=w/'book_browser';profile.mkdir(exist_ok=True)
proc=subprocess.Popen([r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe','--headless=new','--disable-gpu','--no-first-run','--no-default-browser-check','--disable-background-networking','--disable-extensions','--user-data-dir='+str(profile),'--remote-debugging-port=0','about:blank'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
opener=urllib.request.build_opener(urllib.request.ProxyHandler({}))
for _ in range(150):
 try:
  port=(profile/'DevToolsActivePort').read_text().splitlines()[0];pages=json.load(opener.open('http://127.0.0.1:'+port+'/json/list'));ws=websocket.create_connection(next(x['webSocketDebuggerUrl'] for x in pages if x['type']=='page'),suppress_origin=True,timeout=60);break
 except Exception as e:time.sleep(.2)
num=0
def call(m,**args):
 global num
 num+=1;ws.send(json.dumps(dict(id=num,method=m,params=args)))
 while True:
  r=json.loads(ws.recv())
  if r.get('id')==num:return r.get('result',r)
def ev(s):
 r=call('Runtime.evaluate',expression=s,returnByValue=True,awaitPromise=True)
 if 'exceptionDetails' in r:raise ValueError(str(r)[:600])
 return r['result'].get('value')
def go(f,fragment=''):
 u=f.as_uri()+fragment
 call('Page.navigate',url=u)
 for t in range(120):
  try:
   if ev('document.readyState=="complete" && decodeURI(location.href)==decodeURI('+json.dumps(u)+')'):return
  except:pass
  time.sleep(.1)
 raise Exception(u)
def size(width):call('Emulation.setDeviceMetricsOverride',width=width,height=900,deviceScaleFactor=1,mobile=False)
def shot(name):
 time.sleep(.35);r=call('Page.captureScreenshot',format='png');f=w/(name+'.png');f.write_bytes(base64.b64decode(r['data']));im=Image.open(f);im.thumbnail((800,650));im.save(f)
try:
 size(1360)
 for f in sorted(d.glob('*.html')):
  go(f)
  if f.stem in ['index','02','重点']:shot('qa'+f.stem)
  if f.stem=='index':continue
  res=ev("""(()=>{let a=[...document.querySelectorAll('a[href^="#"]')].filter(t=>!document.getElementById(t.hash.slice(1))).map(t=>t.hash);
  let q=all('.q'); for(let el of q){let opt=el.querySelector('button[data-v="'+el.dataset.a+'"]');if(!opt) throw Error(el.id);opt.click();el.querySelector('.translate').click()}
  $('#side').click();let hidden=getComputedStyle($('aside')).display;$('#side').click();
  let b=all('[data-page]');for(let t of [b[0],b.at(-1)].filter(Boolean)){t.click();if(!dlg.open)throw Error('open');$('#close').click()}
  return {anchors:a,questions:q.length,correct:all('.right').length,calc:document.querySelector('output')?.value,math:all('.katex').length,err:window.mathErrors.map(x=>x.slice(0,100)),missing:all('img').filter(x=>x.complete&&!x.naturalWidth).map(x=>x.src.slice(0,50)),side:hidden,raw:document.body.innerText.match(/.{0,25}(?:ZZEQUATION|\[\[|\\frac|\$\$).{0,30}/g)?.slice(0,4)}})()""")
  print(f.name,json.dumps(res,ensure_ascii=False),flush=True)
  if f.stem=='06':
   ev("page('k13')");time.sleep(.7);shot('qadeck');ev("dlg.close();page('p41')");shot('qapdf');ev("dlg.close()")
  size(390);time.sleep(.12)
  print('mobile',ev("""(()=>{$('#side').click();let a=getComputedStyle($('aside')).display;$('#side').click();return [a,document.body.scrollWidth,innerWidth]})()"""))
  if f.stem=='09':shot('qamobile')
  size(1360)
 for i in range(1,12):
  go(d/'assets'/f'deck{i:02}.html','#3')
  print('deck',i,ev("""[document.querySelectorAll('.on').length,document.querySelector('.on section').id,document.querySelector('.on').getBoundingClientRect().width,[...document.images].filter(a=>!a.naturalWidth).map(a=>a.src.slice(-55))]"""),flush=True)
finally:
 try:call('Browser.close')
 except:pass

