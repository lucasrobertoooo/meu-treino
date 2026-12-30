// Roda no app original (H vazio) e no corrigido (H=suite/harness.js): deve falhar no 1º e passar no 2º.
const {card}=require('./apoio/p1.js');let n=0,f=0;const ok=(c,m,x)=>{n++;if(c!==true)f++;console.log((c===true?'  ok ':'  XX ')+m+(c===true||x===undefined?'':'  -> '+String(x).replace(/\s+/g,' ').slice(0,900)))};
const q=(id,k,fl)=>`document.querySelector('input[data-id="${id}"][data-k="${k}"][data-f="${fl}"]')`;
const put=(c,id,k,fl,v)=>c.E(`(()=>{const r=${q(id,k,fl)};r.value='${v}';r.dispatchEvent(new Event('input',{bubbles:true}))})()`);
const chk=(c,id,k)=>c.E(`${q(id,k,'reps')}.closest('.setrow').querySelector('.chk').click()`);
const on=(c,id,k)=>c.E(`${q(id,k,'reps')}.closest('.setrow').querySelector('.chk').classList.contains('on')`);
const cz=(c,id)=>c.E(`[...document.querySelectorAll('input[data-id="${id}"]')].filter(x=>x.dataset.f!=='rir').map(x=>x.placeholder).join(' ')`);
const txt=(c,id)=>c.E(`${q(id,0,'reps')}.closest('.ex').textContent.replace(/\\s+/g,' ')`);
const sug=(c,id)=>JSON.parse(c.E(`JSON.stringify(suggestNext('${id}',exDoLog('${id}'))||null)`)||'null')||{};
const st=(c,id)=>JSON.parse(c.E(`JSON.stringify((todaySession('${id}')||{sets:[]}).sets)`));
const J=JSON.stringify,t15=[15,15,15],W=(k,...r)=>r.map(x=>[k,x]);
const M={cicloComum:'2026-11-16',mesoDesde:'2026-11-16',plan:{ord:{},tr:{p:{b_1:{n:'Barra fixa lastra (se aguentar)',key:'barra_fixa_lastra_se_aguenta'}}}}},B='b_1~barra_fixa_lastra_se_aguenta',H='c3_hip';
(async()=>{let c;const abre=async(a,id,h,o,d)=>{c=await card(a,id,h,o||{});if(d)c.E(`openWorkout('${d}')`)};const fim=()=>{if(c.w._errors.length)ok(false,'erro na tela',c.w._errors);c.w.close()};
console.log('0 peso fantasma');
for(const [a,id,o,d,kg,r] of [['hers',H,{},'C',5,15],['his',B,{meta:M},'B',10,12]]){
 await abre(a,id,[[7,W(kg,r-1,r-2,r-2,...(a==='his'?[r-2]:[]))]],o,d);put(c,id,0,'reps',r);chk(c,id,0);
 ok(on(c,id,0)===false&&/Só o corpo/.test(c.E(`(document.getElementById('lastroq')||{}).textContent`)),a+': reps digitadas e kg em branco: pergunta, não grava '+kg+' kg calado',J(st(c,id)));
 c.E(`[...document.querySelectorAll('#lastroq button')].pop().click()`);for(const k of [1,2]){put(c,id,k,'reps',r);if(!on(c,id,k))chk(c,id,k)}
 let s=st(c,id).slice(0,3);ok(s.every(x=>x.done&&x.reps===String(r)&&!(Number(x.kg)>0)),a+': "Só o corpo" vale para as 3 séries com 1 resposta',J(s));ok(c.E(`isPRSession('${id}',todaySession('${id}').sets)`)===false,a+': sem recorde falso');fim();}
await abre('hers',H,[[7,W(5,14,13,13)]],{},'C');put(c,H,0,'reps',15);chk(c,H,0);c.E(`(document.querySelector('#lastroq button')||{click(){}}).click()`);ok(on(c,H,0)&&st(c,H)[0].kg==='5','resposta "Com 5 kg" grava 5');put(c,H,1,'reps',15);chk(c,H,1);ok(st(c,H)[1].kg==='5','e a série 2 não pergunta de novo');fim();
await abre('hers',H,[[7,W(5,14,13,13)]],{},'C');put(c,H,0,'kg','0');put(c,H,0,'reps',15);chk(c,H,0);ok(!/5/.test(cz(c,H).split(' ')[2]),'digitar 0 na série 1 tira os 5 kg do cinza das outras',cz(c,H));fim();
await abre('hers',H,[[7,W(5,14,13,13)]],{},'C');c.E(`typeof escolherLastro==='function'&&escolherLastro('${H}',0)`);ok(/14 13|14.*13/.test(cz(c,H))&&!/5/.test(cz(c,H)),'só o corpo pede pelo menos as reps feitas com peso',cz(c,H));fim();
await abre('hers',H,[[21,W(5,13,12,12)],[14,W(5,14,13,13)],[7,t15]],{},'C');ok(sug(c,H).kg===5,'um dia sem anilha não apaga os 5 kg',J(sug(c,H)));fim();
await abre('his',B,[[14,W(10,8,8,8,8)],[7,W(10,10,10,10,10)]],{meta:M},'B');c.E(`upsertToday('${B}',[1,2,3,4].map(()=>({kg:'15',reps:'10',rir:'',done:true})))`);let g=c.E(`JSON.stringify(gatherWorkoutSummary('B'))`);ok(c.E(`isPRSession('${B}',todaySession('${B}').sets)`)===true,'recorde de verdade (10 -> 15 kg x 10) continua');ok(/15 ?kg extra|"15 kg extra/.test(g),'recorde dito em kg extra, sem força estimada',g);fim();
console.log('1 pausa do peso extra');
for(const [d,k,mx] of [[110,10,5],[300,20,5],[45,10,9.5]]){await abre('hers',H,[[d,W(k,15,15,15)],...[28,21,14,7].map(x=>[x,t15])],{},'C');let a=sug(c,H);ok(!(a.kg>0),d+' dias: meta é só o corpo',J(a));c.E(`typeof escolherLastro==='function'&&escolherLastro('${H}',1)`);a=sug(c,H);ok(a.kg>0&&a.kg<=mx&&a.reps===12,d+' dias, ao voltar ao peso: mais leve e no mínimo',J(a));fim();}
console.log('2 meta sem kg');
await abre('hers',H,[[7,[12,11,10]]],{},'C');ok(/Meta: 13 \/ 12 \/ 12 reps/.test(txt(c,H)),'meta em reps',txt(c,H));fim();
await abre('hers',H,[[14,t15],[7,t15]],{},'C');ok(/ponha peso extra/.test(txt(c,H)),'topo em todas: diz para pôr peso');fim();
await abre('hers','b_3c',[[14,[20,20,20]],[7,[20,20,20]]],{casa:1},'B');c.E(`mudarNivel('b_3c',1)`);ok(/15 – 15|– 15 – 15/.test(cz(c,'b_3c')),'elástico mais forte: volta ao mínimo da faixa',cz(c,'b_3c'));chk(c,'b_3c',0);ok(c.E(`todaySession('b_3c').nv`)===1,'sessão guarda a versão');fim();
await abre('hers',H,[[28,[13,13,12]],[21,[13,13]],[14,[13,13]],[7,[13,13]]],{},'C');ok(c.E(`progressState('${H}',exDoLog('${H}')).msg||''`)!=='3 sessões sem somar reps.','3 -> 2 séries não vira aviso falso');fim();
await abre('hers','c_4c',[[14,[45,45,45]],[7,W(8,30,30,30)]],{casa:1},'D');ok(/^8 35/.test(cz(c,'c_4c')),'parede com halter: guarda os 8 kg e pede 35 s',cz(c,'c_4c'));fim();
await abre('hers','a_6c',[[7,[10,8,6]]],{casa:1},'C');ok(!/1 a 3 reps sobrando/.test(txt(c,'a_6c'))&&/10 – 8 – 6/.test(cz(c,'a_6c')),'"máx": sem número inventado nem ordens opostas',cz(c,'a_6c'));fim();
console.log('3 e 4 tempo');
await abre('hers','c_4c',[[7,[40,35,30]]],{casa:1},'D');ok(/30-45 s /.test(txt(c,'c_4c'))&&!/reps/.test(txt(c,'c_4c')),'cartão por tempo não fala em reps',txt(c,'c_4c'));chk(c,'c_4c',0);ok(/segundos/.test(c.E(`document.getElementById('tnext').textContent`)),'descanso diz segundos',c.E(`document.getElementById('tnext').textContent`));
c.E(`window._ch=0;playChime=()=>{_ch++};minimizeTimer();cronoAbrir('c_4c',1);_crono.t0=Date.now()-12000;cronoPinta()`);ok(c.E(`tState`)==='idle'&&c.E(`!!_crono`)===true,'abrir o cronômetro encerra o descanso',c.E(`tState`));
c.E(`_crono.t0=Date.now()-44400;cronoParar()`);ok((st(c,'c_4c')[1]||{}).reps==='43','44 s gravam 43, não 40',J(st(c,'c_4c')));c.E(`closeTimer();cronoAbrir('c_4c',2);_crono.t0=Date.now()-3000;cronoParar()`);ok(/não gravei/.test(c.E(`document.body.textContent`)),'menos de 5 s avisa');fim();
await abre('his','x',[],{});c.E(`openHome('posterior_mobilidade');cronoAbrir('posterior_mobilidade_3',0);_crono.t0=Date.now()-40000;cronoParar()`);ok(c.E(`!!_crono&&_crono.lado===2`)===true&&c.E(`document.querySelectorAll('.chk.on').length`)===0,'por lado: pede o outro lado antes de marcar');c.E(`_crono.t0=Date.now()-32000;cronoParar()`);ok(c.E(`(ST.freelog.posterior_mobilidade_3||[{sets:[{}]}])[0].sets[0].reps`)==='31','grava o lado menor');fim();
console.log('5 barra');
await abre('his',B,[[14,W(5,12,12,12,12)],[7,W(5,12,12,12,12)]],{meta:M},'B');ok(!/salto grande|força estimada|kg × \d+ · /.test(txt(c,B)),'sem %, força estimada nem aquecimento em kg extra',txt(c,B));fim();
console.log('6 e 7 casa');
for(const a of ['his','hers']){await abre(a,'x',[],{});c.E(`openHome('core_completo');document.querySelectorAll('.setrow .chk').forEach(x=>x.click())`);ok(c.E(`Object.values(ST.freelog).flat().every(x=>x.sets.every(s=>!s.done||+s.reps>0))`)===true,a+': ✓ grava o número em cinza, nunca vazio');
 c.E(`openHome('core_completo')`);fim();
 const ban=async(l)=>{await abre(a,'x',[],{});c.E(`ST.freelog={${l.map(([i,n])=>`posterior_mobilidade_${i}:[{date:'2026-12-28',sets:Array(${n}).fill({kg:'',reps:'15',rir:'',done:true})}]`).join(',')}}`);let o='';for(const d of ['A','B','C','D']){c.E(`openWorkout('${d}')`);o+=c.E(`document.querySelectorAll('.home-done-banner').length`)}fim();return o};
 let o=await ban([[3,1]]);ok(o==='0000',a+': 1 série de alongamento não libera pular',o);o=await ban([[0,3],[1,3]]);ok(a==='his'?o==='0000':/[1-9]/.test(o),a+': posterior em casa: no dele não substitui a mesa flexora, no dela libera',o);}
await abre('his','x',[],{});c.E(`ST.freelog={core_completo_0:[{date:dateAdd(today(),-7),sets:[30,30,30].map(r=>({kg:'',reps:String(r),rir:'',done:true}))}]};openHome('core_completo');document.querySelector('.setrow .chk').click()`);ok(Number(c.E(`ST.freelog.core_completo_0[1].sets[0].reps`))>0,'✓ no cinza da última vez grava o número',c.E(`JSON.stringify(ST.freelog.core_completo_0[1])`));fim();
console.log('8 faixa mista');
await abre('hers','b_8c',[[7,[40,30,15]]],{casa:1},'B');ok(/por repetições ou por tempo\?/.test(txt(c,'b_8c')),'40/30/15: pergunta em vez de adivinhar',txt(c,'b_8c'));fim();
await abre('hers','b_8c',[[14,[13,13,12]],[7,[45,40,35]]],{casa:1},'B');c.E(`typeof escolherUn==='function'&&escolherUn('b_8c','r')`);ok(/14 – 14 – 13/.test(cz(c,'b_8c')),'histórias separadas: trocar para reps recupera 13/13/12',cz(c,'b_8c'));fim();
console.log('11 lado');await abre('hers','b_3c',[],{casa:1},'B');ok(!/3 sets = 1/.test(txt(c,'b_3c'))&&/um lado e depois o outro/.test(txt(c,'b_3c')),'texto por lado sem ambiguidade');fim();
console.log((n-f)+'/'+n);process.exit()})();
