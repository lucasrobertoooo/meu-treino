/* Mundo simulado: relogio virtual, telefone (visivel/congelado/morto), rede (atraso, queda), Worker real do arquivo, sw.js real. */
const fs=require('fs'),vm=require('vm'),path=require('path');
const {JSDOM}=require('jsdom');
const NS={his:'meutreino',hers:'treinoela'},PASTA={his:'MeuTreino',hers:'Treino-Ela'};
const M_acorda={n:0,v:0};const flush=async()=>{for(let i=0;i<4;i++)await new Promise(r=>setImmediate(r));};
class Relogio{constructor(t){this.t=t;this.q=[];this.n=1;}
 add(fn,ms,rep,dono){const id=this.n++;this.q.push({id,at:this.t+Math.max(0,+ms||0),fn,rep:rep?Math.max(10,+ms||0):0,dono});return id;}
 del(id){const i=this.q.findIndex(x=>x.id===id);if(i>=0)this.q.splice(i,1);}
 async vai(ms){const fim=this.t+ms;await flush();for(;;){const c=this.q.filter(x=>x.at<=fim&&!(x.dono&&x.dono.parado)).sort((a,b)=>a.at-b.at||a.id-b.id)[0];if(!c)break;this.t=Math.max(this.t,c.at);if(c.rep)c.at=this.t+c.rep;else this.del(c.id);try{c.fn();}catch(e){if(process.env.V)console.error(e);}await new Promise(r=>setImmediate(r));if(!c.rep||c.rep>=1000||M_acorda.n!==M_acorda.v){M_acorda.v=M_acorda.n;await flush();}}
  this.t=fim;await flush();}
}
function dateDe(R,Base){return class extends Base{constructor(...a){a.length?super(...a):super(R.t);}static now(){return R.t;}};}
function mkKV(R,cota,cache){const c=new Map(),m=new Map(),n={list:0,put:0,del:0,get:0};return{m,n,get:async(k,t)=>{n.get++;let v=m.get(k);if(cache){const x=c.get(k);if(x&&R.t-x.t<60000)v=x.v;else c.set(k,{t:R.t,v});}return v===undefined?null:t==='json'?JSON.parse(v):v;},put:async(k,v)=>{if(++n.put>cota.put)throw Error('KV put() limit exceeded for the day.');m.set(k,v);},delete:async k=>{if(++n.del>cota.del)throw Error('KV delete() limit exceeded');m.delete(k);},list:async({prefix})=>{if(++n.list>cota.list)throw Error('KV list() limit exceeded for the day.');return{keys:[...m.keys()].filter(k=>k.startsWith(prefix)).sort().map(name=>({name}))};}};}
/* DO falso: um objeto por nome, um alarme por objeto; setAlarm substitui; alarm() no horario (+atrasoDO). */
function mkDO(R,Classe,env,atrasoDO,op={}){const objs=new Map();return{objs,idFromName:n=>n,get:n=>{if(!objs.has(n)){const st=new Map();let al=null,tid=null;const storage={get:async k=>st.has(k)?JSON.parse(st.get(k)):undefined,put:async(k,v)=>{st.set(k,JSON.stringify(v));},delete:async k=>st.delete(k),deleteAll:async()=>{st.clear();},getAlarm:async()=>al,setAlarm:async t=>{al=+t;if(tid)R.del(tid);tid=R.add(()=>{al=null;tid=null;const roda=(k)=>Promise.resolve(o.alarm()).catch(e=>{if(k<6)R.add(()=>roda(k+1),2000*2**k);});fila=op.doSolto?(roda(0),fila):fila.then(()=>roda(0));},Math.max(0,al-R.t)+atrasoDO());},deleteAlarm:async()=>{al=null;if(tid)R.del(tid);tid=null;}};
   let fila=Promise.resolve();const o=new Classe({storage,blockConcurrencyWhile:f=>f()},env);
   objs.set(n,{o,storage,alarme:()=>al,fetch:(u,i)=>{const p=fila.then(()=>o.fetch(new Request(u,i)));fila=p.catch(()=>{});return p;}});}return objs.get(n);}};}
exports.mundo=async(op={})=>{
 const R=new Relogio(op.agora||Date.parse('2027-01-05T18:00:07-03:00'));const base=op.base||__dirname+'/velho';
 const M={R,avisos:[],reqs:[],rede:{lat:()=>120,cai:()=>false},erros:[]};
 const cota=Object.assign({list:1e9,put:1e9,del:1e9},op.cota);const KV=mkKV(R,cota,op.kvCache);M.KV=KV;
 // ---- Worker real
 let src=fs.readFileSync(op.worker||(op.base&&require('fs').existsSync(op.base+'/x')?op.base:__dirname+'/velho')+'/MeuTreino/push-worker/src/index.js','utf8').replace(/export default/,'module.exports.default =').replace(/export class (\w+)/g,'module.exports.$1 = class $1').replace(/import .*cloudflare:workers.*\n/,'');
 const W={module:{exports:{}},Response,Request,URL,TextEncoder,crypto:op.cripto?crypto:{randomUUID:()=>crypto.randomUUID(),subtle:{importKey:async()=>1,sign:async()=>new ArrayBuffer(64),digest:(...a)=>crypto.subtle.digest(...a)}},atob,btoa,console:{log(){},error(...a){M.erros.push(a.join(' '));},warn(){}},Date:dateDe(R,Date),Math,JSON,Number,String,Promise,Set,Map,Uint8Array,Array,Object,Error,parseInt,
  setTimeout:(f,ms)=>ms>30000?-1:R.add(f,ms),clearTimeout:i=>R.del(i),   // waitUntil: morre 30 s depois da resposta
  fetch:async(u)=>{const l=M.rede.apns?M.rede.apns():200;if((M.apnsStatus||201)<400)R.add(()=>M.push(String(u)),l);return new Response('',{status:M.apnsStatus||201});}};
 vm.runInNewContext(src,W);const Wk=W.module.exports.default;
 const kp=await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},true,['sign']);const jw=await crypto.subtle.exportKey('jwk',kp.privateKey);const raw=Buffer.from(await crypto.subtle.exportKey('raw',kp.publicKey)).toString('base64url');
 const env={KV,SHARED_TOKEN:'t',VAPID_PUBLIC_KEY:raw,VAPID_PRIVATE_KEY:jw.d,VAPID_SUBJECT:'mailto:a@b.c'};M.env=env;
 if(W.module.exports.Descanso){env.DESCANSO=mkDO(R,W.module.exports.Descanso,env,op.atrasoDO||(()=>30),op);M.DO=env.DESCANSO;}
 M.Wk=Wk;const HASH='abababababababab';KV.m.set('sub:'+HASH,JSON.stringify({endpoint:'https://web.push.apple.com/Qx'}));
 if(!op.semCron){const cron=()=>{Promise.resolve(Wk.scheduled&&Wk.scheduled({},env,{waitUntil(){}})).catch(e=>M.erros.push('cron '+e.message));};R.add(function t(){cron();R.add(t,60000);},60000-(R.t%60000));}
 M.pendentes=()=>{const a=[...KV.m.keys()].filter(k=>k.startsWith('pending:')).map(k=>+k.split(':')[1]);if(M.DO)for(const o of M.DO.objs.values())if(o.alarme())a.push(o.alarme());return a.sort();};
 // ---- telefone
 const store=new Map();const app=op.app||'his',ns=NS[app];
 store.set(ns+'_meta_v1',JSON.stringify({workerUrl:'https://w.test',workerToken:'t',pushHash:HASH,cicloComum:'2026-11-16',mesoDesde:'2026-11-16',progVer:'2026-11-15',...(op.meta||{})}));
 M.tela=[];const bandeja=M.bandeja=[];let nid=0;
 const reg={showNotification:async(t,o={})=>{M_acorda.n++;const n={id:++nid,title:t,tag:o.tag||'',at:R.t,de:M._de||'local',close(){const i=bandeja.indexOf(n);if(i>=0)bandeja.splice(i,1);}};if(op.android){const v=bandeja.findIndex(x=>x.tag&&x.tag===n.tag);if(v>=0)bandeja.splice(v,1);}bandeja.push(n);M.avisos.push({t:R.t,de:n.de,vis:M.vis()});},getNotifications:async(f={})=>(M_acorda.n++,bandeja).filter(n=>!f.tag||n.tag===f.tag),pushManager:{getSubscription:async()=>null}};
 // sw.js real
 const h={};const swCtx={URL,Promise,setTimeout,console,Response,caches:{open:async()=>({match:async()=>undefined,put:async()=>{}}),keys:async()=>[]},location:{origin:'https://x'},fetch:async()=>{throw 1}};swCtx.self={addEventListener:(n,f)=>h[n]=f,registration:reg,clients:{matchAll:async()=>M.vivo?[{url:'https://lucasrobertoooo.github.io/meu-treino/',visibilityState:M.vis()?'visible':'hidden'}]:[],claim(){}},skipWaiting(){}};
 vm.runInNewContext(fs.readFileSync(base+'/'+PASTA[app]+'/sw.js','utf8'),swCtx);
 M.push=u=>{M._de='push';const ps=[];h.push({data:null,waitUntil:p=>ps.push(p)});Promise.all(ps).catch(e=>M.erros.push('sw '+e.message));setImmediate(()=>{M._de='local';});};
 let dono=null,w=null;M.vivo=false;M.vis=()=>M.vivo&&!M.hidden;M.hidden=false;
 M.abre=async()=>{dono={parado:false};M.hidden=false;M.vivo=true;const meu=dono;
  const dom=new JSDOM(fs.readFileSync(base+'/'+PASTA[app]+'/index.html','utf8'),{runScripts:'dangerously',pretendToBeVisual:false,url:'https://lucasrobertoooo.github.io/x/',beforeParse(w){
   const ls={getItem:k=>store.has(k)?store.get(k):null,setItem:(k,v)=>store.set(k,String(v)),removeItem:k=>store.delete(k),clear(){store.clear()},key:i=>[...store.keys()][i]||null,get length(){return store.size}};
   Object.defineProperty(w,'localStorage',{value:ls});Object.defineProperty(w,'sessionStorage',{value:{getItem:()=>null,setItem(){},removeItem(){}}});
   w.Date=dateDe(R,w.Date);w.setTimeout=(f,ms,...a)=>R.add(()=>{if(meu.morto)return;f(...a)},ms,0,meu);w.setInterval=(f,ms)=>R.add(()=>{if(!meu.morto)f()},ms,1,meu);w.clearTimeout=w.clearInterval=i=>R.del(i);w.requestAnimationFrame=f=>R.add(f,16,0,meu);
   Object.defineProperty(w.document,'visibilityState',{get:()=>M.hidden?'hidden':'visible'});Object.defineProperty(w.document,'hidden',{get:()=>M.hidden});
   w.matchMedia=()=>({matches:false,addListener(){},addEventListener(){}});w.scrollTo=()=>{};w.confirm=()=>true;w.alert=()=>{};
   const N=function(){};N.permission='granted';N.requestPermission=async()=>'granted';w.Notification=N;
   Object.defineProperty(w.navigator,'serviceWorker',{value:{register:async()=>reg,ready:Promise.resolve(reg),addEventListener(){},getRegistrations:async()=>[]}});
   w.indexedDB={open(){const r={};return r;}};w.caches={open:async()=>({match:async()=>undefined}),keys:async()=>[]};
   w.HTMLCanvasElement.prototype.getContext=()=>null;
   w.AudioContext=function(){this.state='running';this.currentTime=0;const g=()=>({connect(){},gain:{setValueAtTime(){},exponentialRampToValueAtTime(){}},frequency:{},start(){},stop(){}});this.createOscillator=()=>{return g()};this.createGain=()=>{return g()};this.resume=async()=>{};};
   w.addEventListener('error',e=>M.erros.push('pagina '+(e.error&&e.error.stack||e.message)));
   w.fetch=(u,o={})=>{const U=new URL(u,'https://lucasrobertoooo.github.io/x/');if(U.host!=='w.test'||U.pathname==='/backup')return Promise.reject(new TypeError('sem rede'));
    M_acorda.n++;const r={t:R.t,p:U.pathname,b:JSON.parse(o.body||'{}')};M.reqs.push(r);const ida=M.rede.lat(),volta=M.rede.lat();r.ida=ida;
    if(M.rede.pendura&&M.rede.pendura())return new Promise((_,rej)=>{if(o.signal)o.signal.addEventListener('abort',()=>rej(new Error('abort')));});
    if(M.rede.cai())return new Promise((_,rej)=>R.add(()=>{r.st='caiu';rej(new TypeError('Load failed'));},ida));
    return new Promise((ok,rej)=>{R.add(async()=>{const x=await Wk.fetch(new Request(U,{method:o.method,headers:o.headers,body:o.body}),env,{waitUntil(p){p.catch&&p.catch(()=>{})}});r.st=x.status;const tx=await x.text();
      if(M.rede.caiVolta&&M.rede.caiVolta())return R.add(()=>rej(new TypeError('Load failed')),volta);
      R.add(()=>ok({ok:x.ok,status:x.status,json:async()=>JSON.parse(tx),text:async()=>tx}),volta);},ida);});};
  }});w=M.w=dom.window;M.eval=s=>w.eval(s);await flush();return w;};
 M.esconde=async()=>{M.hidden=true;w.document.dispatchEvent(new w.Event('visibilitychange'));await flush();if(!op.android)dono.parado=true;};
 M.volta=async()=>{M.hidden=false;dono.parado=false;w.document.dispatchEvent(new w.Event('visibilitychange'));await flush();};
 M.mata=async()=>{dono.morto=true;dono.parado=false;M.vivo=false;R.q=R.q.filter(x=>x.dono!==dono);};
 M.estado=()=>M.vivo?{s:w.eval('tState'),fim:w.eval('tEndAt'),min:w.eval('tMinimized')}:{s:'morto',fim:0};
 M.serie=k=>{const id=w.dayEx('A')[0].id;const q=x=>w.document.querySelector(`input[data-id="${id}"][data-k="${k}"][data-f="${x}"]`);if(!q('kg').value)q('kg').value='20';if(!q('reps').value)q('reps').value='10';q('reps').closest('.setrow').querySelector('.chk').click();};
 await M.abre();w.openWorkout('A');await R.vai(100);M.store=store;return M;};
