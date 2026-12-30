/* Fotos: nenhum exercício visível sem foto, arquivo existe, tem crédito, foi conferida a olho, e o app se vira sem sinal. */
const {load,APPS}=require('./harness'), fs=require('fs'), path=require('path'), CONF=require('./fotos-conferidas.json');
let n=0,f=0; const ok=(c,m,x)=>{ n++; if(!c){ f++; console.log('  ✗',m,x===undefined?'':JSON.stringify(x).slice(0,500)); } };
(async()=>{ for(const app of ['his','hers']){
  console.log('=====',app); const w=await load(app,{},{}); await w._tick(80); const dir=path.dirname(APPS[app]);
  const nomes=JSON.parse(w.eval(`JSON.stringify((()=>{const s=new Set(); for(const P of (typeof WK_GYM!=='undefined'?[WK_GYM,WK_CASA]:[WK])) for(const d in P) for(const e of P[d].ex) s.add(e.n);
    for(const x of bancoTodos()) s.add(x.n); for(const t in HOME_SESSIONS) for(const e of HOME_SESSIONS[t].ex) s.add(e.n); return [...s];})())`));
  const mapa=JSON.parse(w.eval('JSON.stringify(PHOTO_LOCAL)')), topo=JSON.parse(w.eval('JSON.stringify([...FOTO_TOPO])'));
  ok(nomes.length>50,'achou os exercícios (programa, casa, banco, sessões)',nomes.length);
  const sem=nomes.filter(x=>!mapa[x]); ok(!sem.length,'nenhum exercício sem foto',sem);
  const locais=[...new Set(Object.values(mapa))].filter(x=>!x.includes('/'));
  ok(locais.every(x=>fs.existsSync(dir+'/img/'+x)),'todo arquivo existe',locais.filter(x=>!fs.existsSync(dir+'/img/'+x)));
  ok(locais.every(x=>fs.statSync(dir+'/img/'+x).size>3000),'nenhum arquivo vazio');
  const cred=fs.readFileSync(dir+'/CREDITS.md','utf8'), semCred=locais.filter(x=>!cred.includes(x)); ok(!semCred.length,'toda foto do repositório tem linha no CREDITS.md',semCred);
  ok(topo.every(x=>mapa[x]),'FOTO_TOPO só tem nome que existe',topo.filter(x=>!mapa[x]));
  // foto que falha não some de vez
  w.eval("document.body.insertAdjacentHTML('beforeend','<div id=tf class=photo>'+fotoTag(Object.keys(PHOTO_LOCAL)[0])+'<a class=ph-fallback></a></div>')");
  const c=w.document.getElementById('tf'), i=c.querySelector('img'), u=i.getAttribute('src'); w.fotoFalhou(i);
  ok(c.classList.contains('noimg')&&!c.querySelector('img'),'sem sinal: mostra o aviso'); ok(!/Sem foto/.test(c.textContent),'e não diz que o exercício não tem foto',c.textContent);
  if(w.fotosDeVolta) w.fotosDeVolta(u); ok(c.querySelector('img')&&!c.classList.contains('noimg'),'sinal voltou: a foto reaparece sem reabrir o treino');
  // par exercício + arquivo conferido a olho: trocou a foto, confere e atualiza a lista
  const par=CONF[app]; ok(nomes.filter(x=>mapa[x]).every(x=>par.ok[x]===mapa[x]||(par.pendente[x]||[])[0]===mapa[x]),'toda foto em uso foi conferida (fotos-conferidas.json)',nomes.filter(x=>mapa[x]&&par.ok[x]!==mapa[x]&&(par.pendente[x]||[])[0]!==mapa[x]));
  ok(!Object.values(mapa).some(x=>CONF.reprovadas.includes(x)),'nenhuma foto reprovada em uso',Object.values(mapa).filter(x=>CONF.reprovadas.includes(x)));
  const pend=nomes.filter(x=>(par.pendente[x]||[])[0]===mapa[x]); if(pend.length) console.log('  a gerar ('+pend.length+'):',pend.join('; '));
  // sinal voltou sem o evento 'online' (iPhone "conectado" e sem dados): a foto volta sozinha. Relógio 1000x mais rápido.
  { const guard=new Map(), c={match:async u=>guard.get(u), put:async(u,r)=>{guard.set(u,r)}, add:async u=>{ guard.set(u,await w.fetch(u)) }, keys:async()=>[]};
    let sinal=false; w.fetch=async()=>{ if(!sinal) throw new TypeError('sem rede'); return {ok:true}; };
    Object.defineProperty(w,'caches',{value:{open:async()=>c},configurable:true}); Object.defineProperty(w.navigator,'onLine',{get:()=>true,configurable:true}); Object.defineProperty(w.document,'hidden',{get:()=>false,configurable:true});
    const st=w.setTimeout.bind(w); w.setTimeout=(f,ms,...x)=>st(f,(ms||0)/1000,...x);
    w.document.getElementById('tf').remove(); w.eval("document.body.insertAdjacentHTML('beforeend','<div id=tf2 class=photo>'+fotoTag(Object.keys(PHOTO_LOCAL)[0])+'<a class=ph-fallback></a></div>')");
    const c2=w.document.getElementById('tf2'); w.fotoFalhou(c2.querySelector('img')); await w.guardarFotos(); const antes=guard.size; sinal=true; await new Promise(r=>setTimeout(r,900));
    ok(antes===0&&guard.size>50,'sem o evento online, guarda as fotos sozinho quando o sinal volta',{antes,depois:guard.size}); ok(!!c2.querySelector('img'),'e a foto reaparece na tela'); w.setTimeout=st; }
  // atualizar não joga fora o que já estava guardado, nem o que é do outro app
  { const O='https://x.github.io', his=app==='his', DB='https://raw.githubusercontent.com/yuhonas/free-exercise-db/', C=new Map(); const cache=n=>{ if(!C.has(n)) C.set(n,new Map()); const m=C.get(n), k=u=>typeof u==='string'?new URL(u,O).href:u.url;
      return {match:async u=>m.get(k(u)), put:async(u,r)=>{m.set(k(u),r)}, delete:async u=>m.delete(k(u)), keys:async()=>[...m.keys()].map(url=>({url})), add:async()=>{}}; };
    const caches={open:async n=>cache(n), has:async n=>C.has(n), keys:async()=>[...C.keys()], delete:async n=>C.delete(n)}, h={}, src=fs.readFileSync(dir+'/sw.js','utf8'), nome=src.match(/PHOTOS = '([^']+)'/)[1];
    await cache('treino-photos-v1').put(O+'/meu-treino/img/a.jpg','a'); await cache('treino-photos-v1').put(O+'/meu-treino-ela/img/b.jpg','b'); if(his) await cache(nome).put(DB+'main/exercises/X/0.jpg','x');
    require('vm').runInNewContext(src,{self:{addEventListener:(t,f)=>{h[t]=f},clients:{claim:async()=>{}},skipWaiting:async()=>{}},caches,URL,Promise,setTimeout,location:{origin:O},Response:function(){},fetch:async()=>{throw 0},console});
    let p; h.activate({waitUntil:x=>{p=x}}); await p; const tem=(n,u)=>C.has(n)&&C.get(n).has(u);
    ok(tem(nome,O+(his?'/meu-treino/img/a.jpg':'/meu-treino-ela/img/b.jpg')),'a atualização leva as fotos já guardadas para o cache novo',[...C].map(([k,m])=>[k,[...m.keys()]]));
    ok(tem('treino-photos-v1',O+(his?'/meu-treino-ela/img/b.jpg':'/meu-treino/img/a.jpg')),'e não apaga as do outro app');
    if(his){ const base=w.eval('PHOTO_BASE'); ok(!/\/main\//.test(base),'o banco de fotos está preso a um commit',base); ok(tem(nome,base+'X/0.jpg'),'e a foto guardada de main serve no endereço fixo'); } }
  if(w._errors.length) ok(false,'erro global',w._errors[0]);
} console.log(`\n${n-f}/${n} ok`+(f?`, ${f} FALHAS`:'')); process.exit(f?1:0); })();
