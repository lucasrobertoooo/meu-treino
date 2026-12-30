/* Tirar/pôr exercício, dois aparelhos, versão velha no outro aparelho, e as funções que estavam
   certas num app só (paridade de 29/12/2026). ANTIGO_ELA=<index da versão anterior> liga o bloco misto. */
const {load,NS,APPS,fakeWorker,D}=require('./harness'); const fs=require('fs');
let n=0,f=0; const ok=(c,m,x)=>{ n++; if(!c){ f++; console.log('  ✗',m,x===undefined?'':JSON.stringify(x).slice(0,300)); } };
const S=(d,a)=>({date:D(d),sets:a.map(([kg,reps])=>({kg:String(kg),reps:String(reps),rir:'',done:true}))});
const ids=(w,d)=>w.dayEx(d).map(e=>e.id);
(async()=>{
for(const app of ['his','hers']){ const ns=NS[app],K=k=>ns+'_'+k+'_v1';
  // dois aparelhos
  const W=fakeWorker(); let A=await load(app,{[K('meta')]:JSON.stringify({workerUrl:'https://w.test',workerToken:'tok'}),[K('logs')]:'{"a_1":[]}'},{fetch:W,idb:new Map()}); await A._tick(100); A.carimbarMudancas(); A.saveK('logs'); await A.sincronizarNuvem('volta');
  let B=await load(app,{},{fetch:W,idb:new Map()}); await B._tick(100); B._ligar(); await B._tick(1600);
  const fora=A.dayEx('B')[2].id; A.planAbrir('B',2); A.planRemover();
  B.openBankPicker('add','B'); const nv=B.bancoTodos().find(b=>!B.dayEx('B').some(z=>B.mesmoMov(b,z))); B.pickBank(nv.key);
  for(let k=0;k<3;k++) for(const w of [A,B]){ w.saveK('logs'); await w.sincronizarNuvem('volta'); await w._tick(50); }
  for(const [r,w] of [['A',A],['B',B]]) ok(!ids(w,'B').includes(fora)&&w.dayEx('B').some(e=>e.n===nv.n),app+' '+r+': o que um tirou e o outro pôs valem nos dois',ids(w,'B'));
  const p0=W.puts.length; for(let k=0;k<2;k++) for(const w of [A,B]){ await w.sincronizarNuvem('volta'); await w._tick(50); } ok(W.puts.length===p0,app+': em repouso ninguém reenvia',W.puts.length-p0);
  const novo=A.dayEx('B').find(e=>e.n===nv.n), u=A.dayEx('B').slice(-1)[0]; ok(u.t==='cardio'||u.id===novo.id,app+': o acrescentado entra antes da bike',u.n);
  ok(A.exById(novo.id).n===nv.n&&A.dayOfExId(novo.id)==='B',app+': acha nome e dia do acrescentado');
  A.openBankPicker('add','B'); A.bankDevolver(fora); ok(ids(A,'B')[2]===fora,app+': devolve no lugar de antes',ids(A,'B'));
  // correção de texto chega a quem mexeu no dia
  const C=await load(app,{},{}); await C._tick(60); C.planAbrir('A',3); C.planRemover(); const src=fs.readFileSync(APPS[app],'utf8'), id0=C.dayEx('A')[0].id, l=src.split('\n').find(x=>x.includes('{id:"'+id0+'"')), arq=APPS[app], tmp=arq.replace('index.html','_t.html');
  fs.writeFileSync(tmp,src.replace(l,l.replace(/cue:"(?:[^"\\]|\\.)*"/,'cue:"NOVO"'))); APPS[app]=tmp; const V=await load(app,Object.fromEntries(C.localStorage._map),{}); await V._tick(60); APPS[app]=arq; fs.unlinkSync(tmp);
  ok(V.dayEx('A')[0].cue==='NOVO',app+': correção do app chega no dia que a pessoa editou',V.dayEx('A')[0].cue);
  // editar o substituto
  const w=await load(app,{},{}); await w._tick(80); const i=app==='his'?1:2, al=w.altsDe(w.dayEx('A')[i])[0]; w.planAbrir('A',i); w.planTrocar(al.key); w.openExEdit(w.exId('A',i),'A',i);
  ok(w.document.getElementById('exEditName').value===al.n,app+': editor abre com o nome do substituto',w.document.getElementById('exEditName').value);
  w.document.getElementById('exEditNote').value='furo 4'; w.saveExEdit(); ok(w.exName(w.dayEx('A')[i])===al.n,app+': salvar nota não troca o nome',w.exName(w.dayEx('A')[i]));
  // série sem kg conta como feita e no volume da semana
  const Z=await load(app,{[K('logs')]:JSON.stringify({a_1:[S(1,[[20,10],['',12]])]})},{}); await Z._tick(60);
  ok(Z.setsInWeekEnding(Z.today())===2&&Z.hasValidDoneSafe([{kg:'',reps:'12',done:true}]),app+': série só com repetições conta',Z.setsInWeekEnding(Z.today()));
  // backup muito antigo: o que saiu da tela não volta ao reabrir
  const I=await load(app,{[K('bw')]:JSON.stringify([{date:D(3),kg:70}])},{}); await I._tick(60); I.setTab('mais'); I.document.getElementById('imp').value=JSON.stringify({a_1:[S(9,[[20,10]])]}); I.importData(); const J=await load(app,Object.fromEntries(I.localStorage._map),{}); await J._tick(60);
  ok((I._ls('bw')||[]).length===1&&(J._ls('bw')||[]).length===1,app+': importar arquivo só de treinos não apaga o peso, nem na hora nem ao reabrir',J._ls('bw'));
  for(const x of [A,B,C,V,w,Z,I,J]) if(x._errors.length){ ok(false,app+' erro global',x._errors[0]); break; }
}
{ // só dela: cópia antiga do dia vira tirar/pôr por exercício
  const o=await load('hers',{},{}); await o._tick(60); const orig=o.dayEx('A').map(e=>({...e})); const snap=orig.filter(e=>e.id!=='a_4').map(e=>e.id==='a_3'?{...e,cue:'texto velho'}:e); snap.splice(2,0,{id:'u7_1',n:'Leg press 45°',s:3,r:'8-12',t:'comp',mg:{quadriceps:1}});
  const w=await load('hers',{treinoela_prog_v1:JSON.stringify({academia:{A:snap}}),treinoela_logs_v1:JSON.stringify({u7_1:[S(3,[[50,10]])],a_4:[S(9,[[30,15]])]})},{}); await w._tick(80);
  ok(!ids(w,'A').includes('a_4')&&ids(w,'A').join()===snap.map(e=>e.id).join(),'cópia antiga: o tirado segue fora, o posto segue dentro e na mesma posição',ids(w,'A')); ok(w.dayEx('A').find(e=>e.id==='a_3').cue!=='texto velho','e o texto volta a ser o do app');
  ok(w._ls('logs').u7_1.length===1&&w.lastSession('u7_1')&&w._ls('logs').a_4.length===1,'histórico intacto'); ok(w._ls('meta').progArquivo.degelo.prog.academia.A.length===snap.length,'cópia original guardada');
  const m1=JSON.stringify(w._ls('meta').plan), w2=await load('hers',Object.fromEntries(w.localStorage._map),{}); await w2._tick(80); ok(JSON.stringify(w2._ls('meta').plan)===m1,'abrir de novo não converte outra vez');
  // chave posicional antiga
  const P=await load('hers',{treinoela_logs_v1:JSON.stringify({B_0:[S(4,[[40,10]])],A_3:[S(4,[[5,10]])]})},{}); await P._tick(60); { const L=P._ls('logs'); ok(L.B_0&&!L.b_1&&!L.b2_grv&&L.a_4,'chave antiga: elevação pélvica não vira terra nem graviton; a abdutora vai para a abdutora',Object.keys(L)); } ok(true,'',Object.keys(P._ls('logs')));
  // mais cardio protege o 1º do programa
  const Q=await load('hers',{},{}); await Q._tick(60); Q.planAbrir('A',Q.dayEx('A').findIndex(e=>e.t==='core')); [...Q.document.querySelectorAll('#exPlano button')].find(b=>/Fazer agora/.test(b.textContent)).click(); const p=Q.cardioPlan('A'); ok([...p.fora].some(i=>Q.dayEx('A')[i].t==='core')&&![...p.fora].some(i=>Q.dayEx('A')[i].id==='c_3'),'mais cardio com o abdominal adiantado: sai o abdominal, fica o principal',[...p.fora]);
  // versão velha no outro aparelho
  if(process.env.ANTIGO_ELA){ const nova=APPS.hers, W=fakeWorker(), cfg={workerUrl:'https://w.test',workerToken:'tok'};
    const N=await load('hers',{treinoela_meta_v1:JSON.stringify(cfg),treinoela_logs_v1:JSON.stringify({a_3:[S(5,[[12,10]])]})},{fetch:W,idb:new Map()}); await N._tick(80); N.carimbarMudancas(); N.saveK('logs'); await N.sincronizarNuvem('volta');
    APPS.hers=process.env.ANTIGO_ELA; let V=await load('hers',{},{fetch:W,idb:new Map()}); await V._tick(80); V.setWorkerUrl('https://w.test'); V.setWorkerToken('tok'); await V._tick(1600);
    V.planAbrir('B',2); const fv=V.dayEx('B')[2].id; V.planRemover(); V.saveK('prog'); await V.sincronizarNuvem('volta'); await V._tick(60); await N.sincronizarNuvem('volta'); await N._tick(60); ok(!ids(N,'B').includes(fv),'tirado no aparelho com versão velha some no novo',ids(N,'B'));
    N.planAbrir('C',1); const fn=N.dayEx('C')[1].id; N.planRemover(); for(let k=0;k<3;k++) for(const w of [N,V]){ w.saveK('logs'); await w.sincronizarNuvem('volta'); await w._tick(50); }
    ok(!ids(N,'C').includes(fn)&&!ids(N,'B').includes(fv),'o novo mantém os dois depois de várias trocas',[ids(N,'B'),ids(N,'C')]); console.log('  (versão velha enquanto não atualiza mostra o tirado:',ids(V,'C').includes(fn),ids(V,'B').includes(fv)+')');
    APPS.hers=nova; const U=await load('hers',Object.fromEntries(V.localStorage._map),{fetch:W,idb:new Map()}); await U._tick(80); for(let k=0;k<2;k++) for(const w of [N,U]){ w.saveK('logs'); await w.sincronizarNuvem('volta'); await w._tick(50); }
    ok(!ids(U,'C').includes(fn)&&!ids(U,'B').includes(fv),'ao atualizar, o outro aparelho fica igual',[ids(U,'B'),ids(U,'C')]); const p0=W.puts.length; for(let k=0;k<2;k++) for(const w of [N,U]){ await w.sincronizarNuvem('volta'); await w._tick(50); } ok(W.puts.length===p0,'sem pingue-pongue',W.puts.length-p0); }
}
console.log(`\n${n-f}/${n} ok`+(f?`, ${f} FALHAS`:'')); process.exit(f?1:0); })().catch(e=>{ console.error('FATAL',e); process.exit(1); });
