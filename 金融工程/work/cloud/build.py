from publish import *
def build():
 b=(site/'assets/book.js').read_text('utf-8-sig')
 i=b.index('function save()')
 b=b[:i]+"""const pageKey=location.pathname.split('/').pop(),storageKey='finance_v2_'+pageKey;
 let previous={...state};
 function save(){
 const diff={};
 for(const key of new Set([...Object.keys(previous),...Object.keys(state)]))if(previous[key]!==state[key])diff[pageKey+'|'+key]=state[key]??null;
 localStorage[storageKey]=JSON.stringify(state);previous={...state};
 window.dispatchEvent(new CustomEvent('study-change',{detail:diff}))
 }
 window.refreshStudy=()=>{
 state=JSON.parse(localStorage[storageKey]||'{}');previous={...state};
 all('[data-unit]').forEach(t=>t.checked=!!state[t.dataset.unit]);update();window.refreshQuiz?.()
 }
 window.addEventListener('storage',e=>{if(e.key===storageKey)window.refreshStudy()});
 """+b[b.index('\n',i):]
 b=b.replace("$('#retry').onclick=", "window.refreshQuiz=()=>{qs.forEach(a=>mark(a,state[a.id]));score()};$('#retry').onclick=")
 n=(site/'assets/notes.js').read_text('utf-8-sig')
 n=n.replace('async function load()', (here/'sync.js').read_text('utf-8-sig')+'\nasync function load()')
 n=n.replace("if(del)store.delete(del);","""if(del)store.delete(del);
 for(const r of rows)if(r.id!=='hide')store.put(pending(r.id,r));
 if(del)store.put(pending(del,null));""")
 n=n.replace("close();getSelection().removeAllRanges();await load();","close();getSelection().removeAllRanges();indicator.textContent='同步中';syncNow();await load();")
 n=n.replace('await load();jump();return','await load();await syncNow();jump();return').replace('if(!book)return;', 'if(!book){await syncNow();return}').replace('await load()\n})()', 'await load();await syncNow()\n})()')
 n=n.replace("笔记保存在当前浏览器。换设备或清理浏览数据前请导出备份。","笔记和答题进度自动同步。可导入本地版的笔记备份。")
 n=n.replace("document.addEventListener('keyup',", """let timer;
 if(navigator.maxTouchPoints){
 document.addEventListener('selectionchange',()=>{clearTimeout(timer);if(!getSelection().isCollapsed&&!pop.contains(document.activeElement))timer=setTimeout(selection,380)});
 document.addEventListener('pointerdown',e=>{
 if(e.pointerType!=='touch'||hidden)return;
 const el=e.target.closest(selector);if(!el||el.matches('section')||e.target.closest('button,a,input,dialog'))return;
 current=el.closest('.q,.exercise,details,figure,table')||el;
 if(el.matches('.katex,img,.eq'))current=el;
 const rect=current.getBoundingClientRect();place(star,rect.right-8,e.clientY-35)
 })
 }
 document.addEventListener('keyup',""")
 n=n.replace("if(a.name==='src'&&e.localName==='img'&&", "if(a.name==='src'&&e.localName==='img'&&/^data:image\\/(png|jpeg|gif|webp);base64,/i.test(a.value))continue;\n if(a.name==='src'&&e.localName==='img'&&")
 css=(site/'assets/notes.css').read_text('utf-8-sig')+"""
 @media(pointer:coarse){#npop .ndot{width:28px;height:28px}#nstar{font-size:27px;padding:4px}#npop textarea{font-size:16px}#npop .nrow{gap:12px}}
 @media(max-width:850px){body nav{gap:10px;padding:0 8px}nav .nbtn{white-space:nowrap}}
 """
 files={}
 for name,s in [('book.js',b),('notes.js',n),('notes.css',css)]:
  p=here/name;p.write_text(s,encoding='utf8');files['/assets/'+name]=p
 for name in ['notes.js','book.js']:
  files['/guest/assets/'+name]=site/'assets'/name
 return files
if __name__=='__main__':
 files=build()
 if '--publish' in sys.argv:publish(files)
