const H=require('../../harness');
if(process.env.RAIZ){ H.APPS.his=process.env.RAIZ+'/MeuTreino/index.html'; H.APPS.hers=process.env.RAIZ+'/Treino-Ela/index.html'; }
const T=(iso,h='10:00:00')=>new Date(iso+'T'+h).getTime();
const add=(iso,n)=>{const d=new Date(iso+'T12:00:00');d.setDate(d.getDate()+n);const p=x=>String(x).padStart(2,'0');return d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate());};
async function abre(app, st, iso, hora, extra){ const w=await H.load(app, {...(st||{})}, {agora:T(iso,hora), ...(extra||{})});
  w.HTMLElement.prototype.scrollIntoView=()=>{};
  w.E=s=>{try{return w.eval(s)}catch(e){return 'ERRO '+e.message}}; w.st=()=>Object.fromEntries([...w.localStorage._map]); return w; }
const fecha=w=>{const s=w.st();w.close();return s;};
// treina o dia pela tela. fn(info,k) -> {kg,reps,rir} | null (aceita o cinza) | false (nao faz)
function treinar(w,d,fn){ const out=[];
  w.E(`openWorkout('${d}')`);
  const n=w.E(`dayEx('${d}').length`);
  for(let i=0;i<n;i++){
    const info=w.eval(`(()=>{const e=dayEx('${d}')[${i}],id=exId('${d}',${i}),st=progressState(id,e),s=st&&st.sug;return JSON.stringify({id,n:e.n,r:e.r,t:e.t,sets:exSets(e),rng:parseRange(e.r),sem:semCarga(e),k:st&&st.k,msg:st&&st.msg,nota:st&&st.nota,sug:s?{kg:s.kg,reps:s.reps,why:s.why,est:!!s.est}:null})})()`);
    const inf=JSON.parse(info); const feitos=[];
    for(let k=0;k<inf.sets;k++){
      const q=f=>w.document.querySelector(`input[data-id="${inf.id}"][data-k="${k}"][data-f="${f}"]`);
      inf.cinza={kg:q('kg')?q('kg').placeholder:'',reps:q('reps')?q('reps').placeholder:''};
      const v=fn(inf,k,feitos); if(v===false) continue;
      if(v) for(const f of ['kg','reps','rir']) if(v[f]!=null&&q(f)){ q(f).value=String(v[f]); q(f).dispatchEvent(new w.Event('input',{bubbles:true})); }
      const c=q('reps').closest('.setrow').querySelector('.chk'); c.click();
      const ls=JSON.parse(w.E(`JSON.stringify((todaySession('${inf.id}')||{sets:[]}).sets[${k}]||{})`)); feitos.push(ls);
      w.E(`(()=>{try{closeTimer()}catch(e){}})()`);
    }
    out.push({...inf,feitos});
  }
  w.E(`(()=>{try{if(isSessionActive()) endSession(true)}catch(e){}})()`);
  return out; }
module.exports={H,T,add,abre,fecha,treinar};
