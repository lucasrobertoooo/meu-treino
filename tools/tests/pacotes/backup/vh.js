/* Harness com relogio VIRTUAL e o Worker de verdade (copia) rodando sobre um KV falso que conta operacoes. */
const fs=require('fs'), path=require('path'); const {JSDOM}=require('jsdom');
const DIR=process.env.VERSAO||'fix'; const NS={his:'meutreino',hers:'treinoela'};
const HTML={his:process.env.HIS||path.join(__dirname,'../../../../../MeuTreino/index.html'),hers:process.env.HERS||path.join(__dirname,'../../../../../Treino-Ela/index.html')};
const cache={}; const html=a=>cache[a]||(cache[a]=fs.readFileSync(HTML[a],'utf8'));
let voando=0;   // pedidos ao servidor em andamento: o relógio virtual espera por eles
const conta=f=>Object.assign(async(...a)=>{ voando++; try{ return await f(...a); }finally{ voando--; } },f);
class Relogio{ constructor(t){ this.t=t; this.f=[]; this.n=1; }
  set(fn,ms,rep,args){ const id=this.n++; this.f.push({id,at:this.t+Math.max(rep?1:0,+ms||0),fn,rep:rep?Math.max(1,+ms||1):0,args}); return id; }
  clr(id){ this.f=this.f.filter(x=>x.id!==id); }
  async flush(){ for(let i=0;i<6||(voando>0&&i<4000);i++) await new Promise(r=>setImmediate(r)); if(voando===0) for(let i=0;i<3;i++) await new Promise(r=>setImmediate(r)); }
  async avanca(ms){ const fim=this.t+ms; for(;;){ let b=null; for(const x of this.f) if(x.at<=fim&&(!b||x.at<b.at||(x.at===b.at&&x.id<b.id))) b=x; if(!b) break; this.t=Math.max(this.t,b.at); if(b.rep) b.at=this.t+b.rep; else this.clr(b.id); try{ typeof b.fn==='function'&&b.fn(...(b.args||[])); }catch(e){ (this.erros=this.erros||[]).push(String(e&&e.stack||e)); } if(!b.rep||b.rep>=5000) await this.flush(); } this.t=fim; await this.flush(); } }
function storage(seed,quota){ const m=new Map(Object.entries(seed||{})); const tot=()=>{let n=0;for(const[k,v]of m)n+=k.length+v.length;return n;};
  return {getItem:k=>m.has(k)?m.get(k):null,setItem(k,v){ v=String(v); if(quota){ const a=tot()-(m.has(k)?k.length+m.get(k).length:0)+k.length+v.length; if(a>quota.max){ const e=new Error('QuotaExceededError'); e.name='QuotaExceededError'; throw e; } } m.set(k,v); },removeItem:k=>m.delete(k),clear:()=>m.clear(),key:i=>[...m.keys()][i]||null,get length(){return m.size;},_map:m,_tot:tot}; }
function idb(store){ store=store||new Map(); const q=f=>{const r={};queueMicrotask(()=>{try{r.result=f();r.onsuccess&&r.onsuccess({target:r});}catch(e){r.error=e;r.onerror&&r.onerror({target:r});}});return r;};
  const os={get:k=>q(()=>store.get(k)),put:(v,k)=>q(()=>{store.set(k,v);return k;}),delete:k=>q(()=>{store.delete(k)}),clear:()=>q(()=>store.clear()),getAll:()=>q(()=>[...store.values()]),getAllKeys:()=>q(()=>[...store.keys()]),openCursor:()=>q(()=>null),count:()=>q(()=>store.size)};
  const db={objectStoreNames:{contains:()=>true},createObjectStore:()=>os,transaction:()=>{const tx={objectStore:()=>os};setImmediate(()=>tx.oncomplete&&tx.oncomplete());return tx;},close(){}};
  return {open:()=>{const r={result:db};queueMicrotask(()=>{r.onupgradeneeded&&r.onupgradeneeded({target:r});r.onsuccess&&r.onsuccess({target:r});});return r;},deleteDatabase:()=>q(()=>{}),_store:store}; }
/* KV: conta get/put/delete/list; opcional: cota de list */
async function worker(rel,arq){ const f=arq||process.env.WORKER||path.join(__dirname,'../../../../push-worker/src/index.js'); const tmp=path.join(require('os').tmpdir(),'.w'+process.pid+'_'+Math.random().toString(36).slice(2)+'.mjs');
  fs.writeFileSync(tmp,'const __D=globalThis.Date; let __agora=()=>__D.now(); export const __set=f=>{__agora=f}; const Date=class extends __D{constructor(...a){a.length?super(...a):super(__agora())} static now(){return __agora()}};\n'+fs.readFileSync(f,'utf8'));
  const M=await import(tmp); fs.unlinkSync(tmp); M.__set(()=>rel.t); const m=new Map(), ops={get:0,put:0,delete:0,list:0}; const env={SHARED_TOKEN:'tok'};
  env.KV={get:async(k,t)=>{ops.get++;const v=m.get(k);return v===undefined?null:t==='json'?JSON.parse(v):v},put:async(k,v)=>{ops.put++;m.set(k,String(v))},delete:async k=>{ops.delete++;m.delete(k)},list:async({prefix})=>{ops.list++;if(env.semList)throw new Error('KV list() limit exceeded for the day.');return{keys:[...m.keys()].filter(k=>k.startsWith(prefix)).map(name=>({name})),list_complete:true}}};
  const h=async(u,o)=>{ if(h.fora) throw new TypeError('Load failed'); u=String(u); if(!/w\.test/.test(u)) return new Response('nf',{status:404}); o=o||{}; const r=await M.default.fetch(new Request(u,{method:o.method||'GET',headers:o.headers,body:o.body}),env,{waitUntil(){}}); if((o.method||'GET')==='PUT') h.puts.push({t:rel.t,u,st:r.status,n:o.body.length}); else h.gets.push({t:rel.t,u}); return r; };
  h.puts=[];h.gets=[];h.kv=m;h.ops=ops;h.env=env; h.idx=ns=>JSON.parse(m.get('bk:'+ns+':index')||'[]'); h.corpo=(ns,id)=>{const v=m.get('bk:'+ns+':'+id);return v?JSON.parse(v):null}; h.copias=ns=>h.idx(ns).map(x=>({...x,o:h.corpo(ns,x.id)})); return h; }
async function abre(app,rel,o){ o=o||{}; const errors=[]; const st=o.st||storage(o.seed,o.quota); const RD=Date;
  const dom=new JSDOM(html(app),{runScripts:'dangerously',pretendToBeVisual:false,url:'https://lucasrobertoooo.github.io/x/',beforeParse(w){
    Object.defineProperty(w,'localStorage',{value:st,configurable:true}); Object.defineProperty(w,'sessionStorage',{value:storage({}),configurable:true}); w.indexedDB=o.idb||idb();
    const vivo=()=>!w._fechado; w.setTimeout=(f,ms,...a)=>rel.set((...b)=>vivo()&&f(...b),ms,false,a); w.setInterval=(f,ms,...a)=>rel.set((...b)=>vivo()&&f(...b),ms,true,a); w.clearTimeout=w.clearInterval=i=>rel.clr(i); w.requestAnimationFrame=f=>w.setTimeout(()=>f(rel.t),16); w.cancelAnimationFrame=i=>rel.clr(i);
    class FD extends w.Date{constructor(...a){a.length?super(...a):super(rel.t)} static now(){return rel.t}} w.Date=FD;
    { const f=o.fetch||(async()=>new Response('nf',{status:404})); w.fetch=conta(async(...a)=>{ const r=await f(...a); if(r&&r.json){ const j=r.json.bind(r); try{ Object.defineProperty(r,'json',{value:conta(j),configurable:true}); }catch(e){} } return r; }); }
    Object.defineProperty(w.navigator,'serviceWorker',{value:{register:()=>Promise.resolve({}),addEventListener(){},getRegistrations:async()=>[],ready:Promise.resolve({pushManager:{getSubscription:async()=>null}})},configurable:true});
    w.matchMedia=()=>({matches:false,addListener(){},removeListener(){},addEventListener(){},removeEventListener(){}}); w.scrollTo=()=>{}; w._al=[]; w.alert=m=>w._al.push(String(m)); w.confirm=m=>{w._al.push('C:'+m);return o.confirm!==false}; w.prompt=(m,d)=>{w._al.push('P:'+m);return w._prompt!==undefined?w._prompt:(d||'1')}; w.Notification=undefined;
    w.console.error=()=>{}; w.console.log=()=>{}; w.console.warn=()=>{};
    w.HTMLCanvasElement.prototype.getContext=()=>null; w.addEventListener('error',e=>{errors.push(e.error?String(e.error.stack||e.error).split('\n').slice(0,2).join(' '):String(e.message)); e.preventDefault&&e.preventDefault();}); }});
  const w=dom.window; w._errors=errors; w._st=st; w._ls=k=>{const v=st.getItem(NS[app]+'_'+k+'_v1');return v?JSON.parse(v):null}; w._fecha=()=>{w._fechado=true; w.close();}; await rel.flush(); return w; }
/* a tela de ligar a nuvem mudou; os testes ligam por aqui */
const ligar=w=>w.eval("ST.meta.workerUrl='https://w.test';ST.meta.workerToken='tok';saveK('meta',true);sincronizarNuvem('config')"), desligar=w=>w.eval("delete ST.meta.workerUrl;delete ST.meta.workerToken;saveK('meta',true)");
module.exports={ligar,desligar,Relogio,storage,idb,worker,abre,NS,DIR};
