// RAIZ=orig usa a cópia intacta (aud2), RAIZ=fix usa o protótipo (lab/ciclo-treino)
console.error=()=>{};
const raiz='atual', H=require('../../harness.js');
const at=(d,h)=>new Date(d+'T'+h+':00').getTime();
const S=(kg,reps,rir='1',done=true)=>({kg:String(kg),reps:String(reps),rir:String(rir),done});
const out=(t,...a)=>console.log('['+t+']',...a.map(x=>typeof x==='string'?x:JSON.stringify(x)));
async function mk(app,o,agora){ const n=H.NS[app],s={}; for(const k in (o||{})) s[n+'_'+k+'_v1']=JSON.stringify(o[k]);
  const w=await H.load(app,s,{agora}); await w._tick(60); w.ST=w.eval('ST'); w.Notification=Object.assign(function(){},{permission:'denied'}); w.AudioContext=undefined; w.playChime=()=>{}; w.app=app; w.conf=[]; w.resp=()=>true; w.confirm=m=>{w.conf.push(m); return w.resp(m)}; w.min=m=>{w._off+=m*60000}; w.volta=()=>{ w.document.dispatchEvent(new w.Event('visibilitychange')); }; return w; }
const q=(w,id,k,f)=>w.document.querySelector(`input[data-id="${id}"][data-k="${k}"][data-f="${f}"]`);
function digita(w,id,k,kg,reps){ for(const [f,v] of [['kg',kg],['reps',reps]]){ if(v==null) continue; const i=q(w,id,k,f); if(!i){ if(f==='kg'&&q(w,id,k,'reps')) continue; throw new Error('sem campo '+id+' '+k+' '+f+' tela='+[...new Set([...w.document.querySelectorAll('input[data-id]')].map(x=>x.dataset.id))]); } i.value=String(v); i.dispatchEvent(new w.Event('input',{bubbles:true})); } }
const chk=(w,id,k)=>{ const i=q(w,id,k,'reps'); return i&&i.closest('.setrow').querySelector('.chk'); };
function marca(w,id,k){ const b=chk(w,id,k); if(!b) throw new Error('sem chk '+id+' '+k); b.click(); return b; }
const tela=(w)=>{ const o={}; w.document.querySelectorAll('input[data-f="reps"]').forEach(i=>{ const on=i.closest('.setrow').querySelector('.chk').classList.contains('on'); if(on) (o[i.dataset.id]=o[i.dataset.id]||[]).push(+i.dataset.k+1);}); return o; };
const logs=(w,ids)=>{ const o={}; for(const id of (ids||Object.keys(w.ST.logs))) if(w.ST.logs[id]) o[id]=w.ST.logs[id].map(s=>s.date.slice(5)+': '+(s.sets||[]).map(x=>(x.kg||'_')+'x'+(x.reps||'_')+(x.done?'v':'')).join(' ')); return o; };
const hist=w=>w.ST.session.history.map(h=>[h.date.slice(5),h.workoutId,h.sets,h.volume,Math.round(h.activeMs/60000)+'min']);
const lista=(w,d)=>w.dayEx(d).map((e,i)=>({id:w.exId(d,i),n:w.exSets(e),t:e.t,nome:e.n}));
function faz(w,id,ks,kg=20,reps=10){ for(const k of ks){ digita(w,id,k,kg,reps); marca(w,id,k); w.min(3); } }
const fecharTimer=w=>{ try{w.closeTimer()}catch(e){} };
const zera=()=>process.exit(0);
module.exports={mk,at,S,out,q,digita,chk,marca,tela,logs,hist,lista,faz,fecharTimer,H,raiz,zera};
