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
 go('01.html')
 wait("document.querySelector('nav')?.innerText.includes('已同步')")
 print(ev("[document.title,document.querySelectorAll('.katex').length,document.documentElement.scrollWidth,document.querySelector('nav').innerText]"))
 if sys.argv[2]=='write':
  ev("""(()=>{let p=[...document.querySelectorAll('details p')].find(p=>p.textContent.startsWith('浮息支出'));p.parentElement.open=true;let s=getSelection();s.setBaseAndExtent(p.firstChild,30,p.firstChild,48);p.dispatchEvent(new MouseEvent('mouseup',{bubbles:true}))})()""")
  wait("!npop.hidden")
  ev("""[...npop.querySelectorAll('button')].find(b=>b.textContent==='批注').click();let a=npop.querySelector('textarea');a.value='云同步验收-552063';a.dispatchEvent(new Event('input'));npop.querySelectorAll('.ndot')[2].click();[...npop.querySelectorAll('button')].find(b=>b.textContent==='保存').click()""")
  time.sleep(.5)
  wait("document.querySelector('nav').innerText.includes('已同步')&&!!document.querySelector('mark[data-note]')")
 go('notes.html')
 wait("document.querySelector('nav')?.innerText.includes('已同步')")
 print(ev("entries.innerText.includes('云同步验收-552063')"))
 if sys.argv[2]=='edit':
  ev("""[...entries.querySelectorAll('.nentry')].find(x=>x.innerText.includes('云同步验收-552063')).querySelector('button').click();let a=npop.querySelector('textarea');a.value+='-平板';a.dispatchEvent(new Event('input'));[...npop.querySelectorAll('button')].find(b=>b.textContent==='保存').click()""")
 if sys.argv[2]=='clean':
  wait("entries.innerText.includes('云同步验收-552063-平板')")
  ev("""window.confirm=()=>true;[...entries.querySelectorAll('.nentry')].find(x=>x.innerText.includes('云同步验收-552063-平板')).querySelector('button').click();npop.querySelector('.chosen').click();[...npop.querySelectorAll('button')].find(b=>b.textContent==='删除批注').click()""")
 time.sleep(1)
 wait("document.querySelector('nav').innerText.includes('已同步')")
 print(ev("[entries.innerText.includes('云同步验收-552063-平板'),count.textContent]"))
finally:
 try:call('Browser.close')
 except:pass

