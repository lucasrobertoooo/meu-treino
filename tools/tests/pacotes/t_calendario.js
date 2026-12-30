/* Calendário longo. Uso: node t_calendario.js [pasta com his.html e hers.html]. Sem pasta, testa o app atual.
   Em tools/tests, trocar o require do harness por './harness'. */
const H=require('../harness'), {load,NS}=H; const dir='';
if(dir) for(const a of ['his','hers']) H.APPS[a]=require('path').resolve(dir,a+'.html');
let f=0,n=0; const ok=(c,m,x)=>{ n++; if(!c)f++; console.log((c?'  ok   ':'  FALHA ')+m+(c||x===undefined?'':'  -> '+String(typeof x==='string'?x:JSON.stringify(x)).slice(0,200))); };
const D=s=>Date.parse(s+'T18:00:00-03:00'), add=(s,k)=>new Date(Date.parse(s+'T12:00:00Z')+k*864e5).toISOString().slice(0,10);
const set=(kg,r)=>({kg:String(kg||20),reps:String(r||10),rir:'2',done:true});
const txt=w=>w.document.getElementById('app').textContent.replace(/\s+/g,' ');
async function abre(app,data,meta,extra){ const s={[NS[app]+'_meta_v1']:JSON.stringify({cicloComum:'2026-11-16',mesoDesde:'2026-11-16',progVer:'2026-11-15',...meta})}; for(const k in extra||{}) s[NS[app]+'_'+k+'_v1']=JSON.stringify(extra[k]); return load(app,s,{agora:D(data)}); }
const w0={}; const ids=async(app)=>{ const w=w0[app]||(w0[app]=await abre(app,'2026-11-16',{},{})); const o={}; for(const d of ['A','B','C','D']) o[d]=w.dayEx(d).filter(e=>e.t!=='cardio').map((e,i)=>({id:w.exLogId(e),e})); return o; };
/* logs(datas): {data:'A'...} -> todos os exercícios do dia */
async function logs(app,dias,kgDe){ const I=await ids(app),L={}; for(const [dt,d] of dias) for(const {id,e} of I[d]) (L[id]=L[id]||[]).push({date:dt,sets:[0,1,2].map(()=>set(kgDe?kgDe(id,dt,e):20))}); return L; }
const quatro=(ini,sem)=>{ const o=[]; for(let k=0;k<sem;k++) [['A',0],['B',1],['C',3],['D',4]].forEach(([d,q])=>o.push([add(ini,k*7+q),d])); return o; };
(async()=>{
 for(const app of ['his','hers']){ console.log('== '+app);
  { // semanas seguidas: ter qui sab | qua sex dom | seg qua sex... em dias que variam, 3 por semana, 8 semanas
    const pad=[[0,2,4],[4,5,6],[0,1,2],[3,5,6],[0,1,3],[4,5,6],[0,2,3],[2,4,6]]; const dias=[]; pad.forEach((p,k)=>p.forEach((q,j)=>dias.push([add('2026-11-16',k*7+q),'ABCD'[j]])));
    const L=await logs(app,dias); let ruim=[]; for(let q=28;q<56;q++){ const h=add('2026-11-16',q), LL={}; for(const id in L) LL[id]=L[id].filter(s=>s.date<=h); const w=await abre(app,h,{},{logs:LL}); if(w.weekStreak()<Math.floor(q/7)) ruim.push(h+':'+w.weekStreak()); w.close(); }
    ok(!ruim.length,'semanas seguidas não cai para quem fez 3 treinos toda semana',ruim);
    const seg=add('2026-11-16',56); const w=await abre(app,seg,{},{logs:L}); ok(w.workoutsThisWeek()===0,'na segunda, antes de treinar, esta semana é 0',w.workoutsThisWeek());
    w.setTab('corpo'); ok(!/Séries esta semana/.test(txt(w)),'Corpo não chama 7 dias corridos de "esta semana"'); w.close(); }
  { // datas
    const I=await ids(app), id=I.A[0].id, ph=['2026-01-05','2027-01-05','2028-01-05'];
    const bw=[]; for(let k=0;k<110;k++) bw.push({date:add('2025-11-20',k*7),kg:Math.round((80+k*.03)*10)/10});
    const w=await abre(app,'2028-01-06',{mesoDesde:'2028-01-03'},{logs:{[id]:[{date:'2026-01-05',sets:[set()]},{date:'2028-01-03',sets:[set()]}]},bw,photometa:ph.map((date,i)=>({id:'p'+i,date,angle:'frente'})),measures:ph.map((date,i)=>({date,waist:90-i,cintura:90-i}))});
    w.setTab('corpo'); const g=[...w.document.querySelectorAll('.pdate')].map(x=>x.textContent); ok(g.length===3&&new Set(g).size===3,'três fotos de anos diferentes têm datas diferentes',g);
    const t=txt(w); const real=(bw[109].kg-bw[80].kg).toFixed(1).replace('.',','); ok(new RegExp('\\+'+real+' ?kg').test(t),'variação de peso é a das pesagens do gráfico (+'+real+')',(t.match(/Peso corporal.{0,45}/)||[''])[0]);
    ok(/desde 05\/01\/26/.test(t),'"desde" é o primeiro treino',(t.match(/Semanas treinando.{0,25}/)||[''])[0]);
    for(const fn of ['openPhotoCompare','openMeasureCompare','openMeasCompare','openCompare']) if(typeof w[fn]==='function') try{ w[fn](); }catch(e){}
    const sel=[...w.document.querySelectorAll('select')].map(s=>[...s.options].map(o=>o.textContent)).filter(o=>o.length===3&&o.every(x=>/^\d\d\/\d\d/.test(x))); ok(sel.length&&sel.every(o=>new Set(o).size===3),'seletores de comparar distinguem o ano',sel); await w._tick(120); ok(!w._errors.length,'sem erro',w._errors[0]); }
  { // nuvem: um treino de 20 séries, 1 a cada 2,5 min
    const w=await abre(app,'2027-01-19',{workerUrl:'https://w.test',workerToken:'t',nuvemAt:D('2027-01-18')},{logs:await logs(app,quatro('2026-11-16',9))});
    const src=w.eval('_agendarEnvio.toString()'); let agora=D('2027-01-19'), timer=null, envios=0; const at=w.eval('ST');
    w.Date.now=()=>agora; const st=w.setTimeout, ct=w.clearTimeout; w.setTimeout=(fn,ms)=>{ if(/_envioTimer|sincronizarNuvem\('auto'\)/.test(String(fn))){ timer=agora+ms; return 777; } return 0; }; w.clearTimeout=()=>{ timer=null; };
    const passa=ms=>{ const fim=agora+ms; if(timer!==null&&timer<=fim){ envios++; at.meta.nuvemAt=timer; timer=null; } agora=fim; };
    at.session.active={workoutId:'A',startAt:agora}; for(let i=0;i<20;i++){ w.saveK('logs'); passa(150000); }
    ok(envios<=6,'treino de 20 séries sobe no máximo 6 cópias inteiras',envios); w.saveK('logs'); const antes=envios; passa(10*60000); ok(envios>antes,'quem não encerra tem tudo na nuvem em até 10 min',envios-antes);
    at.meta.nuvemAt=agora+864e5; w.saveK('logs'); ok(timer-agora<=600000,'relógio que voltou no tempo não segura o envio',timer-agora); w.setTimeout=st; w.clearTimeout=ct; w.close(); }
  { const w=await abre(app,'2027-01-04',{},{logs:await logs(app,quatro('2026-11-23',5).concat([['2026-12-29','A']]))}); w.setTab('treino'); ok(w.emDeload()&&/ficou 6 dias sem treinar/.test(txt(w)),'(opcional) semana leve logo após 6 dias parado conta a parada',(txt(w).match(/Semana leve.{0,120}/)||[''])[0]); const s=w.dayEx('A').filter(e=>e.t!=='cardio').reduce((a,e)=>a+w.exSets(e),0); console.log('       séries do A nesse dia (não muda):',s); w.close(); }
 }
 console.log('== só o dele');
 { const L=await logs('his',quatro('2026-11-16',7)); const w=await abre('his','2027-01-05',{mesoDesde:'2026-12-14'},{logs:L}); let c=0; const S=w.eval('ST'), ov=w.Object.values; ok(w.mesoSemana()===4,'cenário está na semana 4',w.mesoSemana()); w.Object.values=x=>{ if(x===S.logs)c++; return ov(x); }; w.openWorkout('A'); w.Object.values=ov; ok(c<=6,'abrir o treino na semana 4 não relê o histórico dezenas de vezes',c); w.close(); }
 { const L=await logs('his',quatro('2026-11-16',9)); const a=await abre('his','2027-01-11',{blocoDesde:'2026-08-19',blocoFica:'peito_bracos',mesoDesde:'2026-12-28'},{logs:L}); a.setTab('treino'); ok(/Foco:.{0,40}semana 3 de 4/.test(txt(a)),'foco mantido ainda mostra a semana do ciclo',txt(a).slice(0,120)); a.close(); }
 { const w=await abre('his','2027-05-10',{blocoDesde:'2026-11-16'},{logs:await logs('his',quatro('2027-02-01',14))}); w.setTab('treino'); ok(!/semana 12\/12/.test(txt(w)),'bloco vencido não fica em "semana 12/12"',(w.document.querySelector('.bl-hd')||{}).textContent); w.close(); }
 for(const falta of [0,1]){ // bloco de perna, 8 semanas, tudo parado; com e sem uma semana faltada
   let dias=quatro('2026-11-16',8); if(falta) dias=dias.filter(([d])=>d<'2026-12-07'||d>'2026-12-13'); const w=await abre('his','2027-01-12',{bloco:'perna',blocoDesde:'2026-11-16'},{logs:await logs('his',dias)}); const p=w.acessoriosParados(); const manut=p.filter(x=>{ const e=w.exDoLog(x.id); return !Object.entries(e.mg).some(([m,q])=>q>=1&&w.tierOf(m)<=2); }); ok(p.length>0&&!manut.length,(falta?'com uma semana faltada: ':'sem faltas: ')+'revisão da perna lista só foco e apoio, e não fica vazia',{total:p.length,manutencao:manut.length}); w.close(); }
 { const foco='costas'; const w=await abre('his','2027-01-20',{blocoDesde:'2026-11-16',foco:{f:['costas'],a:[],m:[]}},{logs:await logs('his',quatro('2026-11-16',9))}); let perg=''; w.confirm=m=>{perg=m;return true;}; const S=w.eval('ST'), antes=JSON.stringify(S.meta.foco); const velho=JSON.parse(JSON.stringify(w.montarSnapshot())); w.trocarBloco();
   ok(/contagem/.test(perg)&&/foco/.test(perg),'a pergunta avisa que contagem e foco recomeçam',perg.slice(-90)); const virado=JSON.parse(JSON.stringify(w.montarSnapshot()));
   w.fundirBackup(JSON.parse(JSON.stringify(velho))); ok(w.blocoAtual()==='perna'&&w.blocoSemana()===1,'cópia de antes da virada não estraga a contagem',w.blocoAtual()+' semana '+w.blocoSemana());
   const novo=await abre('his','2027-02-03',{mesoDesde:'2027-02-01',blocoDesde:'2027-02-03'},{}); novo.fundirBackup(JSON.parse(JSON.stringify(virado))); ok(novo.blocoAtual()==='perna'&&novo.blocoSemana()===3,'aparelho novo recebe o bloco certo',novo.blocoAtual()+' semana '+novo.blocoSemana()); novo.close();
   if(typeof w.desfazerBloco!=='function') ok(false,'dá pra desfazer a virada'); else { await w._tick(20); w.desfazerBloco(); ok(w.blocoAtual()==='peito_bracos'&&w.blocoSemana()===10&&JSON.stringify(S.meta.foco)===antes,'desfazer devolve semana 10 e o foco'); const des=JSON.parse(JSON.stringify(w.montarSnapshot()));
     const b=await abre('his','2027-01-20',{blocoDesde:'2026-11-16'},{}); b.fundirBackup(JSON.parse(JSON.stringify(virado))); b.fundirBackup(des); ok(b.blocoAtual()==='peito_bracos'&&b.blocoSemana()===10&&JSON.stringify(b.eval('ST').meta.foco)===antes,'o segundo aparelho também desfaz',b.blocoAtual()+' '+b.blocoSemana()); w.fundirBackup(JSON.parse(JSON.stringify(virado))); ok(w.blocoAtual()==='peito_bracos','a cópia da virada não refaz o que foi desfeito'); b.close(); } w.close(); }
 console.log('\n'+(n-f)+'/'+n+' passaram'); process.exit(f?1:0);
})().catch(e=>{console.error(e);process.exit(2);});
