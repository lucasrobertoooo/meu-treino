/* Pontos que a revisão de 29/12/2026 derrubou ou acrescentou. No app de antes: falha. */
const {load,NS,APPS,fakeWorker,D}=require('./harness'); const path=require('path');
let n=0,f=0; const ok=(c,m,x)=>{ n++; if(!c) f++; console.log((c?'  ✓ ':'  ✗ ')+m+(c||x===undefined?'':' '+JSON.stringify(x).slice(0,260))); };
const S=(d,a)=>({date:D(d),sets:a.map(([kg,reps,rir])=>({kg:String(kg),reps:String(reps),rir:rir==null?'':String(rir),done:true}))});
const ids=(w,d)=>w.dayEx(d).map(e=>e.id);
const bloco=async(nome,fn)=>{ try{ await fn(); }catch(e){ ok(false,nome+' (erro)',String(e.message||e)); } };
const adianta=(w,d,i)=>{ w.planAbrir(d,i); [...w.document.querySelectorAll('#exPlano button')].find(b=>/Fazer agora/.test(b.textContent)).click(); };
const de=w=>Object.fromEntries(w.localStorage._map);
(async()=>{
for(const app of ['his','hers']){ const ns=NS[app],K=k=>ns+'_'+k+'_v1',q=app==='his'?'dele':'dela';
  await bloco('0',async()=>{ const w=await load(app,{},{}); await w._tick(60); const i=app==='his'?1:2, al=w.altsDe(w.dayEx('A')[i])[0]; w.planAbrir('A',i); w.planTrocar(al.key); w.openExEdit(w.exId('A',i),'A',i);
    w.document.getElementById('exEditNote').value='furo 4'; w.saveExEdit(); ok(w.exName(w.dayEx('A')[i])===al.n,q+': anotar no exercício trocado não muda o nome',w.exName(w.dayEx('A')[i])); });
  await bloco('3',async()=>{ const w=await load(app,{},{}); await w._tick(60); const ult=w.shortPlan('A',45), v=[...ult.fora][0]; const e=w.dayEx('A')[v].id; adianta(w,'A',v);
    const s=de(w), L=JSON.parse(s[K('logs')]||'{}'); L[e]=[S(0,[[20,12,2],[20,12,2],[20,12,2]])]; s[K('logs')]=JSON.stringify(L); const x=await load(app,s,{}); await x._tick(60); const j=x.dayEx('A').findIndex(z=>z.id===e);
    ok(!x.shortPlan('A',45).fora.has(j),q+': 45 min não manda pular o que já foi feito hoje',x.dayEx('A')[j].n);
    if(app==='hers'){ ok(!x.cardioPlan('A').fora.has(j),q+': mais cardio também não',x.dayEx('A')[j].n); ok(!x.shortPlan('A',25).fora.has(j),q+': 25 min também não'); } });
  await bloco('9',async()=>{ const w=await load(app,{[K('bw')]:JSON.stringify([{date:D(3),kg:70}])},{}); await w._tick(60); w.setTab('mais'); w.document.getElementById('imp').value=JSON.stringify({A_1:[S(9,[[20,10]])]}); w.importData();
    const a=(w._ls('bw')||[]).length, t=w.eval('ST.bw').length, l=Object.keys(w.eval('ST.logs')).join(), r=await load(app,de(w),{}); await r._tick(60); ok(t===1&&a===1&&(r._ls('bw')||[]).length===1,q+': importar arquivo só de treinos mantém o peso, na tela e ao reabrir',[t,a,(r._ls('bw')||[]).length]); ok(l==='a_2',q+': e a chave por posição já entra no exercício certo',l); });
  await bloco('9b',async()=>{ const w=await load(app,{[K('meta')]:JSON.stringify({workerUrl:'https://w.test',workerToken:'SENHA-DE-TESTE'}),[K('logs')]:JSON.stringify({a_2:[S(1,[[1,1]])]})},{}); await w._tick(60); w.setTab('mais'); await w.exportData(); const t=w.document.getElementById('exp').value; ok(t.length>50&&!t.includes('SENHA-DE-TESTE'),q+': exportar backup não leva a senha do Worker'); });
  if(app==='his') await bloco('12',async()=>{ const w=await load(app,{},{}); await w._tick(60); w.openPhotoCompare(); const v=()=>{ const o=w.document.getElementById('photoCompare'); return !!o&&!o.classList.contains('hidden'); }, a=v(); w.dispatchEvent(new w.Event('popstate')); ok(a&&!v(),q+': voltar fecha a comparação de fotos',[a,v()]); });
  await bloco('1c',async()=>{ const w=await load(app,{},{}); await w._tick(60); w.openBankPicker('add','B'); const nv=w.bancoTodos().find(b=>!w.dayEx('B').some(z=>w.mesmoMov(b,z))); w.pickBank(nv.key); const e=w.dayEx('B').find(x=>x.n===nv.n); w.planAbrir('B',w.dayEx('B').findIndex(x=>x.id===e.id)); w.planRemover(); ok(!ids(w,'B').includes(e.id)&&w.dayOfExId(e.id)==='B',q+': exercício acrescentado e depois tirado continua com o dia no histórico',w.dayOfExId(e.id)); });
}
await bloco('0b',async()=>{ const o=await load('hers',{},{}); await o._tick(60); const e=o.dayEx('A')[2], al=o.altsDe(e)[0], k=e.id+'~'+al.key;
  const w=await load('hers',{treinoela_exmeta_v1:JSON.stringify({[k]:{n:e.n,cue:o.cuePlain(e.cue),note:'furo 4',_m:5},[e.id]:{n:'Nome dela',_m:5}})},{}); await w._tick(60); const x=w._ls('exmeta'); ok(!x[k].n&&!x[k].cue&&x[k].note==='furo 4'&&x[e.id].n==='Nome dela','dela: o nome que já tinha sido gravado errado sai sozinho, a nota e o nome que ela escolheu ficam',x); });
await bloco('1b',async()=>{ const o=await load('hers',{},{}); await o._tick(60); const snap=o.dayEx('A').filter(e=>e.id!=='a_4'); snap.splice(1,0,{id:'u7_1',n:'Leg press 45°',s:3,r:'8-12',t:'comp',mg:{quadriceps:1}});
  const w=await load('hers',{},{}); await w._tick(60); w.setTab('mais'); w.document.getElementById('imp').value=JSON.stringify({logs:{a_3:[S(5,[[12,10]])]},prog:{academia:{A:snap}},meta:{progVer:'2026-11-15',cicloComum:'2026-11-16',mesoDesde:'2026-11-16',progM:9}}); w.importData(); ok(ids(w,'A').includes('u7_1')&&!ids(w,'A').includes('a_4'),'dela: importar backup com o dia editado mostra o treino certo na hora',ids(w,'A')); });
await bloco('7',async()=>{ const w=await load('hers',{treinoela_logs_v1:JSON.stringify({B_0:[S(4,[[60,10]])]})},{}); await w._tick(60); const L=w._ls('logs'); ok(!!L.B_0&&!L.b2_grv&&!L.b_1,'dela: elevação pélvica antiga não vira ajuda no graviton nem carga do terra',Object.keys(L)); });
if(process.env.ANTIGO_ELA) for(const ordem of ['novo antes','velho antes']) for(const sem of [false,true]) await bloco('1',async()=>{ const nova=APPS.hers, velha=process.env.ANTIGO_ELA, W=fakeWorker(), sy=async w=>{ await w.sincronizarNuvem('volta'); await w._tick(50); };
  const s={treinoela_meta_v1:JSON.stringify({workerUrl:'https://w.test',workerToken:'x'}),treinoela_logs_v1:JSON.stringify({a_3:[S(3,[[20,10]])]})};
  const A=await load('hers',s,{fetch:W,idb:new Map()}); APPS.hers=velha; let B=await load('hers',s,{fetch:W,idb:new Map()}); APPS.hers=nova; for(const w of [A,B,A,B]) await sy(w);
  const eA=()=>{ A.progTirar('B','d_6'); }, eB=()=>{ B.eval("(()=>{const a=ensureProgDay('C');a.splice(a.findIndex(e=>e.id==='c3_hip'),1);saveK('prog');})()"); B.carimbarMudancas(); };
  if(ordem==='novo antes'){ eA(); await A._tick(20); eB(); } else { eB(); await B._tick(20); eA(); }
  if(sem){ for(const w of [A,A]) await sy(w); await sy(B); } else for(const w of [A,B,A,B]) await sy(w);
  B=await load('hers',de(B),{fetch:W,idb:new Map()}); await B._tick(50); for(let k=0;k<2;k++) for(const w of [B,A]) await sy(w);
  const v=w=>!ids(w,'B').includes('d_6')&&!ids(w,'C').includes('c3_hip'); ok(v(A)&&v(B),`dela, versão velha no outro aparelho (${ordem}${sem?', velho sem sinal':''}): depois de atualizar os dois ficam iguais, sem reabrir`,[ids(A,'B'),ids(A,'C'),ids(B,'B'),ids(B,'C')]);
  const p=W.puts.length; for(let k=0;k<3;k++) for(const w of [A,B]) await sy(w); ok(W.puts.length===p,'  e param de reenviar',W.puts.length-p); });
console.log(`\n${n-f}/${n} ok`+(f?`, ${f} FALHAS`:'')); process.exit(f?1:0); })().catch(e=>{ console.error('FATAL',e); process.exit(1); });
