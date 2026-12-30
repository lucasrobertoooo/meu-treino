/* Outra máquina, regulagem e a fusão entre aparelhos (29/12/2026). Roda nos dois apps. */
const {load,fakeWorker,NS,D}=require('./harness');
let n=0,fails=0; const ok=(c,m,x)=>{ n++; if(!c){ fails++; console.log('  ✗',m,x===undefined?'':JSON.stringify(x).slice(0,300)); } else if(process.env.V) console.log('  ✓',m); };
const S=(d,kg,r,x,q=3)=>({date:D(d),sets:Array.from({length:q},()=>({kg:String(kg),reps:String(r),rir:'2',done:true})),_m:Date.now()-d*864e5-1e6,...x});
async function cenario(app){
  console.log('=====',app); const K=k=>NS[app]+'_'+k+'_v1', meta={cicloComum:'2026-11-16',mesoDesde:D(8),progVer:'2026-11-15'};
  const seed=(o,m)=>({...Object.fromEntries(Object.entries(o).map(([k,v])=>[K(k),JSON.stringify(v)])),[K('meta')]:JSON.stringify({...meta,...(m||{})})});
  const w0=await load(app,seed({}),{}); let P; for(const d of w0.diasProg()) w0.dayEx(d).forEach((e,i)=>{ if(!P&&/remada|puxada/i.test(e.n)&&!/graviton/i.test(e.n)) P={d,i,id:w0.exId(d,i),e}; });
  const {d,i,id}=P, lo=w0.parseRange(P.e.r).min;
  const abre=async(o,x,m)=>{ const w=await load(app,seed(o,m),x||{}); w.openWorkout(d); return w; };
  const C=w=>w.document.querySelectorAll('.ex')[i], hoje=w=>(w._ls('logs')[id]||[]).find(s=>s.date===D(0)), kg0=w=>C(w).querySelector('input[data-f=kg]');
  const casa=[S(9,40,lo+1),S(5,40,lo+1)];
  const cmt=(w,t)=>app==='his'?w.setTodayComment(id,t):w.saveDayComment('logs',id,t);
  { // 1. outra máquina não herda a meta
    const w=await abre({logs:{[id]:[...casa,S(3,60,lo,{outra:true})]}}); ok(+kg0(w).placeholder>=40,'na de sempre continua sugerindo',kg0(w).placeholder);
    w.toggleOutra(id); w.renderDay(d);
    ok(!/\d/.test(kg0(w).placeholder),'1 outra máquina: campo sem o peso da de sempre',kg0(w).placeholder); ok(!/Meta:/.test(C(w).textContent),'1 sem Meta');
    ok(/60 kg/.test(C(w).textContent)&&/40 kg/.test(C(w).textContent),'1 mostra as duas cargas só como referência');
    C(w).querySelector('.chk').click(); await w._tick(20); ok(!(hoje(w).sets||[]).some(s=>s&&s.done),'1 ✓ vazio não grava peso que não foi usado',hoje(w));
    kg0(w).value='62'; C(w).querySelector('input[data-f=reps]').value=String(lo); w.onLog(kg0(w)); C(w).querySelector('.chk').click(); await w._tick(20); w.renderDay(d);
    ok(C(w).querySelectorAll('input[data-f=kg]')[1].placeholder==='62','1 a 2ª série segue o peso digitado',C(w).querySelectorAll('input[data-f=kg]')[1].placeholder);
    const v=await abre({logs:{[id]:[S(9,60,lo,{outra:true}),S(5,60,lo,{outra:true})]}}); ok(!/Primeira vez\. Comece leve/.test(C(v).textContent),'1b só treinou fora: não diz que é a primeira vez e mais nada');
  }
  { // 7. marcar redesenha
    const w=await abre({logs:{[id]:[...casa,S(0,70,lo,{},1)]}}); ok(/PR/.test(C(w).textContent),'7 (preparo) selo aparece'); w.toggleOutra(id); ok(!/PR!/.test(C(w).textContent)&&!/Meta:/.test(C(w).textContent),'7 selo de recorde e Meta somem na hora');
  }
  const nu={workerUrl:'https://w.test',workerToken:'t'}, par=async(x={})=>{ const wk=fakeWorker(), o={logs:{[id]:casa},...x}, A=await load(app,seed(o,nu),{fetch:wk,idb:new Map()}), B=await load(app,seed(o,nu),{fetch:wk,idb:new Map()});
    const sy=async(...l)=>{ for(const w of l){ await w._tick(5); w.saveK('meta'); await w.sincronizarNuvem('volta'); await w._tick(25); } }; await sy(A,B,A,B); return {A,B,sy,wk}; };
  { // 3. desmarcar
    const {A,B,sy}=await par(); A.upsertToday(id,S(0,40,lo).sets); A.toggleOutra(id); await sy(A,B,A); cmt(A,'oi'); await A._tick(5); B.toggleOutra(id); await sy(B,A,B,A);
    ok(!hoje(A).outra&&!hoje(B).outra,'3 desmarcar não é desfeito pelo outro aparelho',[hoje(A).outra,hoje(B).outra]);
  }
  { // 4. série some
    const {A,B,sy,wk}=await par(), v={kg:'',reps:'',done:false}, s={kg:'40',reps:'9',done:true}, f=w=>(hoje(w).sets||[]).map(x=>x&&x.done?1:0).join('');
    B.upsertToday(id,[v,{...s},v]); await B._tick(8); A.upsertToday(id,[{...s},v,v]); await sy(A,B,A,B); ok(f(A)==='110'&&f(B)==='110','4 os dois ficam com as duas séries',[f(A),f(B)]);
    const a=JSON.parse(JSON.stringify(hoje(A).sets)); a[2]={...s}; A.upsertToday(id,a); await sy(A,B,A,B); ok(f(A)==='111'&&f(B)==='111','4 marcar a 3ª não apaga a 2ª, feita no outro',[f(A),f(B)]);
    const p=wk.puts.length; for(const w of [A,B,A,B]){ await w.sincronizarNuvem('volta'); await w._tick(10); } ok(wk.puts.length===p,'4 em repouso ninguém reenvia',wk.puts.length-p);
  }
  { // 5. regulagem
    const g=w=>((w._ls('exmeta')||{})[id]||{}); let t=await par(); t.A.saveExMeta(id,{note:'banco 4'}); await t.sy(t.A,t.B); t.A.saveExMeta(id,{note:''}); await t.sy(t.A,t.B,t.A,t.B); ok(!g(t.A).note&&!g(t.B).note,'5 regulagem apagada não volta',[g(t.A).note,g(t.B).note]);
    t=await par(); t.A.saveExMeta(id,{note:'banco 4'}); await t.A._tick(5); t.B.saveExMeta(id,{eq:1}); await t.sy(t.A,t.B,t.A,t.B); ok([t.A,t.B].every(w=>g(w).note==='banco 4'&&g(w).eq===1),'5 regulagem num, tipo de aparelho no outro: ficam os dois');
    for(const nv of ['banco 5','']){ t=await par({exmeta:{[id]:{note:'banco 4',_m:Date.now()-864e5}}}); t.A.saveExMeta(id,{note:nv}); await t.A._tick(8); t.B.saveExMeta(id,{eq:1}); await t.sy(t.A,t.B,t.A,t.B);
      ok([t.A,t.B].every(w=>(g(w).note||'')===nv&&g(w).eq===1),'5 nota de antes da atualização: "'+(nv||'apagar')+'" vence nos dois',[g(t.A),g(t.B)]); }
  }
  { // 6. degrau geral
    const ids=[]; for(const x of w0.diasProg()) w0.dayEx(x).forEach((e,j)=>{ if(e.t!=='cardio') ids.push(w0.exId(x,j)); });
    const w=await load(app,seed({logs:{[ids[0]]:[S(5,40,9)],[ids[1]]:[S(5,45,9)],[ids[2]]:[S(5,10,12)],[ids[3]]:[S(4,43.1,9,{outra:true})]}}),{}); ok(w.globalLoadStep()===5,'6 carga de fora não muda o degrau dos outros',w.globalLoadStep());
  }
  { // 8. virada da noite
    const at=(x,h)=>new Date(D(x)+'T'+h+':00').getTime(), ses=(...h)=>({active:null,history:h}), um={date:D(0),workoutId:d,startAt:at(1,'23:10'),endAt:at(0,'00:20'),durationMs:1,activeMs:1,sets:3};
    const L=async(a,b)=>{ const w=await load(app,seed({logs:{[id]:[...casa,a,b]},session:ses({...um})}),{}); return w._ls('logs')[id].slice(-1)[0]; };
    let u=await L(S(1,55,lo),{date:D(0),sets:[],outra:true}); ok(u.date===D(1)&&u.outra===true&&u.sets.length===3,'8 marca feita depois de encerrar vai pro treino certo',u);
    u=await L(S(1,55,lo,{outra:false,mm:1}),{date:D(0),sets:[],outra:true,mm:2}); ok(u.outra===true&&u.mm===2,'8 vale a última escolha (marcou)',u);
    u=await L(S(1,55,lo,{outra:true,mm:2}),{date:D(0),sets:[],outra:false,mm:1}); ok(u.outra===true,'8 escolha mais velha não passa por cima',u);
  }
  { // 13. pela tela: encerra 23h50 com 2 séries, reabre 0h05 e faz mais 2 iguais
    const t0=new Date(D(1)+'T23:30:00').getTime(), w=await load(app,seed({logs:{[id]:casa}}),{agora:t0}); w.openWorkout(d);
    const faz=async k=>{ const q=f=>C(w).querySelector(`input[data-k="${k}"][data-f="${f}"]`); q('kg').value='60'; q('reps').value='9'; w.onLog(q('kg')); C(w).querySelectorAll('.chk')[k].click(); await w._tick(15); };
    await faz(0); await faz(1); w.endSession(true); const m=Object.fromEntries(w.localStorage._map);
    const x=await load(app,m,{agora:t0+35*6e4}); x.openWorkout(d); const vazio=!C(x).querySelector('input[data-f=kg]').value;
    const fz=async k=>{ const q=f=>C(x).querySelector(`input[data-k="${k}"][data-f="${f}"]`); q('kg').value='60'; q('reps').value='9'; x.onLog(q('kg')); C(x).querySelectorAll('.chk')[k].click(); await x._tick(15); };
    if(vazio){ await fz(0); await fz(1); } else await fz(2);   // mesmo treino: as linhas de antes continuam preenchidas
    x.endSession(true); const y=await load(app,Object.fromEntries(x.localStorage._map),{agora:t0+3*36e5}); const r=y._ls('logs')[id].filter(s=>s.date>=D(1)), feitas=r.reduce((a,s)=>a+s.sets.filter(q=>q&&q.done).length,0);
    ok(feitas===(vazio?4:3)&&r.length===(vazio?2:1),'13 encerrar antes e reabrir depois da meia-noite: as 4 séries ficam',{vazio,r:r.map(s=>[s.date,s.sets.length]),h:y._ls('session').history.map(h=>h.sets)});
  }
  { // 9. só comentário
    const w=await abre({logs:{[id]:[...casa,{date:D(1),sets:[],cmt:'ocupada'}]}}); ok(/40×/.test(C(w).querySelector('.last').textContent),'9 dia só com comentário não esconde a última carga',C(w).querySelector('.last').textContent.trim());
  }
  { // 14. sync no meio da digitação
    const {A,B,sy}=await par(); A.openWorkout(d); const f=kg0(A); f.focus(); f.value='4'; B.upsertToday(id==='x'?id:A.exId(d,i?0:1),S(0,20,10).sets); await sy(B); await A.sincronizarNuvem('volta'); await A._tick(10);
    ok(A.document.activeElement===f&&f.isConnected,'14 dado do outro aparelho não tira o foco de quem digita',A.document.activeElement.tagName); f.blur(); await A._tick(1900); ok(!f.isConnected,'14 e a tela atualiza ao sair do campo');
  }
}
(async()=>{ await cenario('his'); await cenario('hers'); console.log(`\n${n-fails}/${n} ok`+(fails?`, ${fails} FALHAS`:'')); process.exit(fails?1:0); })().catch(e=>{ console.error('FATAL',e); process.exit(1); });
