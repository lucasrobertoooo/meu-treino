// comparação de regras de escolha, em JS puro sobre o plano extraído do app real
const P=require('./plano.json');const D=86400000;
function rng(s){return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
// dia 0 = segunda
const FIXO={2:[0,3],3:[0,2,4],4:[0,1,3,4],5:[0,1,2,3,4]};
function agenda(tipo,sem,r){const v=[];for(let s=0;s<sem;s++){let ds;
 if(tipo[0]==='f')ds=FIXO[+tipo[1]];
 else{const n0=+tipo[1];let n=n0+(r()<.25?-1:r()<.33?1:0);if(s%8===6)n=Math.min(n,1);n=Math.max(0,Math.min(6,n));ds=[0,1,2,3,4,5,6].map(x=>[r()+(x===6?.5:0),x]).sort((a,b)=>a[0]-b[0]).slice(0,n).map(x=>x[1]).sort((a,b)=>a-b)}
 for(const d of ds)v.push(s*7+d)}return v}
const mk=app=>{const pl=P[app],dias=pl.dias,F=Object.keys(dias).filter(d=>Object.keys(dias[d].dir).some(m=>m!=='cardio')),T=pl.meta,peso=m=>pl.tier[m]===1?3:pl.tier[m]===2?2:1;
 const mus=Object.keys(T).filter(m=>m!=='cardio');
 const ult=(h,d)=>{for(let i=h.length-1;i>=0;i--)if(h[i][1]===d)return h[i][0];return -999};
 const naSemana=(h,t)=>{const i=Math.floor(t/7)*7;return h.filter(x=>x[0]>=i&&x[0]<t&&F.includes(x[1])).length};
 const seq=Object.keys(dias);
 const extra=(h,t)=>dias.E&&naSemana(h,t)>=4&&ult(h,'E')<Math.floor(t/7)*7;
 const R={
  fila:(h,t)=>h.length?seq[(seq.indexOf(h[h.length-1][1])+1)%seq.length]:'A',
  filaSemE:(h,t)=>{if(extra(h,t))return'E';for(let i=h.length-1;i>=0;i--)if(F.includes(h[i][1]))return F[(F.indexOf(h[i][1])+1)%F.length];return'A'},
  maisAntigo:(h,t)=>{if(extra(h,t))return'E';return F.slice().sort((a,b)=>ult(h,a)-ult(h,b)||F.indexOf(a)-F.indexOf(b))[0]},
  superiorSemanal:(h,t)=>{if(extra(h,t))return'E';if(app!=='hers')return R.maisAntigo(h,t);if(h.length&&t-ult(h,'B')>=7)return'B';return ['A','C','D'].concat(naSemana(h,t)>=3?['B']:[]).sort((a,b)=>ult(h,a)-ult(h,b)||(a<b?-1:1))[0]},
  falta:(h,t)=>{if(extra(h,t))return'E';const fez={};for(const [x,d] of h)if(t-x<7&&t>x)for(const m of mus)fez[m]=(fez[m]||0)+(dias[d].mg[m]||0);
    const on=h.length&&h[h.length-1][0]===t-1?dias[h[h.length-1][1]].dir:{};
    const sc=d=>{let s=0;for(const m of mus){const f=Math.max(0,T[m]-(fez[m]||0));s+=peso(m)*Math.min(dias[d].mg[m]||0,f)/T[m];if(on[m]&&dias[d].dir[m]&&m!=='core')s-=.5*peso(m)}return s};
    return F.slice().sort((a,b)=>sc(b)-sc(a)||ult(h,a)-ult(h,b))[0]},
 };
 R.faltaAntigo=(h,t)=>{if(extra(h,t))return'E';// só escolhe entre os 2 dias há mais tempo parados
    const c=F.slice().sort((a,b)=>ult(h,a)-ult(h,b)||F.indexOf(a)-F.indexOf(b)).slice(0,2);if(!h.length)return'A';
    const on=h[h.length-1][0]===t-1?dias[h[h.length-1][1]].dir:{};const fez={};for(const [x,d] of h)if(t-x<14&&t>x)for(const m of mus)fez[m]=(fez[m]||0)+(dias[d].mg[m]||0)/2;
    const sc=d=>{let s=0;for(const m of mus){s+=peso(m)*Math.min(dias[d].mg[m]||0,Math.max(0,T[m]-(fez[m]||0)))/T[m];if(on[m]&&dias[d].dir[m]&&m!=='core')s-=.5*peso(m)}return s};return sc(c[1])>sc(c[0])+.3?c[1]:c[0]};
 return {R,F,T,mus,dias,ult,seq,peso};};
function mede(app,regra,tipo,obed,seeds=40,sem=33){const {R,F,T,mus,dias,ult,seq,peso}=mk(app);const f=R[regra];const o={vol:{},vis:0,sup:0,flip:0,semtreino:0,soB:0,bike:0,gap:{},cons:0,consT:0,rep:[],card:0,dcard:0,contra:0};let W=0;
 for(let s=1;s<=seeds;s++){const r=rng(s*977+7);const ag=agenda(tipo,sem,r);const set=new Set(ag);const h=[];let ant=null;const last={};
  for(let t=0;t<sem*7;t++){const g=t>=35;const sug=f(h,t);
   if(g&&ant&&ant.nt&&ant.s!==sug)o.flip++;if(g&&ant&&ant.nt)o.semtreino++;
   if(g&&h.length){ // cartão atual do app (>=9 dias), parada geral <7
     const lst=(app==='hers'?['gluteo','gluteo_med','quadriceps','posterior','costas']:['peito_sup','costas','ombro_lat','biceps','triceps']).filter(m=>last[m]!=null&&t-last[m]>=9);const v=t-h[h.length-1][0]<7&&lst.length;o.dcard++;if(v){o.card++;const i0=seq.indexOf(sug);const alvo=seq.map((_,k)=>seq[(i0+k)%seq.length]).find(d=>lst.some(m=>dias[d].dir[m]));if(alvo!==sug)o.contra++}}
   if(!set.has(t)){ant={s:sug,nt:true};continue}
   let d=sug;if(obed<1&&r()>=obed)d=seq[Math.floor(r()*seq.length)];
   if(g){o.vis++;const prox=h.length?seq[(seq.indexOf(h[h.length-1][1])+1)%seq.length]:'A';if(sug!==prox)o.sup++;if(d==='E')o.soB++;o.bike+=dias[d].bike;
    for(const m of mus){o.vol[m]=(o.vol[m]||0)+(dias[d].mg[m]||0)}
    for(const m of mus)if(dias[d].dir[m]&&last[m]!=null)(o.gap[m]=o.gap[m]||[]).push(t-last[m]);
    if(h.length&&h[h.length-1][0]===t-1){o.consT++;if(mus.some(m=>m!=='core'&&dias[d].dir[m]&&dias[h[h.length-1][1]].dir[m]))o.cons++}
    if(ult(h,d)>-900)o.rep.push(t-ult(h,d));}
   for(const m of mus)if(dias[d].dir[m])last[m]=t;h.push([t,d]);ant={s:sug,nt:false}}
  W+=sem-5}
 const q=(a,p)=>a&&a.length?a.sort((x,y)=>x-y)[Math.floor((a.length-1)*p)]:0;
 let cob=0,cp=0;for(const m of mus){cob+=peso(m)*Math.min(1,o.vol[m]/W/T[m]);cp+=peso(m)}
 return {vol:Object.fromEntries(mus.map(m=>[m,+(o.vol[m]/W).toFixed(1)])),cob:Math.round(100*cob/cp),porSem:+(o.vis/W).toFixed(1),soBike:Math.round(100*o.soB/o.vis),bike:Math.round(o.bike/W),pularLetra:Math.round(100*o.sup/o.vis),muda:Math.round(100*o.flip/Math.max(1,o.semtreino)),consec:o.consT?Math.round(100*o.cons/o.consT):0,rep50:q(o.rep,.5),rep90:q(o.rep,.9),rep14:Math.round(100*o.rep.filter(x=>x>14).length/o.rep.length),gapMax:Object.fromEntries(mus.map(m=>[m,q(o.gap[m],.9)])),card:Math.round(100*o.card/o.dcard),contra:Math.round(100*o.contra/Math.max(1,o.card))}}
module.exports={mk,mede,agenda,rng};
if(require.main===module)for(const app of (process.argv[2]||'hers,his').split(','))for(const ob of [1,.8])for(const t of ['f2','f3','f4','f5','i2','i3','i4']){console.log(`\n== ${app} ${t} obediência ${ob}`);for(const r of ['fila','filaSemE','maisAntigo','superiorSemanal','falta','faltaAntigo']){if(app==='his'&&(r==='superiorSemanal'||r==='filaSemE'))continue;const m=mede(app,r,t,ob);const V=app==='hers'?['gluteo','gluteo_med','quadriceps','posterior','costas','peito_med','core']:['peito_sup','costas','ombro_lat','triceps','biceps','quadriceps'];
console.log(r.padEnd(15),`cob ${m.cob}% bike-só ${m.soBike}% bike ${m.bike}min letra≠ ${m.pularLetra}% muda ${m.muda}% consec ${m.consec}% rep ${m.rep50}/${m.rep90}/${m.rep14}% card ${m.card}% contra ${m.contra}% |`,V.map(x=>x.slice(0,9)+' '+m.vol[x]+'('+m.gapMax[x]+'d)').join(' '))}}
