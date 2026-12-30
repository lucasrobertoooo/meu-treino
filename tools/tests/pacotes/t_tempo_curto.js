// Tempo curto e "mais cardio". Falha no código de hoje, passa na correção. RAIZ=orig|v2
const {app,faz}=require('./apoio/base'); let n=0,f=0; const por={};
const ok=(g,c,m,x)=>{ n++; por[g]=por[g]||[0,0]; por[g][1]++; if(c) por[g][0]++; else { f++; if(por[g][1]-por[g][0]<=3) console.log('  ✗ ['+g+'] '+m, x===undefined?'':JSON.stringify(x)); } };
const T0=new Date('2027-02-03T17:20:00').getTime();
(async()=>{
 const nov=async(a,o)=>{ const r=await app(a,{semanas:3,agora:T0,...o}); let fila=[]; r.w.setTimeout=(fn,t)=>{fila.push([t,fn]);return fila.length}; r.w.setInterval=()=>0;
   r.J=x=>JSON.parse(r.E(`JSON.stringify(${x})`)); r.F=d=>r.J(`[...foraHoje('${d}')].map(i=>dayEx('${d}')[i].id)`);
   r.roda=()=>{const q=fila;fila=[];q.filter(x=>x[0]>=400&&x[0]<=700).forEach(x=>x[1]())};
   r.card=()=>{r.E('render()');const x=r.w.document.querySelector('.timecap');return x?x.textContent.replace(/\s+/g,' '):''};
   r.clica=(d,i,k)=>{ r.E('render()'); const id=r.E(`exId('${d}',${i})`), row=r.w.document.querySelector(`input[data-id="${id}"][data-k="${k}"]`).closest('.setrow'); row.querySelectorAll('input').forEach(q=>{if(!q.value)q.value=q.dataset.f==='kg'?'20':q.dataset.f==='rir'?'2':'10'}); row.querySelector('.chk').click(); r.roda(); };
   r.fim=()=>!r.w.document.getElementById('celebration').classList.contains('hidden'); return r; };
 for(const a of ['his','hers']){
  const dias=['A','B','C','D'];
  // 1. exercício já começado nunca entra no corte
  for(const d of dias) for(const min of [45,25]){ const r=await nov(a); const N=r.E(`dayEx('${d}').length`); for(let k=1;k<N;k++){ faz(r.E,d,k-1); r.E(`setShortDay('${d}',${min})`); const c=r.J(`[...foraHoje('${d}')].filter(i=>feitasNoSlot(exId('${d}',i))>0)`); ok('1 não corta feito',!c.length,`${a} ${d} ${k} feitos, ${min}`,c); r.E(`setShortDay('${d}',0)`); } r.w.close(); }
  // 2. a lista não muda enquanto se treina (semanas anteriores com faltas)
  for(const modo of a==='his'?['45']:['45','cardio']) for(const d of dias) for(const falta of ['','A','B','C','D']){ const r=await nov(a); if(falta) r.E(`dayEx('${falta}').forEach((e,i)=>{const L=ST.logs[exId('${falta}',i)];if(L)L.pop()})`);
    r.E(modo==='cardio'?`toggleCardioDay('${d}')`:`setShortDay('${d}',45)`); const f0=r.F(d).sort().join(); let mud=''; const N=r.E(`dayEx('${d}').length`);
    for(let g=0;g<60;g++){ const fo=r.F(d); if(fo.slice().sort().join()!==f0){mud=fo;break;} let i=0; while(i<N&&(fo.includes(r.E(`dayEx('${d}')[${i}].id`))||r.E(`feitasNoSlot(exId('${d}',${i}))>=exSets(dayEx('${d}')[${i}])`))) i++; if(i>=N)break; faz(r.E,d,i,r.E(`feitasNoSlot(exId('${d}',${i}))`)+1); }
    ok('2 lista gravada',!mud,`${a} ${d} ${modo} sem ${falta||'falta'}: ${f0} -> ${mud}`); r.w.close(); }
  // 3. 1 série num exercício cortado não encerra; terminar ele encerra
  { const d=a==='his'?'B':'A'; const r=await nov(a,{}); r.E(`openWorkout('${d}')`); r.E(`setShortDay('${d}',45)`); r.E(`ST.session.active={workoutId:'${d}',startAt:Date.now()-30*60000,pausedAt:null,pausedTotal:0,lastSetAt:Date.now()}`); const N=r.E(`dayEx('${d}').length`);
    let fo=r.J(`[...foraHoje('${d}')]`); for(let i=0;i<N;i++) if(!fo.includes(i)&&!r.E(`feitasNoSlot(exId('${d}',${i}))`)) faz(r.E,d,i);
    fo=r.J(`[...foraHoje('${d}')]`); const x=fo.filter(i=>!r.E(`feitasNoSlot(exId('${d}',${i}))`)).pop(); if(x==null) ok('3 série bônus',false,a+' sem exercício cortado'); else { ok('3 série bônus',r.E(`isWorkoutComplete('${d}')`),a+' plano do dia cumprido'); r.clica(d,x,0);
     ok('3 série bônus',!r.fim()&&r.E('isSessionActive()'),`${a} ${d}: 1ª série do cortado não encerra`,r.J('ST.session.history.slice(-1)')); ok('3 série bônus',r.E(`isWorkoutComplete('${d}')`)&&/Concluir treino/.test(r.card()),a+' bônus não vira dívida; dá pra concluir');
     const S=r.E(`exSets(dayEx('${d}')[${x}])`); if(!r.fim()) for(let k=1;k<S;k++) r.clica(d,x,k); ok('3 série bônus',r.fim(),a+' terminou o extra: aí sim fecha'); } r.w.close(); }
  // 3b. treino curto já fechado: a série feita depois volta pra sessão e pro histórico
  { const d=a==='his'?'B':'A', r=await nov(a,{}); r.E(`openWorkout('${d}')`); r.E(`setShortDay('${d}',45)`); r.E(`ST.session.active={workoutId:'${d}',startAt:Date.now()-40*60000,pausedAt:null,pausedTotal:0,lastSetAt:Date.now()}`); const N=r.E(`dayEx('${d}').length`), fo=r.J(`[...foraHoje('${d}')]`);
    for(let i=0;i<N;i++) if(!fo.includes(i)) faz(r.E,d,i); r.E('endSession(true)'); const n0=r.E(`ST.session.history.slice(-1)[0].sets`), x=fo[fo.length-1], S=r.E(`exSets(dayEx('${d}')[${x}])`);
    for(let k=0;k<S;k++) r.clica(d,x,k); if(r.E('isSessionActive()')) r.E('endSession(true)'); const h=r.J(`ST.session.history.filter(q=>q.date===diaTreino())`); ok('3b depois de fechar',h.length===1&&h[0].sets===n0+S,`${a}: ${n0} séries + ${S} extras`,h.map(q=>q.sets)); r.w.close(); }
  // 4. dias curtos (e mais cardio) não estragam a estimativa do treino inteiro
  for(const d of dias) for(const modo of a==='his'?['curto']:['curto','cardio']){ const r=await nov(a,{semanas:0}); r.E(`(()=>{const base=today();for(let s=6;s>0;s--){ const dt=dateAdd(base,-7*s); const p=${modo==='cardio'?`cardioPlan('${d}')`:`shortPlan('${d}',45)`}; let m=0,n=0; dayEx('${d}').forEach((e,i)=>{ if(p.fora.has(i))return; const b=p.cardioMin!=null?p.cardioMin:cardioMinutes(e), S=e.t==='cardio'?1:exSets(e); (ST.logs[exId('${d}',i)]=ST.logs[exId('${d}',i)]||[]).push({date:dt,sets:Array.from({length:S},()=>({kg:e.t==='cardio'?'':'20',reps:e.t==='cardio'?String(b):'10',rir:'2',done:true}))}); m+=e.t==='cardio'?b:exMinutes(e,S)*1.2; n+=S; }); const st=new Date(dt+'T18:00:00').getTime(); ST.session.history.push({date:dt,workoutId:'${d}',startAt:st,endAt:st+m*6e4,durationMs:m*6e4,activeMs:m*6e4,sets:n,volume:1}); } })()`);
    const v=+r.E(`paceFactor('${d}')`); ok('4 ritmo',Math.abs(v-1.2)<.03,`${a} ${d} ${modo}: ritmo real 1,20, app aprendeu ${v.toFixed(2)}`); r.w.close(); }
  for(const d of ['A','B']){ const r=await nov(a); const m0=+r.E(`dayMinutes('${d}')`), p0=+r.E(`paceFactor('${d}')`); r.E(`progTirar('${d}', dayEx('${d}')[1].id)`); ok('4b tirar exercício',r.E(`dayMinutes('${d}')`)<m0-5 && Math.abs(r.E(`paceFactor('${d}')`)-p0)<.12,`${a} ${d} tirar exercício baixa o tempo`,[m0,+r.E(`dayMinutes('${d}')`)]); r.w.close(); }
  // 5. mais cardio
  if(a==='hers'){ for(const d of dias){ const r=await nov(a); const N=r.E(`dayEx('${d}').length`); for(let i=0;i<N;i++) if(r.E(`dayEx('${d}')[${i}].t`)!=='cardio') faz(r.E,d,i); const p=r.J(`(()=>{const p=cardioPlan('${d}');return [p.liberado,p.cardioMin,p.baseMin]})()`); ok('5 mais cardio',p[0]===0&&p[1]===p[2],`${d} força feita: não libera nada`,p); r.w.close(); }
    const r=await nov(a); ok('5 mais cardio',!r.J(`[...cardioPlan('C').fora].map(i=>dayEx('C')[i])`).some(e=>(e.mg||{}).gluteo_medio>=1||/abdu/i.test(e.n)),'treino 3: abdutora fica'); 
    r.E(`openWorkout('A')`); r.E(`toggleCardioDay('A')`); const ic=r.E(`dayEx('A').findIndex(e=>e.t==='cardio')`); faz(r.E,'A',ic); r.E('render()'); ok('5 mais cardio',!!r.w.document.querySelector('.cardioday.on'),'bike feita: ainda dá pra desligar'); r.w.close();
    const q=await nov(a); q.E(`setShortDay('B',45)`); ok('6 lista do plano',q.F('B').every(id=>!['b2_grv','d_6','c_5'].includes(id)),'treino 2 em 45 min respeita a lista do plano',q.F('B')); q.w.close(); }
  // 7. escolheu em casa: o prazo começa na 1ª série; no meio do treino conta do toque
  { const r=await nov(a); r.E(`openWorkout('A')`); r.E(`setShortDay('A',45)`); r.w._setNow(T0+50*60000); const c0=r.card(), f0=r.F('A').length; r.clica('A',0,0); const c=r.card(); ok('7 prazo',!/passou|Ajustar/.test(c0+c)&&/18:55/.test(c),a+' 45 min escolhidos às 17:20, 1ª série às 18:10',c.slice(0,160)); ok('7 prazo',r.F('A').length===f0,a+' corte igual'); r.w.close(); }
  // 8. outro aparelho: vale a escolha mais nova, inclusive voltar pra Tudo
  { const A=await nov(a,{semanas:0}), B=await nov(a,{semanas:0}); const passa=(x,y)=>{ y.w.__m=x.E(`JSON.stringify(montarSnapshot())`); y.E(`fundirBackup(JSON.parse(__m))`); };
    A.E(`setShortDay('A',45)`); passa(A,B); ok('8 dois aparelhos',B.E(`shortDayMin('A')`)===45&&B.F('A').join()===A.F('A').join(),a+' 45 min chega no outro'); B.w._setNow(T0+60000); B.E(`setShortDay('A',0)`); passa(B,A); passa(A,B); ok('8 dois aparelhos',A.E(`shortDayMin('A')`)===0&&B.E(`shortDayMin('A')`)===0,a+' voltar pra Tudo não ressuscita');
    if(a==='hers'){ B.w._setNow(T0+120000); B.E(`toggleCardioDay('A')`); passa(B,A); ok('8 dois aparelhos',A.E(`cardioDayOn('A')`)===true&&A.F('A').join()===B.F('A').join(),'mais cardio chega no outro'); } A.w.close(); B.w.close(); }
  // 9. a tela diz a verdade
  { const r=await nov(a); r.E(`openWorkout('${a==='his'?'B':'A'}')`); r.E(`setShortDay('${a==='his'?'B':'A'}',45)`); const c=r.card(); ok('9 texto',!/o que mais falta|custaria estímulo/.test(c)&&/Fica pra outro dia/.test(c),a+' diz o que fica pra outro dia',c.slice(0,300)); r.w.close(); }
 }
 for(const g in por) console.log(g.padEnd(24),por[g].join('/')); console.log((process.env.RAIZ||'orig')+`: ${n-f}/${n}`); process.exit(f?1:0);
})().catch(e=>{console.error(e);process.exit(2)});
