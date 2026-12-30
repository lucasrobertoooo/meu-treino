/* A meta compara ORDEM com ORDEM: faltar, não marcar, adiantar, trocar outro ou mudar a ordem só
   hoje não pode baixar nem congelar o peso. E o peso que a pessoa baixou por escolha é respeitado. */
const H=require('./harness'), {load}=H; if(process.env.HIS) H.APPS.his=process.env.HIS; if(process.env.HERS) H.APPS.hers=process.env.HERS;
let n=0,f=0; const ok=(c,m,x)=>{ n++; if(!c) f++; console.log(c?'  ✓':'  ✗',m,c?'':JSON.stringify(x)); };
const T0=new Date('2027-01-11T18:00:00').getTime(), W=7*864e5, kgDe=v=>+String(v).split('x')[0];
const alvo=(g,k)=>g.alvos&&g.alvos.length?g.alvos[Math.min(k,g.alvos.length-1)]:g;
const txt=g=>g?g.kg+'x'+g.reps:'-';
/* Quem toca só no ✓: grava a meta tal qual. ev(s) devolve {fora, antes, ordem} da semana s. */
async function roda(app,d,ev,N=8){ let st={}; const R={}, C=R._c=[];
  for(let s=0;s<N;s++){ const w=await load(app,st,{agora:T0+s*W}); await w._tick(20); const v=ev(s)||{}; if(v.antes) v.antes(w);
    let l=w.dayEx(d); if(v.ordem) l=v.ordem(l);
    for(const e of w.dayEx(d)) if(e.t!=='cardio'&&!w.semCarga(e)) { const g=w.progressState(w.exLogId(e),e).sug; (R[e.id]=R[e.id]||[]).push(txt(g)); if(g&&/que de costume/.test(g.why)) C.push([s,e.id,g.why]); }
    for(const e of l){ const id=w.exLogId(e), r=w.parseRange(e.r); if(e.t==='cardio'||w.semCarga(e)||e.id===v.fora) continue; const g=w.progressState(id,e).sug;
      w.upsertToday(id,Array.from({length:w.exSets(e)},(_,k)=>{ const a=g?alvo(g,k):{kg:e.t==='comp'?40:20,reps:r.min}; return {kg:String(a.kg),reps:String(a.reps),rir:'2',done:true}; })); }
    st=Object.fromEntries(w.localStorage._map); w.close(); } return R; }
const porUltimo=(d,j)=>w=>{ const x=w.dayEx(d).map(e=>e.id).filter(z=>z!==j), c=x.findIndex(z=>w.dayEx(d).find(e=>e.id===z).t==='cardio'); x.splice(c<0?x.length:c,0,j); w.planGravarOrdem(d,x,'hoje'); };
/* Uma sessão digitada por semana num exercício só; devolve a meta da semana seguinte. */
async function mao(app,d,id,L){ let st={}; for(let s=0;s<=L.length;s++){ const w=await load(app,st,{agora:T0+s*W}); await w._tick(20); const e=w.dayEx(d).find(x=>x.id===id); if(s===L.length){ const g=w.progressState(id,e).sug; w.close(); return g; }
    const [kg,dr,ord]=L[s]; if(ord) porUltimo(d,id)(w); const r=w.parseRange(e.r); w.upsertToday(id,Array.from({length:w.exSets(e)},()=>({kg:String(kg),reps:String(r.min+dr),rir:'2',done:true}))); st=Object.fromEntries(w.localStorage._map); w.close(); } }
(async()=>{ for(const app of ['his','hers']){ for(const d of ['A','B','C','D']){ const w=await load(app,{}); await w._tick(20); const ids=w.dayEx(d).filter(e=>e.t!=='cardio').map(e=>e.id); const alt={}; for(const e of w.dayEx(d)) alt[e.id]=(w.altsDe(e)||[])[0]; const ajuda=ids.filter(i=>w.cargaDeAjuda(i)); w.close(); if(ids.length<2) continue;
    const c=await roda(app,d,()=>null), dif=(r,j)=>ids.filter(i=>i!==j&&r[i]&&r[i].join()!==c[i].join()).map(i=>[i,r[i].join(' '),c[i].join(' ')]);
    for(const [nome,q] of [['1 falta',s=>s===4],['falta sempre (depois da estreia)',s=>s>=1]]) for(const j of ids.slice(0,3)){ const x=dif(await roda(app,d,s=>q(s)?{fora:j}:null),j); ok(!x.length,`${app} ${d} ${nome} de ${j}: os outros seguem iguais`,x); }
    const j=ids[1], desce=r=>ids.filter(i=>r[i]&&!ajuda.includes(i)&&r[i].slice(6).some(v=>kgDe(v)<kgDe(r[i][4]))).map(i=>[i,r[i].join(' ')]);
    const u=ids[ids.length-1], ad=l=>[...l.filter(e=>e.id===u),...l.filter(e=>e.id!==u)];
    let x=desce(await roda(app,d,s=>s===5?{ordem:ad}:null)); ok(!x.length,`${app} ${d} adiantar ${u} um dia não baixa peso depois`,x);
    x=desce(await roda(app,d,s=>s===5?{antes:porUltimo(d,j)}:null)); ok(!x.length,`${app} ${d} ${j} por último um dia: o peso volta na semana seguinte`,x);
    if(alt[ids[0]]){ x=(await roda(app,d,s=>s===5?{antes:w=>w.planGravarTroca(ids[0],alt[ids[0]],'hoje')}:null))._c; ok(!x.length,`${app} ${d} trocar ${ids[0]} só hoje: ninguém está 'mais cedo/tarde que de costume'`,x); } }
  const [d,id]=app==='his'?['A','a_2']:['A','c_3'];
  let g=await mao(app,d,id,[[40,1],[30,1,1]]); ok(g.kg===30,`${app} ${id} baixado de 40 para 30 por escolha num dia fora de ordem: fica 30`,txt(g));
  if(app==='hers'){ const w=await load(app,{}); await w._tick(20); const p=w.posOfExId('b2_grv'); w.close(); g=await mao(app,p.day,'b2_grv',[[25,-1],[30,-2,1]]); ok(g.kg===25,'hers graviton: mais ajuda no dia por último não vira a régua',txt(g)); } }
 console.log(`\n${n-f}/${n} ok`); process.exit(f?1:0); })();
