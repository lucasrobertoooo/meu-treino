/* Falha no app atual (RAIZ=orig) e passa no corrigido (RAIZ=novo). */
const {load,NS}=require('../harness');
const T0=new Date(2026,11,29,19,0).getTime(), DAY=864e5, p2=x=>String(x).padStart(2,'0');
const iso=ms=>{const d=new Date(ms);return d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate())}, H=iso(T0);
const S=(o,a='hers')=>{const r={};for(const k in o)r[NS[a]+'_'+k+'_v1']=JSON.stringify(o[k]);return r};
const bk=m=>({kg:'',reps:String(m),rir:'',done:true}), st=()=>({kg:'20',reps:'10',rir:'2',done:true});
let n=0,f=0; const ok=(c,m,x)=>{n++; if(!c)f++; console.log(c?'  ok   ':'  FALHA',m,x!==undefined?JSON.stringify(x):'')};
const txt=w=>w.document.getElementById('app').textContent.replace(/\s+/g,' ');
const safe=(g)=>{try{return g()}catch(e){return 'erro: '+e.message}};
(async()=>{
 console.log('RAIZ',process.env.RAIZ||'novo'); let w=await load('hers',S({logs:{}}),{agora:T0});
 const dias=['A','B','C','D'], info={}; for(const d of dias){const l=w.dayEx(d),fo=l.filter(e=>e.t!=='cardio');info[d]={fo,bi:l.find(e=>e.t==='cardio'),mf:fo.reduce((a,e)=>a+w.exMinutes(e,w.exSets(e)),0),sf:fo.reduce((a,e)=>a+w.exSets(e),0)};info[d].cm=w.cardioMinutes(info[d].bi);}
 // 0 dobro
 const L={[info.B.bi.id]:[{date:H,sets:[bk(35)]}]};
 w=await load('hers',S({logs:L,cardio:{[H]:{z2min:35}}}),{agora:T0}); ok(w.cardioMinutosSemana()===35,'mesma bike nos dois lugares = 35',w.cardioMinutosSemana());
 w=await load('hers',S({logs:L,cardio:{[H]:{outro:30}}}),{agora:T0}); ok(w.cardioMinutosSemana()===65,'bike 35 + outro cardio 30 = 65',w.cardioMinutosSemana());
 w.renderHoje(); ok(/já contada/.test(txt(w)),'aba Hoje diz que a bike já foi contada');
 // 4 troca por força
 const k2=info.A.bi.id+'~'+w.slugAlt('Glúteo na máquina'); const alt=w.bancoTodos().find(x=>x.t!=='cardio'&&/gl[úu]teo/i.test(x.n));
 w=await load('hers',S({logs:{[info.A.bi.id+'~'+alt.key]:[{date:H,sets:[st()]}]}}),{agora:T0}); ok(w.cardioMinutosSemana()===0,'troca por força não vira minuto ('+alt.n+')',w.cardioMinutosSemana());
 // 2 ritmo, histórico antigo
 const err={}; for(const d of dias) for(const vel of [.8,1,1.25]) for(const c of ['marcada','sem','hoje','esqueceu','bike10']){
  const I=info[d],logs={},hist=[],cardio={}; for(const k of [7,14,21]){const dt=iso(T0-k*DAY); for(const e of I.fo)(logs[e.id]=logs[e.id]||[]).push({date:dt,sets:Array.from({length:w.exSets(e)},st)});
   const m=c==='bike10'?10:I.cm; if(c==='marcada'||c==='bike10')(logs[I.bi.id]=logs[I.bi.id]||[]).push({date:dt,sets:[bk(m)]}); if(c==='hoje')cardio[dt]={z2min:m};
   const real=I.mf*vel+(c==='sem'?0:m); hist.push({workoutId:d,date:dt,startAt:T0-k*DAY,endAt:T0-k*DAY+real*6e4,activeMs:real*6e4,sets:I.sf+((c==='marcada'||c==='bike10')?1:0)});}
  const x=await load('hers',S({logs,cardio,session:{active:null,history:hist}}),{agora:T0}); const e=Math.round(x.dayMinutes(d)-(I.mf*vel+I.cm)); (err[c]=err[c]||{})[vel]=((err[c]||{})[vel]||[]).concat(e); x.close();}
 for(const c in err){console.log('   erro em min (A,B,C,D)',c,JSON.stringify(err[c])); ok(err[c][1].every(e=>Math.abs(e)<=3),'previsão certa no ritmo normal: '+c);}
 // 2 ritmo, registro novo medido por cliques com relógio andando
 for(const caso of ['sem','esqueceu','marcada','primeiro']){ const vel=1.25,I=info.B,hist=[],logs={}; const x0=await load('hers',S({logs:{}}),{agora:T0}); let off=0; const RD=x0.Date,base=RD.now.bind(RD); RD.now=()=>base()+off;
  // sessão guiada direto pelas funções do app
  x0.startSession('B'); const marca=async(e,k,min)=>{ off+=min*6e4; x0.openWorkout('B'); const q=f=>x0.document.querySelector(`input[data-id="${e.id}"][data-k="${k}"][data-f="${f}"]`); for(const [f,v] of [['kg','20'],['reps',e.t==='cardio'?String(I.cm):'10']]) if(q(f)){q(f).value=v;x0.onLog(q(f));} const b=q('reps').closest('.setrow').querySelector('.chk'); b.click(); };
  if(caso==='primeiro') await marca(I.bi,0,I.cm);
  for(const e of I.fo){ const s=w.exSets(e); for(let k=0;k<s;k++) await marca(e,k,I.mf*vel/I.sf); }
  if(caso==='marcada') await marca(I.bi,0,I.cm); else if(caso==='esqueceu') off+=I.cm*6e4;
  if(x0._ls('session').active) x0.endSession(true); await x0._tick(20);
  const r=(x0._ls('session').history||[])[0]; const lg=x0._ls('logs'); const H3=[7,14,21].map(k=>({...r,date:iso(T0-k*DAY),startAt:r.startAt-k*DAY,endAt:r.endAt-k*DAY})); for(const id in lg) logs[id]=[7,14,21].map(k=>({date:iso(T0-k*DAY),sets:lg[id][0].sets}));
  const y=await load('hers',S({logs,session:{active:null,history:H3}}),{agora:T0}); const e=Math.round(y.dayMinutes('B')-(I.mf*vel+I.cm)); ok(Math.abs(e)<=3,'registro novo, 25% mais lenta, bike '+caso+': erro '+e+' min',{ativo:Math.round(r.activeMs/6e4),forca:r.forcaMs&&Math.round(r.forcaMs/6e4)}); x0.close(); y.close(); }
 // 3 só bike
 for(const [nome,t] of [['19h',T0],['0h10',new Date(2026,11,29,0,10).getTime()]]){ const hist=[{workoutId:'B',date:iso(t),startAt:t-50*6e4,endAt:t-5*6e4,activeMs:45*6e4,sets:18}];
  const x=await load('hers',S({logs:{},session:{active:null,history:nome==='19h'?hist:[]}}),{agora:t}); x.openWorkout('E'); const i=x.document.querySelector('input[data-id="e_1"][data-f="reps"]'); i.value='40'; x.onLog(i); i.closest('.setrow').querySelector('.chk').click(); await x._tick(900);
  const h=x._ls('session').history.find(r=>r.workoutId==='E'); ok(h&&Math.round(h.activeMs/6e4)===40&&h.date===iso(t),'dia só de bike dura 40 min às '+nome,h&&{min:+(h.activeMs/6e4).toFixed(2),date:h.date}); if(nome==='19h') ok(h&&h.startAt>=t-5*6e4,'não invade o treino anterior'); x.close(); }
 // 5,6,1 telas
 const l5={}, h5=[]; ['A','B','C','D','E'].forEach((d,j)=>{const b=w.dayEx(d).find(e=>e.t==='cardio'),dt=iso(T0-j*DAY); l5[b.id]=[{date:dt,sets:[bk(w.cardioMinutes(b))]}]; h5.push({workoutId:d,date:dt,startAt:T0-j*DAY-36e5,endAt:T0-j*DAY,activeMs:36e5,sets:1});});
 w=await load('hers',S({logs:l5,session:{active:null,history:h5}}),{agora:T0}); w.renderCorpo(); let c=txt(w); ok(!/Cardio\s*\d+\/2/.test(c),'sem barra de séries de cardio'); ok(/Séries em 7 dias\s*0/.test(c),'bike não entra em séries',(c.match(/Séries em 7 dias\s*\d+/)||[])[0]); ok(/135\s*min/.test(c)&&/OMS/.test(c)&&/pedia 135 min/.test(c),'cartão mostra feito, pedido e referência da OMS',(c.match(/Cardio, últimos.{0,230}/)||c.match(/Cardio esta semana.{0,60}/)||[])[0]);
 w.renderDays(); c=txt(w); ok(!/5\/4/.test(c),'contador não mostra 5/4',(c.match(/Esta semana.{0,40}/)||[])[0]);
 w=await load('hers',S({logs:{e_1:[{date:iso(T0-7*DAY),sets:[bk(40)]}]}}),{agora:T0}); w.openWorkout('E'); c=txt(w); ok(/Última \([^)]*\): ?40 min/.test(c)&&!/RIR =/.test(c),'cartão da bike sem –× e sem RIR',(c.match(/Última.{0,30}/)||[])[0]);
 // 14
 {const x=w; let perg=0; x.confirm=m=>{perg++;return false}; const i=x.document.querySelector('input[data-id="e_1"][data-f="reps"]'); i.value='400'; x.onLog(i); i.closest('.setrow').querySelector('.chk').click(); await x._tick(50); const s=(x._ls('logs').e_1||[]).find(s=>s.date===H); ok(perg>=1&&!(s&&s.sets[0].done),'400 min pergunta antes de marcar',{perguntas:perg});}
 // 13 e fusão nos dois apps
 for(const a of ['hers','his']){ const cd={}; [0,1,2].forEach(k=>cd[iso(T0-k*DAY)]={steps:9000}); cd[H].z2min=25; const x=await load(a,S({logs:{},cardio:cd},a),{agora:T0}); x.renderHoje(); c=txt(x); ok(/25 min de cardio em 1 dia · média de 9\.000 passos/.test(c),a+': aba Hoje devolve minutos e passos'); ok(!/abdômen/.test(c.match(/Passos do dia.{0,80}/)[0]),a+': sem promessa de abdômen');
  x.fundirBackup({cardio:{}}); const y=await load(a,S({logs:{},cardio:{[H]:{steps:7000}}},a),{agora:T0}); y.fundirBackup({cardio:{[H]:{z2min:25}}}); y.setCardio('steps','7000'); const r=y._ls('cardio')[H]; ok(r.steps===7000&&(r.z2min===25||r.outro===25),a+': passos de um aparelho e minutos do outro se juntam',r);
  // apagar num aparelho não volta do outro
  y.setCardio('steps','8000'); const velho=JSON.parse(JSON.stringify(y._ls('cardio'))); await y._tick(5); y.setCardio('steps',''); y.fundirBackup({cardio:velho}); y.setCardio('outro','30'); ok(!(y._ls('cardio')[H].steps>0),a+': passos apagados não voltam'); ok(x._errors.length+y._errors.length===0,a+': sem erro de script',x._errors.concat(y._errors)[0]);}
 // troca
 w=await load('hers',S({logs:{}}),{agora:T0}); ok(w.doseReps('20 min',{n:'Elíptico em Z2',t:'cardio',r:'25-35 min'})==='20 min','outro aparelho herda os 20 min da vaga',w.doseReps('20 min',{n:'Elíptico em Z2',t:'cardio',r:'25-35 min'}));
 console.log('   altsDe(bike)',JSON.stringify(w.altsDe(w.exById('a_7')).map(x=>x.n+' '+x.r)));
 console.log(`${n-f}/${n}`); process.exit(f?1:0);
})().catch(e=>{console.error('FATAL',e);process.exit(2)});
