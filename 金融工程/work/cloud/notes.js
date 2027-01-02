(async()=>{
'use strict';
const one=(s,e=document)=>e.querySelector(s), many=(s,e=document)=>Array.from(e.querySelectorAll(s));
function add(p,t,text='',cls=''){const e=document.createElement(t);e.className=cls;if(text)e.textContent=text;p.append(e);return e}
const btn=(p,t,f)=>{let b=add(p,'button',t);b.onclick=f;return b};
const file=decodeURIComponent(location.pathname.split('/').pop()),book=one('#notebook'),nav=one('nav');
const colors=['#ffed9f','#ffd1ac','#bfe3ff','#e1d2ff','#c6efd4','#dce6e2'];
let names=['需要记忆','易错易混','需要回顾','值得重做','思考与补充'];
const pages=/^(0[1-9]|1[01]|数学|重点|模拟)\.html$/;
const pop=add(document.body,'div'),tip=add(document.body,'div'),star=add(document.body,'button','☆');
pop.id='npop';tip.id='ntip';star.id='nstar';star.title='标记整块内容';pop.hidden=tip.hidden=star.hidden=true;
if(!book)add(nav,'a','复习本').href='notes.html';
function place(el,x,y){el.hidden=false;el.style.left=Math.max(4,Math.min(x,innerWidth-el.offsetWidth-6))+'px';el.style.top=Math.max(4,Math.min(y,innerHeight-el.offsetHeight-6))+'px'}
function close(){pop.hidden=tip.hidden=star.hidden=true}
document.addEventListener('pointerdown',e=>{if(!pop.contains(e.target)&&e.target!==star)close()});
document.addEventListener('keydown',e=>{if(e.key==='Escape')close()});
window.addEventListener('scroll',()=>{tip.hidden=star.hidden=true;if(!one('textarea,input',pop))pop.hidden=true});
let db,items=[],hidden=false;
const channel=new BroadcastChannel('fe-notes-1');
function req(r){return new Promise((ok,no)=>{r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)})}
try{
 const open=indexedDB.open('financeNotes1',1);
 open.onupgradeneeded=()=>open.result.createObjectStore('notes',{keyPath:'id'});
 db=await req(open);
}catch{alert('无法打开本地复习本，请允许浏览器保存网站数据。');return}
const indicator=btn(nav,'同步中',()=>syncNow());
indicator.className='nbtn';indicator.style.cssText='font-size:12px;color:#58776e;flex-shrink:0';
function pending(id,value){return {id:'~q'+id,data:{id,value,op:crypto.randomUUID()}}}
function queueProgress(k,v){
 localStorage.setItem('fe.pending.'+k,JSON.stringify(pending('p:'+k,v).data))
}
let busy=false,repeat=false;
async function exchange(){
 const read=db.transaction('notes').objectStore('notes');
 const [cursor,queue]=await Promise.all([req(read.get('~cursor')),req(read.getAll(IDBKeyRange.bound('~q','~q\uffff')))]);
 const since=cursor?.rev||0;
 const ops=queue.map(q=>q.data);
 for(const key of Object.keys(localStorage).filter(k=>k.startsWith('fe.pending.')))ops.push(JSON.parse(localStorage[key]));
 const payload=JSON.stringify({since,ops});
 const res=await fetch('/api/sync',{method:'POST',headers:{'X-Study':'1','Content-Type':'application/json'},body:payload,signal:AbortSignal.timeout(45000)});
 if(res.status===401){indicator.textContent='打开同步链接';indicator.onclick=()=>alert('请重新打开私人同步链接。');return}
 if(!res.ok)throw Error(res.status);
 const {rows,conflicts}=await res.json();
 const sent=new Map(ops.map(o=>[o.id,o]));
 const rev=rows.at(-1)?.rev||since;
 const tx=db.transaction('notes','readwrite'),store=tx.objectStore('notes');
 const finished=new Promise((ok,no)=>{tx.oncomplete=ok;tx.onabort=()=>no(tx.error)});
 const changes={};let touched=false;
 for(const row of rows){
  const id=row.id,v=JSON.parse(row.body),op=sent.get(id);
  if(id.startsWith('p:')){
   const k=id.slice(2),key='fe.pending.'+k;
   if(localStorage[key]&&JSON.parse(localStorage[key]).op!==op?.op)continue;
   if(conflicts.includes(id)){repeat=true;continue}
   const [page,field]=k.split('|'),storageKey='finance_v2_'+page;
   const state=JSON.parse(localStorage[storageKey]||'{}');
   if(v===null)delete state[field];else state[field]=v;
   localStorage[storageKey]=JSON.stringify(state);localStorage.removeItem(key);
   changes[page]=state;continue
  }
  const request=store.get('~q'+id);
  request.onsuccess=()=>{
   if(request.result&&request.result.data.op!==op?.op)return;
   if(conflicts.includes(id)&&op?.value?.page){
    const copy={...op.value,id:crypto.randomUUID(),note:'〔另一设备也有修改，保留此版本〕 '+op.value.note};
    store.put(copy);store.put(pending(copy.id,copy));repeat=true
   }
   if(op)store.delete('~q'+id);
   if(v===null)store.delete(id);else store.put(v);
   if(!op||conflicts.includes(id))touched=true
  }
 }
 store.put({id:'~cursor',rev});await finished;
 if(Object.keys(changes).length)window.refreshStudy?.();
 if(touched){await load();channel.postMessage('change')}
 indicator.textContent=repeat?'同步中':'已同步';
 indicator.title='上次同步 '+new Date().toLocaleTimeString()+' · 点击立即同步'
}
async function syncNow(){
 if(busy){repeat=true;return}
 busy=true;
 try{
 do{repeat=false;
 if(navigator.locks)await navigator.locks.request('finance-sync',exchange);else await exchange()
 }while(repeat)
 }catch(e){indicator.textContent='待同步';indicator.title='已保存在设备上，联网后自动重试';console.warn('sync',e.message)}
 finally{busy=false}
}
window.addEventListener('study-change',e=>{
 for(const [k,v] of Object.entries(e.detail))queueProgress(k,v);
 indicator.textContent='同步中';syncNow()
});
window.addEventListener('online',syncNow);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)syncNow()});
setInterval(()=>{if(!document.hidden&&!busy&&pop.hidden&&getSelection().isCollapsed)syncNow()},12000);

async function load(){
 const rows=await req(db.transaction('notes').objectStore('notes').getAll());
 names=rows.find(r=>r.id==='names')?.value||names;
 hidden=!!rows.find(r=>r.id==='hide')?.value;
 items=rows.filter(r=>pages.test(r.page));
 if(book)render();else if(pages.test(file))paint();
}
async function save(rows,del){
 try{
 const tx=db.transaction('notes','readwrite'),store=tx.objectStore('notes');
 for(const r of rows)store.put(r);if(del)store.delete(del);
 for(const r of rows)if(r.id!=='hide')store.put(pending(r.id,r));
 if(del)store.put(pending(del,null));
 await new Promise((ok,no)=>{tx.oncomplete=ok;tx.onabort=()=>no(tx.error)});
 }catch{alert('未能保存，请检查浏览器存储空间并导出备份。');return}
 close();getSelection().removeAllRanges();indicator.textContent='同步中';syncNow();await load();channel.postMessage('change')
}
channel.onmessage=load;window.addEventListener('pageshow',e=>{if(e.persisted)load()});
const ink=(el,r)=>el.style.setProperty('--ink',colors[r.color]||colors[5]);
function editor(record,x,y,writing=false){
 const r={...record},old=items.some(i=>i.id===r.id);
 pop.replaceChildren();tip.hidden=star.hidden=true;
 const row=add(pop,'div','','nrow');
 const commit=()=>{if(!r.note&&!r.fav&&r.color<0){if(old&&confirm('移除这条标记？'))save([],r.id);return}save([{...r,time:Date.now()}])};
 names.forEach((n,i)=>{
 let b=btn(row,'',()=>{r.color=r.color===i?-1:i;if(writing)editor(r,x,y,true);else commit()});
 b.className='ndot'+(r.color===i?' chosen':'');ink(b,{color:i});b.title=n;b.setAttribute('aria-label',n)
 });
 btn(row,r.fav?'★':'☆',()=>{r.fav=!r.fav;if(writing)editor(r,x,y,true);else commit()}).title='收藏';
 if(!writing)btn(row,r.note?'改批注':'批注',()=>editor(r,x,y,true));
 else{
 let a=add(pop,'textarea');a.rows=4;a.placeholder='写下自己的理解…';a.value=r.note||'';a.oninput=()=>r.note=a.value;
 a.onkeydown=e=>{if(e.ctrlKey&&e.key==='Enter')commit()};
 let tools=add(pop,'div','','nrow');btn(tools,'保存',commit);btn(tools,'取消',close);if(record.note)btn(tools,'删除批注',()=>{r.note='';commit()})
 }
 if(old&&!writing){const tools=add(pop,'div','','nrow');btn(tools,r.done?'恢复待复习':'已掌握',()=>{r.done=!r.done;commit()});btn(tools,'删除标记',()=>{if(confirm('删除此标记和批注？'))save([],r.id)})}
 place(pop,x,y);if(writing)one('textarea',pop).focus()
}
// Anchor text within its original block. Keep a separate snapshot for offline review.
const selector='section,section p,section li,section h2,section h3,section h4,section summary,section figure,section table,section img,section .eq,section .katex-display,section .q,section .exercise,section .en,section .cn,section .sol,section .ans,section .raw,section .steps,section .demo,section details,section .lead,section .zh,section .opt,section .katex';
const blocks=many(selector),own=()=>items.filter(i=>i.page===file);
const offset=(el,node,pos)=>{let range=document.createRange();range.selectNodeContents(el);range.setEnd(node,pos);return range.toString().length};
function locate(r){
 let e=blocks[r.index];
 if(e&&r.blockId&&e.id===r.blockId&&r.whole)return [e,0];
 if(!e||e.textContent!==r.base||(r.src&&e.getAttribute('src')!==r.src)){
 const found=blocks.filter(b=>b.tagName===r.tag&&b.textContent===r.base&&(!r.src||b.getAttribute('src')===r.src));
 if(found.length===1)e=found[0];
 else if(!r.whole&&e?.tagName===r.tag&&e.closest('section')?.id===r.section&&e.textContent.split(r.quote).length===2)return [e,e.textContent.indexOf(r.quote)];
 else return []
 }
 return [e,r.start]
}
function highlight(el,start,r){
 if(r.whole){el.dataset.whole=r.id;ink(el,r);return el}
 const walker=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);let pos=0,parts=[],n;
 while(n=walker.nextNode()){
 let a=Math.max(0,start-pos),b=Math.min(n.length,start+r.quote.length-pos);
 if(a<b&&!n.parentElement.closest('.katex,script,style'))parts.push([n,a,b]);
 pos+=n.length
 }
 let first;
 for(const [node,a,b] of parts){
 const part=node.splitText(a);part.splitText(b-a);const m=document.createElement('mark');m.dataset.note=r.id;ink(m,r);part.replaceWith(m);m.append(part);first??=m
 }
 return first
}
let hideButton;
function paint(){
 for(const m of many('mark[data-note]')){const p=m.parentNode;m.replaceWith(...m.childNodes);p.normalize()}
 for(const e of many('[data-whole]')){delete e.dataset.whole;e.style.removeProperty('--ink');e.classList.remove('ncomment')}
 document.body.classList.toggle('nhide',hidden);hideButton.textContent=hidden?'显示标记':'隐藏标记';
 for(const r of own()){
 const [el,start]=locate(r);if(!el)continue;
 const m=highlight(el,start,r);if(m&&r.note)m.classList.add('ncomment')
 }
}
function create(el,range,x,y){
 if(!el||!blocks.includes(el))return;
 const whole=!range,start=whole?0:offset(el,range.startContainer,range.startOffset);
 const quote=whole?(el.innerText?.trim()||el.alt||'图片'):range.toString();
 const sec=el.closest('section'),ctx=el.closest('.q,.exercise,details,figure,table')||(el.matches('.katex,.katex-display')&&el.closest('p,li,.eq'))||el;
 const match=own().find(i=>{const [target,a]=locate(i);return target===el&&i.whole===whole&&(whole||a<start+quote.length&&a+i.quote.length>start)});
 if(match){editor(match,x,y);return}
 const r={id:crypto.randomUUID(),page:file,title:document.title.split('·')[0].trim(),section:sec.id,heading:one('h2',sec)?.textContent||'',index:blocks.indexOf(el),tag:el.tagName,blockId:el.id,src:el.getAttribute('src'),base:el.textContent,whole,start,quote,color:-1,fav:false,note:'',done:false};
 const before=[...sec.querySelectorAll('h3,h4')].filter(h=>h.compareDocumentPosition(el)&Node.DOCUMENT_POSITION_FOLLOWING).at(-1);
 r.cue=before?.innerText||'';
 const copy=ctx.cloneNode(true);
 copy.hidden=false;
 for(const m of many('mark[data-note]',copy))m.replaceWith(...m.childNodes);
 for(const m of [copy,...many('[data-whole]',copy)]){m.classList.remove('ncomment');m.removeAttribute('data-whole');m.style.removeProperty('--ink')}
 const ix=[ctx,...many(selector.replaceAll('section ',''),ctx)].indexOf(el);
 const target=[copy,...many(selector.replaceAll('section ',''),copy)][ix];
 if(target)highlight(target,start,r);
 for(const d of [copy,...many('details',copy)])if(d.matches('details'))d.open=true;
 for(const m of many('.translate,.ref,a,.pagebox,script,style,input',copy))m.remove();
 for(const m of many('.opt',copy))m.classList.remove('right','wrong');
 if(copy.matches('.q')){one('summary',copy).textContent='答案与解析';for(const m of many('.cn',copy))m.hidden=false}
 r.snapshot=copy.outerHTML;editor(r,x,y)
}
if(pages.test(file)){
 hideButton=btn(nav,'隐藏标记',()=>save([{id:'hide',value:!hidden}]));hideButton.className='nbtn';
 let current;
 const marked='mark[data-note],[data-whole]';
 const record=e=>items.find(i=>i.id===(e.dataset.note||e.dataset.whole));
 document.addEventListener('pointermove',e=>{
 if(star.contains(e.target)||!pop.hidden)return;
 const m=e.target.closest(marked),note=m&&!hidden&&record(m)?.note;
 if(note){tip.textContent=note;place(tip,e.clientX+12,e.clientY+20)}else tip.hidden=true;
 let el=e.target.closest(selector);
 if(e.buttons){star.hidden=true;return}
 if(!star.hidden){const b=star.getBoundingClientRect();if(e.clientX>=b.left-12&&e.clientX<=b.right+2&&e.clientY>=b.top-4&&e.clientY<=b.bottom+4)return}
 if(!el||el.matches('section')||hidden||e.target.closest('dialog,.pagebox')){star.hidden=true;return}
 current=el.closest('.exercise,.q')||el.closest('details')||el.closest('figure,table')||el;
 if(el.matches('img,.katex,.katex-display,.eq'))current=el;
 const box=current.getBoundingClientRect();
 
 place(star,box.right-1,Math.max(62,box.top,Math.min(e.clientY-14,box.bottom-28)))
 });
 star.onclick=e=>create(current,null,e.clientX,e.clientY);
 function selection(){
 const s=getSelection();if(!s.rangeCount||s.isCollapsed||!s.toString().trim())return;
 const range=s.getRangeAt(0);let node=range.commonAncestorContainer;if(node.nodeType===3)node=node.parentElement;
 if(hidden||!node.closest('section')||node.closest('dialog'))return;
 const box=range.getBoundingClientRect();
 let el=node.closest(selector);
 if(node.closest('.katex'))return create(node.closest('.katex'),null,box.left,box.bottom+4);
 if(!el)return;
 create(el,range,box.left,box.bottom+4)
 }
 document.addEventListener('mouseup',e=>{if(!pop.contains(e.target)&&e.target!==star&&e.button===0)setTimeout(selection,0)});
 let timer;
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
 document.addEventListener('keyup',e=>{if(e.shiftKey)selection()});
 document.addEventListener('click',e=>{
 if(!getSelection().isCollapsed&&e.target.closest('section')){e.preventDefault();e.stopPropagation();return}
 const m=e.target.closest(marked);if(!m||hidden||!record(m))return;
 if(!m.dataset.note&&e.target.closest('button,a,summary,input,img'))return;
 e.preventDefault();e.stopPropagation();editor(record(m),e.clientX,e.clientY)
 },true);
 function jump(){
 if(!location.hash.startsWith('#note-'))return;
 const id=location.hash.slice(6);
 const m=many(marked).find(e=>(e.dataset.note||e.dataset.whole)===id);
 if(!m){alert('原文位置已变化，请在复习本查看保留的内容。');return}
 for(let p=m;p;p=p.parentElement){if(p.matches('details'))p.open=true;if(p.matches('.cn'))p.hidden=false;if(p.matches('.q')&&p.hidden)one('#retry')?.click()}
 m.scrollIntoView({block:'center'});m.classList.add('nflash');setTimeout(()=>m.classList.remove('nflash'),2200)
 }
 window.addEventListener('hashchange',jump);await load();await syncNow();jump();return
}
if(!book){await syncNow();return}
// Only restore inert study content, including local illustrations and KaTeX.
function restore(r){
 const t=document.createElement('template');t.innerHTML=r.snapshot;
 for(const e of many('*',t.content)){
 if(!/^(article|div|p|details|summary|mark|figure|figcaption|img|table|thead|tbody|tfoot|tr|td|th|caption|colgroup|col|ul|ol|li|h[1-6]|span|small|strong|b|em|i|s|u|br|hr|sub|sup|font|header|button|pre|code|blockquote|svg|path|line)$/i.test(e.localName)){e.remove();continue}
 for(const a of [...e.attributes]){
 if(['class','alt','colspan','rowspan','open','d','viewBox','preserveAspectRatio','width','height','x1','x2','y1','y2','stroke','stroke-width'].includes(a.name)&&!/(url|var)\s*\(/i.test(a.value))continue;
 if(a.name==='style'&&/^[a-z0-9:;. %,+\-]*$/i.test(a.value))continue;
 if(a.name==='src'&&e.localName==='img'&&/^data:image\/(png|jpeg|gif|webp);base64,/i.test(a.value))continue;
 if(a.name==='src'&&e.localName==='img'&&/^assets\/[\w\-/]+\.(webp|png|jpg|jpeg)$/i.test(a.value))continue;
 if(a.name==='data-note'||a.name==='data-whole'){e.setAttribute(a.name,r.id);continue}
 e.removeAttribute(a.name)
 }
 if(e.matches('button'))e.disabled=true;
 }
 for(const m of many('[data-note],[data-whole]',t.content))ink(m,r);
 return t.content
}
let recall=false,index=0,revealed=false;
const chapter=one('#chapter'),kind=one('#kind'),status=one('#status'),view=one('#view'),order=one('#order'),query=one('#query'),entries=one('#entries');
function choices(el,opts){let value=el.value;el.replaceChildren();for(const [k,v] of opts)el.add(new Option(v,k));el.value=value;if(el.selectedIndex<0)el.selectedIndex=0}
function render(){
 choices(chapter,[['','全部章节'],...new Map(items.map(i=>[i.page,i.title]).sort())]);
 choices(kind,[['','全部标记'],...names.map((n,i)=>[String(i),n]),['fav','★ 收藏'],['note','有批注']]);
 const list=items.filter(i=>(!chapter.value||chapter.value===i.page)&&(!kind.value||(kind.value==='fav'?i.fav:kind.value==='note'?i.note:String(i.color)===kind.value))&&(status.selectedIndex===2||Number(i.done)===status.selectedIndex)&&[i.quote,i.note,i.heading,i.base].join(' ').toLowerCase().includes(query.value.trim().toLowerCase()));
 list.sort((a,b)=>order.selectedIndex?b.time-a.time:a.page.localeCompare(b.page)||a.index-b.index||a.start-b.start);
 entries.replaceChildren();index=Math.min(index,Math.max(0,list.length-1));
 one('#mode').textContent=recall?'电子笔记':'主动回忆';view.hidden=recall;
 one('#count').textContent=recall&&list.length?(index+1)+' / '+list.length:'共 '+list.length+' 条';
 if(!list.length){add(entries,'p',items.length?'当前筛选下没有笔记。':'在章节正文中选中文字，或点段落右侧的 ☆ 标记整块内容。悬停可读批注，点击可编辑。');return}
 function move(n){index=(index+n+list.length)%list.length;revealed=false;render();scrollTo(0,0)}
 for(const r of recall?[list[index]]:list){
 const card=add(entries,'div','','nentry'),meta=add(card,'div','','nmeta nrow');
 ink(add(meta,'span','','ndot'),r);add(meta,'span',(names[r.color]||'笔记')+(r.fav?' ★':'')+'　'+r.title+' · '+r.heading);
 const body=add(card,'div','','nbody');
 if(recall&&!revealed){
 const frag=restore(r),root=frag.firstElementChild;
 if(root?.matches('.q')){for(const el of many('details,.cn',root))el.remove();body.append(frag)}
 else if(root?.matches('.exercise')){for(const el of many('details',root).slice(1))el.remove();body.append(frag)}
 else if(root?.matches('details'))body.append(one('summary',root)?.cloneNode(true)||'请回忆这一知识点');
 else if(r.whole&&root?.querySelector('[data-whole]')&&!root.matches('figure,table')){
 const blank=root.querySelector('[data-whole]');blank.replaceWith('〔 请补全公式 〕');body.append(frag)
 }
 else if(!r.whole){for(const m of many('mark',frag))m.textContent='〔　　　〕';body.append(frag)}
 else{if(r.cue)add(body,'strong',r.cue);add(body,'p','请回忆这一处的内容，写出关键结论或公式。');if(r.tag==='P'||r.tag==='LI')add(body,'p',r.quote.slice(0,Math.min(16,Math.floor(r.quote.length/3)))+'…')}
 }else{
 if(!recall&&view.selectedIndex)body.textContent=r.quote;else body.append(restore(r));
 if(r.note)add(card,'blockquote',r.note)
 }
 const tools=add(card,'div','','nrow');
 if(recall)btn(tools,'上一条',()=>move(-1));
 if(recall&&!revealed)btn(tools,'显示答案',()=>{revealed=true;render()});
 else{
 add(tools,'a','返回原文').href=r.page+'#note-'+r.id;
 btn(tools,'编辑',e=>editor(r,e.clientX,e.clientY,true));
 btn(tools,r.done?'恢复待复习':'已掌握',()=>{revealed=false;save([{...r,done:!r.done}])});
 if(recall)for(const label of ['没想出来','有点模糊'])btn(tools,label,async()=>{await save([{...r,done:false,recall:label}]);move(1)});
 else if(r.recall&&!r.done)add(tools,'small',r.recall)
 }
 if(recall)btn(tools,'下一条',()=>move(1))
 }
}
one('#filters').oninput=()=>{index=0;revealed=false;render()};
one('#mode').onclick=()=>{recall=!recall;revealed=false;index=0;render()};
one('#settings').onclick=e=>{
 pop.replaceChildren();add(pop,'strong','颜色名称');
 const fields=names.map((n,i)=>{const row=add(pop,'label','','nrow');ink(add(row,'span','','ndot'),{color:i});const a=add(row,'input');a.value=n;a.maxLength=16;return a});
 btn(pop,'保存名称',()=>save([{id:'names',value:fields.map((a,i)=>a.value.trim()||names[i])}]));
 add(pop,'p','笔记和答题进度自动同步。可导入本地版的笔记备份。');
 btn(pop,'导出备份',()=>{let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({version:1,names,items})],{type:'application/json'}));a.download='金融工程复习本-'+new Date().toISOString().slice(0,10)+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)});
 const input=add(pop,'input');input.type='file';input.hidden=true;input.accept='.json';
 btn(pop,'合并导入',()=>input.click());
 input.onchange=async()=>{
 try{const data=JSON.parse(await input.files[0].text());
 if(data.version!==1||!Array.isArray(data.names)||data.names.length!==5||!data.names.every(n=>typeof n==='string')||!Array.isArray(data.items)||!data.items.every(r=>/^[\da-f-]{36}$/.test(r.id)&&pages.test(r.page)&&['quote','base','snapshot','note','title','heading'].every(k=>typeof r[k]==='string')&&Number.isInteger(r.index)&&Number.isInteger(r.start)&&Number.isInteger(r.color)&&r.color>=-1&&r.color<=4&&typeof r.done==='boolean'))throw Error();
 const fresh=data.items.filter(r=>!items.some(i=>i.id===r.id));
 if(confirm('新增 '+fresh.length+' 条，保留已有笔记。'+(!items.length?'同时恢复颜色名称。':'')))save(items.length?fresh:[...fresh,{id:'names',value:data.names}])
 }catch{alert('无法读取，请使用复习本导出的 JSON 文件。')}
 };
 place(pop,e.clientX-270,e.clientY+18)
};
await load();await syncNow()
})()

