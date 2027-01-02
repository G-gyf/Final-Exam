from publish import *
head=(here.parent/'qa_book.py').read_text('utf-8-sig').split('try:\n size(1360)')[0]
head=head.replace("w/'book_browser'","w/('cloud_edge_'+sys.argv[1])").replace("u=f.as_uri()+fragment","u=base+'/'+f+fragment").replace("range(120)","range(200)")
base=url
exec(head)
def wait(expr):
 for _ in range(100):
  if ev(expr):return
  time.sleep(.2)
 raise ValueError(ev('document.body.innerText.slice(0,120)'))
try:
 size(820 if sys.argv[1]=='tablet' else 1360)
 call('Page.navigate',url=(here/'私人同步入口.txt').read_text())
 wait("location.pathname==='/index.html' && document.readyState==='complete'")
 go('05.html')
 wait("document.querySelector('nav')?.innerText.includes('已同步')")
 print(ev("[document.title,document.querySelectorAll('.katex').length,document.documentElement.scrollWidth,document.querySelector('nav').innerText]"))
 print(ev("[typeof katex,typeof renderMathInElement,typeof window.refreshStudy,window.mathErrors.slice(0,2),typeof window.refreshQuiz,document.querySelectorAll('img').length]"))
 call('Runtime.enable')
 call('Log.enable')
 print(ev("performance.getEntriesByType('resource').filter(r=>r.responseStatus>=400).slice(0,8).map(r=>[r.name.slice(0,110),r.responseStatus])"))
finally:
 try:call('Browser.close')
 except:pass

