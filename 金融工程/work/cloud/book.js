
const $=x=>document.querySelector(x),all=x=>[...document.querySelectorAll(x)];
let state={};try{state=JSON.parse(localStorage['finance_v2_'+location.pathname.split('/').pop()]||'{}')}catch{}
const pageKey=location.pathname.split('/').pop(),storageKey='finance_v2_'+pageKey;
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
 

if($("#spot")){function graph(){let x=Number($('#spot').value)/100,k=1/.9;$('#rate').textContent=x.toFixed(2)+' USD';
$('#money').innerHTML=['不套保','签远期','买看涨'].map((name,i)=>{let v=[x,k,Math.min(k,x)][i];return '<div class="bar"><span>'+name+'</span><div><em style="background:'+['#b9e2d6','#eebe75','#72b9ef'][i]+';width:'+v/1.5*100+'%"></em></div><b>'+(v*1000).toFixed(2)+' 万美元</b></div>'}).join('');
$('#hint').textContent=(x>k?'欧元较贵，行权后按约定价买入。':'欧元较便宜，放弃行权，按市价买入。')+' 期权一栏未计保费。'}
$('#spot').oninput=graph;graph();
}

let range=$('.calc input');if(range)range.dispatchEvent(new Event('input'));
const dlg=$('dialog'),viewer=$('#viewer');let cur='';
function show(title,content){$('#title').textContent=title;viewer.replaceChildren(content);if(!dlg.open)dlg.showModal();dlg.scrollTop=0}
function page(key){
let a=key[0],n=+key.slice(1),z=$('#sources').dataset,limit=+z[a];if(n<1||n>limit)return;
cur=key;let el=document.createElement(a==='p'?'img':'iframe');el.src=a==='p'?'assets/pages/'+z.ch+'-'+n+'.webp':'assets/deck'+z.ch+'.html#'+n;
let name=(a==='p'?'PDF':'幻灯')+' · '+n+' / '+limit;el.title=name;show(name,el);
$('#prev').hidden=n<=1;$('#after').hidden=n>=limit;$('#title').innerHTML='<a target="_blank" href="'+z['url'+a]+'#'+(a==='p'?'page=':'')+n+'">'+name+' ↗</a>';
}
$('#prev').onclick=()=>page(cur[0]+(+cur.slice(1)-1));$('#after').onclick=()=>page(cur[0]+(+cur.slice(1)+1));
$('#close').onclick=()=>dlg.close();dlg.onclick=e=>{if(e.target===dlg)dlg.close()};
document.addEventListener('click',e=>{let el=e.target;if(el.dataset.page)page(el.dataset.page);
if(el.tagName==='IMG'){if(dlg.open)el.classList.toggle('big');else{cur='';$('#prev').hidden=$('#after').hidden=true;show(el.alt||'原图',el.cloneNode(true))}}
if(el.closest('a'))$('aside').classList.remove('open')});
document.addEventListener('keydown',e=>{if(!dlg.open||!cur)return;if(e.key==='ArrowLeft')$('#prev').click();if(e.key==='ArrowRight')$('#after').click()});
$('#side').onclick=()=>{if(innerWidth<=850){$('main').classList.remove('fold');$('aside').classList.toggle('open')}else $('main').classList.toggle('fold')};
window.addEventListener('resize',()=>{if(innerWidth<=850)$('main').classList.remove('fold')});
function active(){let current=all('section').filter(t=>t.getBoundingClientRect().top<150).pop()||$('section');all('aside a').forEach(a=>a.classList.toggle('active',a.hash==='#'+current.id))}
window.addEventListener('scroll',active);active();
function update(){let n=all('[data-unit]:checked').length;$('#progress').textContent='已掌握 '+n+' / '+$('progress').max+' 节';$('progress').value=n}
all('[data-unit]').forEach(t=>{t.checked=!!state[t.dataset.unit];t.onchange=()=>{state[t.dataset.unit]=t.checked;save();update()}});update();

if($('#quiz')){const qs=all('.q');let filter=false;
function score(){let done=qs.filter(a=>state[a.id]),right=done.filter(a=>a.dataset.a===state[a.id]);$('#score').textContent='已答 '+done.length+'/'+qs.length+' · 正确 '+right.length;qs.forEach(a=>a.hidden=filter&&(!state[a.id]||state[a.id]===a.dataset.a));$('#retry').textContent=filter?'显示全部':'只看错题 ('+(done.length-right.length)+')'}
function mark(a,v){a.querySelectorAll('.opt').forEach(t=>t.className='opt'+(v===t.dataset.v?(v===a.dataset.a?' right':' wrong'):''));a.querySelector('summary').textContent=v?(v===a.dataset.a?'答对了 · 查看解析':'再想想 · 查看解析'):'查看答案与解析'}
qs.forEach(a=>{mark(a,state[a.id]);a.querySelectorAll('.opt').forEach(t=>t.onclick=()=>{state[a.id]=t.dataset.v;save();mark(a,t.dataset.v);score()});a.querySelector('.translate').onclick=()=>a.querySelectorAll('.cn').forEach(t=>t.hidden=!t.hidden)});
window.refreshQuiz=()=>{qs.forEach(a=>mark(a,state[a.id]));score()};$('#retry').onclick=()=>{filter=!filter;score();$('#quiz').scrollIntoView()};
$('#reset').onclick=()=>{if(confirm('清空本章所有题的作答记录？')){qs.forEach(a=>{delete state[a.id];mark(a);a.querySelector('details').open=false});filter=false;save();score()}};score();

}

all('table').forEach(t=>{if(t.closest('dialog,.rawbox,.ans'))return;let box=document.createElement('div');box.className='tbl';t.replaceWith(box);box.append(t)});
window.mathErrors=[];renderMathInElement(document.body,{delimiters:[{left:'$$',right:'$$',display:true},{left:'$',right:'$',display:false}],ignoredClasses:['rawbox','ans','q','source','exercise'],strict:false,trust:false,errorCallback:(m)=>window.mathErrors.push(m)});
function reveal(){let e=document.getElementById(decodeURIComponent(location.hash.slice(1)));if(!e)return;
if(e.matches('.exercise')&&e.querySelector('details .raw'))e.querySelector('details .raw').closest('details').open=true;
if(e.matches('.exercise')&&e.querySelector('details .raw'))e.querySelector('details .raw').closest('details').open=true;
if(e.matches('.exercise')&&e.querySelector('details .raw'))e.querySelector('details .raw').closest('details').open=true;
let node=e.parentElement;while(node){if(node.tagName==='DETAILS')node.open=true;node=node.parentElement}
if(e.classList.contains('q')&&e.hidden)$('#retry').click();e.scrollIntoView()}
window.addEventListener('hashchange',reveal);window.addEventListener('load',reveal);
