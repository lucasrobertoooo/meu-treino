/* Troca de exercício e peso calculado (29/12/2026): fotos, catálogo, estimativa, ✓ que preenche,
   troca no meio do exercício, tirar/devolver exercício, e paridade de funções entre os dois apps. */
const {load,APPS,NS}=require('./harness'); const fs=require('fs'), path=require('path');
let n=0,fails=0; const ok=(c,m,x)=>{ n++; if(!c){ fails++; console.log('  ✗',m,x===undefined?'':JSON.stringify(x).slice(0,400)); } };
const D=k=>{ const d=new Date(); d.setDate(d.getDate()-k); return d.toLocaleDateString('sv'); };
const S=(d,a)=>({date:D(d), sets:a.map(([kg,reps,rir])=>({kg:String(kg),reps:String(reps),rir:rir==null?'':String(rir),done:true}))});
const ev=(w,s)=>w.eval(s);
const kgDe=t=>parseFloat(String(t).replace('~','').replace(',','.'));
async function cenario(app){
  console.log('=====',app); const ns=NS[app], K=k=>ns+'_'+k+'_v1', dir=path.dirname(APPS[app]);
  const w=await load(app,{},{}); await w._tick(150);
  // --- fotos e catálogo
  const mapa=ev(w,'PHOTO_LOCAL'), faltam=[...new Set(Object.values(mapa))].filter(f=>!f.includes('/')&&!fs.existsSync(dir+'/img/'+f));
  ok(!faltam.length,'toda foto do mapa existe no app',faltam);
  // regra do Lucas (29/12/2026): nenhum exercício fica sem foto (buscar ou gerar)
  const todos=[...w.diasProg().flatMap(d=>w.dayEx(d)),...w.bancoTodos(),...Object.values(w.eval('HOME_SESSIONS')).flatMap(t=>t.ex),...(app==='hers'?Object.values(w.eval('WK_CASA')).flatMap(t=>t.ex):[])];
  const sem=[...new Set(todos.filter(e=>!w.photoURL(e.n)).map(e=>e.n))];
  ok(!sem.length,'nenhum exercício sem foto (programa, banco e casa)',sem);
  const cat=ev(w,'EXCAT'), banco=w.bancoTodos();
  ok(banco.every(b=>cat[b.n]),'todo exercício do banco está no catálogo',banco.filter(b=>!cat[b.n]).map(b=>b.n));
  ok(new Set(banco.map(b=>b.key)).size===banco.length,'chaves do banco são únicas');
  for(const d of w.diasProg()) for(const e of w.dayEx(d)){
    if(e.t==='cardio') continue;
    ok(cat[e.n],'programa no catálogo: '+e.n);
    const al=w.altsDe(e); ok(al.length>=1,'tem substituto: '+e.n,al.length);
    ok(!al.some(a=>w.dayEx(d).some(z=>w.mesmoMov(a,z))),'não oferece o que já está no dia: '+e.n,al.map(a=>a.n));
    ok(al.every(a=>a.s===e.s),'séries do plano mantidas: '+e.n);
  }
  // --- toda troca possível: nome, foto e músculos são os do SUBSTITUTO
  let ruins=[];
  for(const d of w.diasProg()) w.dayEx(d).forEach((e,i)=>{ for(const a of w.altsDe(e)){
    w.planAbrir(d,i); w.planTrocar(a.key); const s=w.dayEx(d)[i]; w.renderDay(d);
    const card=w.document.querySelectorAll('.ex')[i], img=card.querySelector('.photo img');
    const esp=w.photoURL(a.n);
    if(s.n!==a.n || (img?img.getAttribute('src'):null)!==esp || !card.textContent.includes(a.n)) ruins.push([e.n,a.n,img&&img.src]);
    w.planAbrir(d,i); w.planVoltarExercicio();
  }});
  ok(!ruins.length,'cartão mostra nome e foto do substituto em TODAS as trocas',ruins.slice(0,4));
  // --- estimativa
  const ref=app==='his'?{id:'a_2',kg:20}:(()=>{ for(const d of w.diasProg()){ const i=w.dayEx(d).findIndex(e=>/supino/i.test(e.n)); if(i>=0) return {id:w.dayEx(d)[i].id,kg:10}; } })();
  const pos=w.posOfExId(ref.id), base=w.exById(ref.id);
  const seed={}; seed[K('logs')]=JSON.stringify({[ref.id]:[S(9,[[ref.kg,10,2],[ref.kg,10,2],[ref.kg,9,1]]),S(2,[[ref.kg,10,2],[ref.kg,10,2],[ref.kg,10,2]])]});
  const A=await load(app,seed,{}); await A._tick(150);
  if(ev(A,'EXCAT')[base.n].amb){ A.planAbrir(pos.day,pos.i); ok(/Qual você usa/.test(A.document.getElementById('exPlano').textContent),'nome ambíguo: pergunta halter ou máquina'); A.escolherEq(ref.id,0); ok(!/Qual você usa/.test(A.document.getElementById('exPlano').textContent),'pergunta uma vez só'); A.planFechar(); }
  const peck=A.bancoTodos().find(b=>/peck deck/i.test(b.n));
  A.planAbrir(pos.day,pos.i); const antes=A.document.getElementById('exPlano').textContent;
  ok(/~\d/.test(antes),'painel já mostra o peso calculado',antes.slice(0,200));
  A.planTrocar(peck.key); const id=A.exLogId(A.dayEx(pos.day)[pos.i]), e=A.dayEx(pos.day)[pos.i];
  const s=A.suggestNext(id,e);
  ok(s&&s.est&&s.kg>ref.kg*0.6&&s.kg<ref.kg*2.2,'supino → peck deck: peso plausível',s);
  if(app==='his') ok(s.kg>=25&&s.kg<=35,'supino 20 kg por mão ×10 → peck deck perto de 30 kg',s.kg);
  A.renderDay(pos.day);
  const q=f=>A.document.querySelector(`input[data-id="${id}"][data-k="0"][data-f="${f}"]`);
  ok(kgDe(q('kg').placeholder)===s.kg,'o campo já vem com o peso calculado',q('kg').placeholder);
  // ✓ com campo vazio grava o número em cinza
  const chk=k=>A.document.querySelectorAll('.ex')[pos.i].querySelectorAll('.chk')[k];
  chk(0).click(); await A._tick(30);
  let l=A._ls('logs')[id].slice(-1)[0];
  ok(l.sets[0].done&&+l.sets[0].kg===s.kg&&+l.sets[0].reps>0,'✓ grava peso e reps sugeridos',l.sets[0]);
  ok(l.est&&l.est.kg===s.kg,'guarda o palpite pra se corrigir depois',l.est);
  ok(l.est.modo==='mesmo'||l.est.c>0||s.est.modo==='mesmo','guarda a força prevista (é o que corrige as próximas)',l.est);
  { const g=cat[e.n].g, lg=A._ls('logs'), mk=f=>{ const o=JSON.parse(JSON.stringify(lg)); const z=o[id].slice(-1)[0]; z.est={kg:1,c:100,v:1}; z.sets=[{kg:String(100*f/(4/3)),reps:'8',rir:'2',done:true}]; return {[K('logs')]:JSON.stringify(o)}; };
    const forte=await load(app,mk(1.3),{}), fraco=await load(app,mk(0.7),{}); await forte._tick(50); await fraco._tick(50);
    ok(forte.viesFamilia(g)>1.05&&fraco.viesFamilia(g)<0.95,'errou o palpite: corrige os próximos da mesma família',[forte.viesFamilia(g),fraco.viesFamilia(g)]); }
  // sobrou muito na 1ª: a próxima sobe, no máximo 20%
  q('reps').value=String(w.parseRange(e.r).max+3); q('kg').value=String(s.kg); A.onLog(q('reps')); A.aoSair(q('reps')); await A._tick(20);
  const q1=A.document.querySelector(`input[data-id="${id}"][data-k="1"][data-f="kg"]`);
  ok(kgDe(q1.placeholder)>s.kg&&kgDe(q1.placeholder)<=s.kg*1.2+5,'sobrou na 1ª série: a 2ª já vem mais pesada',q1.placeholder);
  ok(!A.document.getElementById('aj_'+id).classList.contains('hidden'),'e explica o porquê');
  // troca no meio: volta pro original e as séries feitas contam
  A.planAbrir(pos.day,pos.i); A.planVoltarExercicio(); A.renderDay(pos.day);
  const plan=A.exSets(base), linhas=A.document.querySelectorAll('.ex')[pos.i].querySelectorAll('.setrow').length;
  ok(linhas===Math.max(1,plan-1),'1 série feita no substituto: faltam as outras',{plan,linhas});
  // ✓ sem número nenhum não vira série vazia
  const B=await load(app,{},{}); await B._tick(150); B.renderDay(pos.day);
  const c0=B.document.querySelectorAll('.ex')[pos.i].querySelectorAll('.chk')[0]; c0.click(); await B._tick(20);
  ok(!c0.classList.contains('on')&&!((B._ls('logs')||{})[ref.id]||[]).some(x=>x.sets.some(z=>z.done)),'sem peso nem reps, o ✓ pede os números');
  // tirar e devolver
  const antesIds=B.dayEx(pos.day).map(x=>x.id); B.confirm=()=>true;
  B.planAbrir(pos.day,pos.i); B.planRemover(); ok(!B.dayEx(pos.day).some(x=>x.id===ref.id),'tira do treino');
  ok(B.progTirados(pos.day).some(x=>x.id===ref.id),'aparece pra devolver');
  B.openBankPicker('add',pos.day); B.bankDevolver(ref.id); ok(B.dayEx(pos.day).map(x=>x.id).join()===antesIds.join(),'volta no mesmo lugar',B.dayEx(pos.day).map(x=>x.id));
  B.openBankPicker('add',pos.day); const novo=B.bancoTodos().find(b=>!B.dayEx(pos.day).some(z=>B.mesmoMov(b,z))); B.pickBank(novo.key);
  const ad=B.dayEx(pos.day).find(x=>x.n===novo.n); ok(ad&&B.exById(ad.id)&&B.exDoLog(ad.id).n===novo.n,'acrescenta do banco',novo.n);
  const C=await load(app,Object.fromEntries(B.localStorage._map),{}); await C._tick(100);
  ok(C.dayEx(pos.day).some(x=>x.n===novo.n),'continua lá ao reabrir');
  // a regra dela: no meio do treino a carga nunca sobe em exercício de sempre
  if(app==='hers'){ const aj=A.ajusteDaSerie(base,ref.id,[{kg:'10',reps:'30',rir:'5',done:true}],1,{kg:10,reps:10}); ok(aj&&aj.dir<=0,'app dela não sobe carga no meio do treino',aj); }
  for(const x of [w,A,B,C]) if(x._errors.length){ ok(false,'erro global',x._errors[0]); break; }
}
function paridade(){
  console.log('===== paridade');
  const nomes=f=>new Set([...fs.readFileSync(f,'utf8').matchAll(/^(?:async )?function ([\w$]+)/gm)].map(m=>m[1]));
  const h=nomes(APPS.his), e=nomes(APPS.hers);
  for(const f of ['altsDe','cargaEstimada','viesFamilia','ajusteDaSerie','dicaSerie','preencherSerie','reabrirSessao','planAbrir','planTrocar','planFim','planRemover','openBankPicker','pickBank','progTirar','progDevolver','fundirBackup','aplicarBackup','duvidaDe','openSessEdit','conferirTela','cardRecuperar','abrirCamada','restoreTimer','mostrarProxima','guardarFotos','perguntaEq'])
    ok(h.has(f)&&e.has(f),'função nos dois apps: '+f,{dele:h.has(f),dela:e.has(f)});
  // de propósito só no dele (HANDOFF dela, 08/12): não levar pra ela sem conferir com o plano
  for(const f of ['cardCorpoPendente','leveDispensada']) ok(!e.has(f),'continua fora do app dela: '+f);
  const worker=fs.readFileSync(path.dirname(APPS.his)+'/push-worker/src/index.js','utf8');
  ok(/Allow-Methods': '[^']*PUT/.test(worker),'Worker libera PUT (o backup usa)');
  const swH=fs.readFileSync(path.dirname(APPS.his)+'/sw.js','utf8'), swE=fs.readFileSync(path.dirname(APPS.hers)+'/sw.js','utf8');
  const sh=s=>/const SHELL = '([^']+)'/.exec(s)[1].replace(/\d+$/,'');
  ok(sh(swH)!==sh(swE),'caches com nomes diferentes (mesma origem)');
}
(async()=>{ await cenario('his'); await cenario('hers'); paridade(); console.log(`\n${n-fails}/${n} ok`+(fails?`, ${fails} FALHAS`:'')); process.exit(fails?1:0); })().catch(e=>{ console.error('FATAL',e); process.exit(1); });
