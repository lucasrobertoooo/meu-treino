const {load,NS}=require('../../harness');
const iso=d=>{const p=x=>String(x).padStart(2,'0');return d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate())};
const S=(v)=>v.map(x=>{const [kg,r,rir]=Array.isArray(x)?x:['',x];return {kg:String(kg??''),reps:String(r),rir:rir==null?'':String(rir),done:true}});
async function card(app,id,sess,o={}){
 const agora=new Date((o.dia||'2026-12-29')+'T10:00:00').getTime();
 const hs=sess.map(([n,v,x])=>{const d=new Date(agora);d.setDate(d.getDate()-n);return {date:iso(d),sets:S(v),plan:v.length,...(x||{})}});
 const ns=NS[app],seed={[ns+'_logs_v1']:JSON.stringify({[id]:hs,...(o.logs||{})}),[ns+'_meta_v1']:JSON.stringify(o.meta||{cicloComum:'2026-11-16',mesoDesde:'2026-11-16',progVer:'2026-11-15',local:o.casa?'casa':'academia'})};
 if(o.plan) seed[ns+'_plano_v1']=JSON.stringify(o.plan);
 const w=await load(app,seed,{agora}); await w._tick(80); const E=x=>{try{return w.eval(x)}catch(e){return 'ERRO '+e.message}};
 return {w,E,mostra(dia){E(`openWorkout('${dia}')`);return E(`(()=>{const inp=document.querySelector('input[data-id="${id}"][data-k="0"]');const c=inp&&inp.closest('.ex');if(!c)return 'sem card';const g=s=>[...c.querySelectorAll(s)].map(x=>x.textContent.replace(/\\s+/g,' ').trim());return JSON.stringify({nome:g('.name')[0],alvo:g('.target')[0],meta:g('.suggest'),aviso:g('.plateau,.holding,.swap'),aquec:g('.cue').filter(x=>/Aquec/.test(x)),ultima:g('.last')[0],col:g('.colhead')[0],cinza:[...c.querySelectorAll('.setrow')].map(r=>[...r.querySelectorAll('input')].map(i=>i.placeholder).join('|')),curva:g('.curva')},null,1)})()`)}};
}
module.exports={card,S,iso};
if(require.main===module)(async()=>{
 const T=async(t,...a)=>{const dia=a.pop();const c=await card(...a);console.log('\n### '+t+'\n'+c.mostra(dia)+'\nestado '+c.E(`JSON.stringify(progressState('${a[1]}',exDoLog('${a[1]}')))`)+(c.w._errors.length?c.w._errors:''));c.w.close()};
 const t15=[15,15,15];
 await T('dela hiperext 8 sessoes 12->15','hers','c3_hip',[[56,[12,12,12]],[49,[13,12,12]],[42,[14,13,13]],[35,[15,14,14]],[28,t15],[21,t15],[14,t15],[7,t15]],'C');
 await T('dela hiperext pausa 45 dias','hers','c3_hip',[[59,t15],[52,t15],[45,t15]],'C');
 await T('dela hiperext semana leve','hers','c3_hip',[[21,t15],[14,t15],[7,t15]],{dia:'2026-12-10'},'C');
 await T('dela caindo 15->9','hers','c3_hip',[[28,t15],[21,[13,12,11]],[14,[11,10,9]],[7,[10,9,8]]],'C');
 await T('dela passou pra 5kg no topo','hers','c3_hip',[[28,t15],[21,t15],[14,[[5,12],[5,12],[5,12]]],[7,[[5,15,2],[5,15,2],[5,15,2]]]],'C');
 await T('dela 5kg e depois sem anilha 15s','hers','c3_hip',[[28,t15],[21,t15],[14,[[5,12],[5,11],[5,10]]],[7,t15]],'C');
 await T('dela so 1a serie com kg','hers','c3_hip',[[14,t15],[7,[[5,12],15,15]]],'C');
 await T('dela casa flexao max','hers','a_6c',[[21,[8,6,5]],[14,[9,7,6]],[7,[10,8,6]]],{casa:1},'C');
 await T('dela casa parede','hers','c_4c',[[21,[30,30,30]],[14,[40,35,35]],[7,[45,45,45]]],{casa:1},'D');
 await T('dela casa abd/prancha misto','hers','b_8c',[[14,[15,15,15]],[7,[45,40,35]]],{casa:1},'B');
 await T('dela casa coice band','hers','b_3c',[[14,[20,20,20]],[7,[20,20,20]]],{casa:1},'B');
 await T('dela casa coice band nivel no kg','hers','b_3c',[[14,[[2,20],[2,20],[2,20]]],[7,[[2,20],[2,20],[2,20]]]],{casa:1},'B');
 process.exit()})();
