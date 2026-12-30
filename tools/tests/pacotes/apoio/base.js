const {load,D,NS}=require('../../harness');
// semeia n semanas de treinos completos (A..D) terminando ontem-ish. Devolve window com E()
async function app(a,{semanas=3,agora,ritmo=1,transicao=2,naoTreinou=0,extraSeed}={}){
  const w=await load(a,{}, {agora}); await w._tick(40);
  const E=x=>{ try{ return w.eval(x);}catch(e){ return 'ERRO '+e.message; } };
  if(semanas>0){
    E(`(()=>{
      const dias=['A','B','C','D'], hoje=today(); let k=0;
      for(let s=${semanas};s>0;s--) for(let i=0;i<4;i++){
        const off=(s-1)*7+[6,5,3,2][i]+${naoTreinou}; const dt=dateAdd(hoje,-off), d=dias[i];
        let min=0, n=0;
        dayEx(d).forEach((e,j)=>{ const id=exId(d,j), r=parseRange(e.r), ns=parseInt(e.s)||3;
          const reps=e.t==='cardio'?String(parseInt(e.r)):String(r.lo||10);
          (ST.logs[id]=ST.logs[id]||[]).push({date:dt,sets:Array.from({length:ns},()=>({kg:e.t==='cardio'?'':'20',reps,rir:'2',done:true}))});
          min+= e.t==='cardio'?cardioMinutes(e):exMinutes(e,ns)*${ritmo}+${transicao}; n+=ns; });
        const st=new Date(dt+'T18:00:00').getTime();
        ST.session.history.push({date:dt,workoutId:d,startAt:st,endAt:st+min*60000,durationMs:min*60000,activeMs:min*60000,sets:n,volume:1000});
      } saveK('logs'); saveK('session'); })()`);
  }
  return {w,E};
}
// faz n séries do exercício i
const faz=(E,d,i,n)=>E(`(()=>{const e=dayEx('${d}')[${i}];const N=${n==null?'exSets(e)':n};upsertToday(exId('${d}',${i}),Array.from({length:Math.max(N,exSets(e))},(_,k)=>k<N?({kg:e.t==='cardio'?'':'20',reps:e.t==='cardio'?String(parseInt(e.r)):String(parseRange(e.r).lo||10),rir:'2',done:true}):({kg:'',reps:'',rir:'',done:false})))})()`);
module.exports={app,faz,D};
