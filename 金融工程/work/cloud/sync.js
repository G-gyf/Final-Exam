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
