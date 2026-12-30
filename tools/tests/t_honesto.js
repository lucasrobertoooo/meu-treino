/* ✓ honesto: cada bloco falha no app de hoje e passa com a versão 2. Roda nos dois apps. */
const {load,D,NS}=require(process.env.H||'./harness');
const T0=Date.parse('2026-11-16T18:00:00-03:00');
let F=0,N=0; /* Partes que esperam o sim do Lucas e da Priscila (segurar a subida sem confirmar; perguntar as reps): AVAL=1 cobra. */
const AVAL=/pergunta aparece na última|tocar nas reps confirma|tela final: sem recorde presumido|degrau sem confirmar|app subiu o peso no meio/;
const ok=(i,c,m,x)=>{ if(!process.env.AVAL&&AVAL.test(m)) return; N++; if(!c) F++; console.log((c?'  ok   ':'  FALHA')+' ['+i+'] '+m+(c?'':' · '+JSON.stringify(x))); };
const S=a=>a.map(([kg,reps,rir,pre])=>({kg:String(kg),reps:String(reps),rir:rir==null?'':String(rir),done:true,...(pre?{pre:1}:{})}));
const relogio=w=>w.eval(`(()=>{const P=Object.getPrototypeOf(Date)||Date;class X extends P{constructor(...a){if(a.length)super(...a);else super(window.__t)}static now(){return window.__t}};window.Date=X})()`);
(async()=>{ for(const app of ['his','hers']){ console.log('== '+app); const ns=NS[app], L=logs=>({[ns+'_logs_v1']:JSON.stringify(logs)});
  const w0=await load(app,{}); await w0._tick(30);
  const todos=[]; for(const d of w0.diasProg()) w0.dayEx(d).forEach((e,i)=>{ const r=w0.parseRange(e.r); if(e.t!=='cardio'&&!r.tempo&&!r.livre&&!w0.semCarga(e)&&!w0.cargaDeAjuda(w0.exLogId(e))) todos.push({e,d,i,id:w0.exLogId(e),r,n:w0.exSets(e)}); });
  const a=todos[0], Q=(w,x,k,f)=>w.document.querySelector(`input[data-id="${x.id}"][data-k="${k}"][data-f="${f}"]`), chk=(w,x,k)=>Q(w,x,k,'reps').closest('.setrow').querySelector('.chk');
  const tela=async(x,sets)=>{ const w=await load(app,L({[x.id]:[{date:D(14),sets},{date:D(7),sets}]})); await w._tick(30); w.openWorkout(x.d); await w._tick(10); return w; };
  const seg=(x,h,n)=>{ };
  // 0: ✓ sem digitar não é recorde
  let w=await tela(a,S(Array.from({length:a.n},()=>[20,a.r.min,2])));
  ok(6,Q(w,a,0,'rir').placeholder==='RIR','RIR antigo não aparece em cinza como se fosse valer',Q(w,a,0,'rir').placeholder);
  chk(w,a,0).click(); await w._tick(10);
  ok(0,!w.isPRSession(a.id,w.todaySession(a.id).sets),'um toque sem digitar não vira recorde',w.todaySession(a.id).sets[0]);
  // 5: digitar na série 2 não apaga campo novo da série 1
  const t=w.todaySession(a.id).sets.map((s,j)=>j?s:{...s,xx:7}); w.upsertToday(a.id,t); const c1=Q(w,a,1,'reps'); c1.value='9'; w.onLog(c1);
  ok(5,w.todaySession(a.id).sets[0].xx===7,'campo novo da série sobrevive à digitação na outra',w.todaySession(a.id).sets[0]); w.close();
  // 1: a pergunta
  w=await tela(a,S(Array.from({length:a.n},()=>[20,a.r.min,2])));
  for(let k=0;k<a.n;k++){ chk(w,a,k).click(); await w._tick(5); if(k<a.n-1&&w.document.querySelector('.perg')) ok(1,false,'não pergunta antes da última',k); }
  ok(1,!!w.document.querySelector('.perg'),'pergunta aparece na última série');
  if(w.responderReps){ const u=()=>w.todaySession(a.id).sets[a.n-1], m=+u().reps;
    w.responderRir(2); ok(1,u().pre===1&&u().rir==='2'&&!!w.document.querySelector('.perg'),'só "sobraram" não prova as reps',u());
    w.responderReps(m-1); ok(1,!u().pre&&+u().reps===m-1&&!w.document.querySelector('.perg'),'tocar nas reps confirma e fecha',u());
  } else ok(1,false,'tocar nas reps confirma a série');
  // remover série com a pergunta aberta não deixa botão morto no descanso
  if(w.perguntarSerie){ const s2=w.todaySession(a.id).sets.map(s=>({...s,pre:1,rir:''})); w.upsertToday(a.id,s2); w.perguntarSerie(a.id,a.n-1); const antes=w.document.querySelectorAll('.perg').length; w.confirm=()=>true; w.removeSet(a.id,0); ok(1,antes>0&&!w.document.querySelector('.perg'),'remover série fecha a pergunta em todas as telas',[antes,w.document.querySelectorAll('.perg').length]); }
  w.close();
  // 1: recorde confirmado na tela de conclusão
  { const dia=todos[0].d, ult=todos.filter(x=>x.d===dia&&x.r.min+3<=12).slice(-1)[0], logs={}; for(const e of w0.dayEx(dia)){ const r=w0.parseRange(e.r); logs[w0.exLogId(e)]=[{date:D(7),sets:S(Array.from({length:w0.exSets(e)},()=>[20,r.min||20,1]))}]; }
    w=await load(app,L(logs)); await w._tick(30); w.openWorkout(dia); const rows=()=>[...w.document.querySelectorAll('.setrow')], idx=rows().map((r,i)=>[r.querySelector('input').dataset.id===ult.id?1:0,i]).sort((x,y)=>x[0]-y[0]||x[1]-y[1]);
    for(const [,i] of idx){ const r=rows()[i]; for(const f of ['kg','reps']){ const c=r.querySelector(`[data-f=${f}]`); if(c&&!(+c.placeholder.replace(',','.')>0)) c.value='10'; } r.querySelector('.chk').click(); await w._tick(2); } await w._tick(800);
    const hero=()=>(w.document.querySelector('#celebration .celeb-hero')||{}).className||''; const antes=hero(); if(w.responderReps) w.responderReps(+w.todaySession(ult.id).sets.slice(-1)[0].reps+2);
    ok(1,!/ pr/.test(antes)&&/ pr/.test(hero()),'tela final: sem recorde presumido, e o recorde confirmado aparece',{antes,depois:hero()}); w.close(); }
  // 2 e 3: escada
  const x=todos.find(y=>y.r.max-y.r.min>=2&&y.r.max<=12&&y.n>=3), {min:p,max:b}=x.r, g=s=>w0.suggestFrom(S(s),x.e,x.id,s.length), kgs=s=>{const q=g(s); return (q.alvos||s.map(()=>q)).map(z=>z.kg).join('/')};
  const idx=app==='his'?2:3;
  if(app==='his'||process.env.AVAL){
  ok(idx,kgs([[20,b+2,3],[22,p+1,1],[22,p+1,1]])==='22/22/22','o app subiu o peso no meio: a 1ª série acompanha',kgs([[20,b+2,3],[22,p+1,1],[22,p+1,1]]));
  { const q=g([[20,b+2,3],[22,p+1,1],[22,p+1,1]]); ok(idx,q.alvos&&q.alvos[0].reps>=q.alvos[1].reps,'a 1ª série não recebe meta menor que a 2ª',q.alvos); }
  ok(idx,kgs([[30,p,1],[24,b,2],[24,b,1]])==='30/24/24','série leve depois da pesada fica como está');
  ok(idx,kgs([[20,b,1],[24,b-1,1],[28,p,0]])==='20/24/28','pirâmide fica como está',kgs([[20,b,1],[24,b-1,1],[28,p,0]]));
  ok(idx,kgs([[10,15,null],[30,p+1,1],[30,p,1]])==='10/30/30','aquecimento anotado fica como está');
  { let s=[[20,b+2,3],[22,b-1,1],[22,b-1,1]],top=22; for(let j=0;j<8;j++){ const q=g(s),al=k=>q.alvos?q.alvos[Math.min(k,q.alvos.length-1)]:q; s=[0,1,2].map(k=>[al(k).kg,al(k).reps,1]); top=Math.max(...s.map(z=>z[0])); } ok(idx,top>22,'cumprindo toda meta por 8 treinos a carga sobe',s); }
  }
  // 4: estreia só no ✓ não ensina nada
  for(const y of todos.filter(z=>z.d===a.d&&z!==a)){ const v=await tela(a,S(Array.from({length:a.n},()=>[20,a.r.min,2]))); if(!v.cargaEstimada(y.e,y.id)){ v.close(); continue; }
    chk(v,y,0).click(); await v._tick(10); const f=v.viesFamilia(v.fichaDe(y.e).g), av=(v.document.getElementById('aj_'+y.id)||{}).textContent||''; ok(4,f===1&&!/Carga certa/.test(av),'estreia só no ✓: não diz "Carga certa" nem rebaixa a família',{f,av}); v.close(); break; }
  // 0: quem nunca confirma não sobe sem fim
  { w=await load(app,{},{agora:T0}); await w._tick(20); w.__t=T0; relogio(w); const kg=[]; let sets=Array.from({length:a.n},()=>({kg:'20',reps:String(a.r.min),rir:'',done:true,pre:1}));
    for(let j=0;j<40;j++){ w.__t=T0+j*7*864e5; const q=j&&w.suggestNext(a.id,a.e); if(q) sets=sets.map((_,k)=>{ const z=q.alvos?q.alvos[Math.min(k,q.alvos.length-1)]:q; return {kg:String(z.kg),reps:String(z.reps),rir:'',done:true,pre:1}; }); w.upsertToday(a.id,sets.map(s=>({...s}))); kg.push(Math.max(...sets.map(s=>+s.kg))); }
    const deg=new Set(kg.filter(v=>v>20)).size; ok(0,deg<=(app==='his'?1:0),'40 semanas só no ✓: '+(app==='his'?'no máximo um degrau':'nenhum degrau')+' sem confirmar',[...new Set(kg)]); w.close(); }
  // 7: guarda: queda real com a última no ✓ continua sendo percebida; e a causa real do alarme (pular exercício) não segura a carga
  { const mk=q=>S(Array.from({length:a.n},(_,k)=>k<a.n-1?[24,q-k,0]:[24,a.r.min+2,null,1])), h=[2,1,0,-1].map((d,i)=>({date:D(28-i*7),sets:mk(a.r.min+d)})); w=await load(app,L({[a.id]:h})); await w._tick(20); ok(7,w.progressState(a.id,a.e).k==='fadiga','queda real com a última série no ✓ ainda dá "fadiga"',w.progressState(a.id,a.e).k); w.close(); }
  { w=await load(app,{},{agora:T0}); await w._tick(20); w.__t=T0; relogio(w); const M={}; for(let s=0;s<4;s++){ w.__t=T0+s*7*864e5; w.dayEx(a.d).forEach((e,i)=>{ if(i===1||e.t==='cardio') return; const id=w.exLogId(e), r=w.parseRange(e.r), q=w.progressState(id,e), u=q&&q.sug, y=todos.find(z=>z.id===id), kg=y&&u&&!u.est?u.kg:20; for(let k=1;k<=w.exSets(e);k++) w.upsertToday(id,S(Array.from({length:k},()=>[kg,r.max||20,2]))); if(y) (M[id]=M[id]||[]).push(kg); }); }
    const presos=Object.entries(M).filter(([,v])=>Math.max(...v)<=20); ok(7,!presos.length,'pular sempre o 2º exercício não congela os seguintes',presos); w.close(); }
  // 8
  { const v=q=>app==='his'?w0.ajusteDaSerie(x.e,x.id,S([[20,b,q]]),1,{kg:20,reps:b,de:20}).kg:w0.alvosPorSerie(S([[20,p,q],[20,p,q],[20,p,q]]),x.r).map(z=>z.reps).join('/'); ok(8,v(4)!==v(3)&&v(5)===v(4),'3 e 4 sobrando dão respostas diferentes, 4 e 5 iguais: o último botão é 4+',[v(3),v(4),v(5)]); }
  w0.close(); }
 console.log(`\n${N-F}/${N} ok`); process.exit(F?1:0); })();
