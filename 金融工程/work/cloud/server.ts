import {Database} from "bun:sqlite";
import {existsSync} from "node:fs";
import {createHash,randomBytes} from "node:crypto";
const hash=s=>createHash("sha256").update(s).digest("hex");
const db=existsSync('/data')&&process.env.RAILWAY_VOLUME_MOUNT_PATH==='/data'?new Database('/data/study.sqlite'):null;
db?.exec("PRAGMA journal_mode=WAL; CREATE TABLE IF NOT EXISTS files(path TEXT PRIMARY KEY,body BLOB,mime TEXT,etag TEXT); CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY,expiry INTEGER); CREATE TABLE IF NOT EXISTS changes(rev INTEGER PRIMARY KEY AUTOINCREMENT,id TEXT UNIQUE,body TEXT,op TEXT);");
Bun.serve({port:Number(process.env.PORT||3000),maxRequestBodySize:50000000,async fetch(req){
 const url=new URL(req.url),path=decodeURIComponent(url.pathname),post=req.method==='POST';
 function reply(body,status=200,type='text/plain;charset=utf-8',extra={}){
 return new Response(body,{status,headers:{'Content-Type':type,'Cache-Control':'private,no-store','X-Robots-Tag':'noindex, nofollow','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'self' data: blob:; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; frame-ancestors 'self'; base-uri 'none'; form-action 'self'",...extra}})}
 if(!db)return reply('waiting for volume',503);
 if(path==='/health')return reply('ok');
 if(path==='/publish'&&post&&hash(req.headers.get('authorization')||'')==='UPLOAD_HASH'){
 const buf=Buffer.from(await req.arrayBuffer()),end=buf.indexOf(10),list=JSON.parse(buf.subarray(0,end).toString());let offset=end+1;
 db.transaction(()=>{for(const [key,mime,len,digest] of list){
 const b=buf.subarray(offset,offset+len);if(hash(b)!==digest)throw Error('digest');
 db.run('INSERT OR REPLACE INTO files VALUES(?,?,?,?)',[key,b,mime,digest]);offset+=len
 }})();return reply(String(list.length))}
 if(path==='/pair'&&!post)return reply(`<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>金融工程</title><p>正在打开复习本…</p><script>
 const key=location.hash.slice(1);history.replaceState(null,'','/pair');
 fetch('/pair',{method:'POST',headers:{'X-Study':'1'},body:key}).then(r=>{if(!r.ok)throw Error();location.replace('/index.html')}).catch(()=>document.querySelector('p').textContent='请重新打开完整的私人同步链接。')
 </script>`,200,'text/html;charset=utf-8');
 if(path==='/pair'&&post&&req.headers.get('x-study')==='1'){
 if(hash(await req.text())!=='SYNC_HASH')return reply('invalid',403);
 const token=randomBytes(32).toString('hex');
 db.run('DELETE FROM sessions WHERE expiry<?',[Date.now()]);
 db.run('INSERT INTO sessions VALUES(?,?)',[hash(token),Date.now()+15552000000]);
 return reply('ok',200,'text/plain',{'Set-Cookie':'__Host-study='+token+'; Secure; HttpOnly; SameSite=Lax; Path=/; Max-Age=15552000'})}
 const token=(req.headers.get('cookie')||'').match(/(?:^|; )__Host-study=([a-f0-9]{64})/)?.[1];
 const owner=!!token&&!!db.query('SELECT 1 FROM sessions WHERE token=? AND expiry>?').get(hash(token),Date.now());
 if(!owner&&path.startsWith('/api'))return reply('private',401);
 if(path==='/api/sync'&&post&&req.headers.get('x-study')==='1'){
 const {since,ops}=await req.json();
 if(!Number.isSafeInteger(since)||!Array.isArray(ops))return reply('invalid',400);
 const conflicts=[];
 db.transaction(()=>{for(const o of ops){
 const prev=db.query('SELECT rev,op FROM changes WHERE id=?').get(o.id);
 if(prev?.op===o.op)continue;
 if(prev&&prev.rev>since){conflicts.push(o.id);continue}
 db.run('INSERT OR REPLACE INTO changes(id,body,op) VALUES(?,?,?)',[o.id,JSON.stringify(o.value),o.op])
 }})();
 const rows=db.query('SELECT rev,id,body FROM changes WHERE rev>? ORDER BY rev').all(since);
 return reply(JSON.stringify({rows,conflicts}),200,'application/json')}
 if(post||path.startsWith('/guest/'))return reply('not found',404);
 const resource=!owner&&['/assets/notes.js','/assets/book.js'].includes(path)?'/guest'+path:path;
 const f=db.query('SELECT * FROM files WHERE path=?').get(path==='/'?'/index.html':resource);
 if(!f)return reply('未找到页面',404);
 const headers={Vary:'Cookie',ETag:'"'+f.etag+'"','Cache-Control':'private,no-cache'};
 if(req.headers.get('if-none-match')===headers.ETag)return reply(null,304,f.mime,headers);
 return reply(f.body,200,f.mime,headers)
}});
