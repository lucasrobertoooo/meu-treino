// Aba Corpo. Uso: node t_corpo.js [caminho do harness]. Cada linha: índice do achado, app, o que cobra.
const H=require('../harness');const {load,D,NS,fakeWorker}=H;const J=JSON.stringify,fs=require('fs');let ok=0,n=0;const ruim=new Set();
const T=(i,a,m,f)=>{n++;let r=false,e='';try{r=f();}catch(x){e=' ('+String(x.message).slice(0,70)+')';}if(r===true)ok++;else{ruim.add(i);console.log('FALHOU',i,a,m+e);}};
process.on('uncaughtException',e=>{ if(!/getElementById|querySelector/.test(e.message)) throw e; });   // timer de aviso que dispara depois de fechar a janela
(async()=>{for(const a of ['his','hers']){const h=a==='his',ns=NS[a];
const S=o=>{const r={};for(const k in o)r[ns+'_'+k+'_v1']=J(o[k]);return r;};
const mk=async(s,o)=>{const w=await load(a,S(s),o||{});await w._tick(80);w.E=x=>w.eval(x);w._cf=[];w.confirm=m=>{w._cf.push(m);return w._sim!==false;};return w;};
const novo=h?'addCustomMeasure()':'addCustomMeasureField()',tira=k=>h?`removeCustomMeasure('${k}')`:`removeCustomMeasureField('${k}')`;
let w=await mk({measures:[]}),E=w.E;E(`setTab('corpo')`);
const dig=o=>{for(const k in o)E(`(()=>{const i=document.getElementById('m_${k}');i.value=${J(o[k])};i.dispatchEvent(new Event('input',{bubbles:true}))})()`);};
const ms=()=>w._ls('measures')||[];
dig({cintura:'80'});w.prompt=()=>'Pescoço';E(novo);T(1,a,'digitado sobrevive a + Medida',()=>E(`document.getElementById('m_cintura').value`)==='80');
dig({cintura:'80'});E('saveMeasures()');dig({coxa:'55,5'});E('saveMeasures()');T(0,a,'salvar duas vezes no dia soma',()=>ms().length===1&&ms()[0].cintura===80&&ms()[0].coxa===55.5);
for(const v of ['0','805','8o','80 5','-5','1.050,5','abc']){E(`ST.measures=[{date:today(),cintura:80}];saveK('measures')`);dig({cintura:v});E('saveMeasures()');T(3,a,'recusa '+v,()=>ms()[0].cintura===80);}
const k=E(`allMeasureFields().slice(-1)[0][0]`);E(`try{limparRascunho()}catch(e){};ST.measures=[{date:today(),cintura:80,'${k}':9.5}];saveK('measures');renderCorpo()`);
const ed=(x,dt)=>E((h?`openMeasEdit(today())`:`openMeasureEdit(today())`)+`;document.getElementById('me_cintura').value='${x}';${dt?`document.getElementById('me_date').value='${dt}';`:''}`+(h?'saveMeasEdit()':'saveMeasureEdit()'));
dig({[k]:'9,4',cintura:'80'});E('saveMeasures()');T(3,a,'campo próprio aceita 9,4',()=>ms()[0][k]===9.4);
ed('81');T(3,a,'valor antigo fora da faixa não trava a edição',()=>ms()[0].cintura===81&&ms()[0][k]===9.4);
E(tira(k));ed('82');T(2,a,'corrigir não apaga campo tirado da lista',()=>ms()[0].cintura===82&&ms()[0][k]===9.4);
E(`ST.measures=[{date:today(),cintura:82,'${k}':9.4}];saveK('measures')`);
const guarda={measures:ms(),meta:w._ls('meta'),measureCfg:w._ls('measureCfg')};if(!guarda.measureCfg)delete guarda.measureCfg;
T(2,a,'data da medição é editável',()=>{ed('83',D(1));return ms().length===1&&ms()[0].date===D(1)&&ms()[0].cintura===83;});w.close();
w=await mk(guarda);E=w.E;T(2,a,'campo tirado não volta ao reabrir',()=>E(`allMeasureFields().length`)===8);w.prompt=()=>'Pescoço';E(`setTab('corpo');`+novo);
T(18,a,'recriar traz um só, com o histórico',()=>E(`allMeasureFields().filter(f=>/pesco/i.test(f[1])).length`)===1&&E(`allMeasureFields().slice(-1)[0][0]`)===k);
E(tira(k));T(18,a,'tirar de novo funciona',()=>E(`allMeasureFields().length`)===8);
if(!h)for(const nm of ['Nota','Date']){w.prompt=()=>nm;E(novo);T(19,a,'nome reservado '+nm,()=>/^c_/.test(E(`allMeasureFields().slice(-1)[0][0]`)));}w.close();
// peso
w=await mk({bw:[{date:D(14),kg:80.4},{date:D(7),kg:80}]});E=w.E;E(`setTab('hoje')`);const hj=()=>((w._ls('bw')||[]).find(x=>x.date===D(0))||{}).kg;
const pz=(v,f)=>E(`(()=>{const i=[...document.querySelectorAll('#app input')].find(i=>/bwDigita|setBW/.test(i.getAttribute('oninput')||''));i.value='${v}';i.dispatchEvent(new Event('input'));${f?`i.dispatchEvent(new Event('change'));`:''}})()`);
pz('8');T(6,a,'8 no meio da digitação não vira 8 kg',()=>hj()===undefined);pz('80,5',1);T(6,a,'80,5 grava',()=>hj()===80.5);pz('805',1);T(6,a,'805 não entra',()=>hj()===80.5);
T(5,a,'lista de pesagens corrige e apaga dia antigo',()=>{E('openBWEdit()');E(`(()=>{const i=[...document.querySelectorAll('#bwEdit input[aria-label^="Peso de"]')][1];i.value='79,8';i.dispatchEvent(new Event('change'))})()`);const c=w._ls('bw').find(x=>x.date===D(7)).kg===79.8;E(`bwApaga('${D(14)}')`);return c&&w._ls('bw').length===2;});w.close();
w=await mk({bw:[{date:D(50),kg:80},{date:D(43),kg:80.1},{date:D(36),kg:80}]});E=w.E;E(`setTab('hoje')`);pz('70',1);T(5,a,'peso confirmado nunca sai da conta',()=>w._cf.length===1&&hj()===70&&!E('bwLimpo()').some(b=>b.estranho));w.close();
// ritmo
const R=async bw=>{const w=await mk({bw});w.E(`setTab('corpo')`);const tx=w.E(`[...document.querySelectorAll('.spark-card')].map(x=>x.textContent).join(' ').replace(/\\s+/g,' ')`),t=w.E('bwTrend(28)');w.close();return{tx,t};};
const sem=(f,m=9)=>Array.from({length:m},(_,i)=>({date:D((m-1-i)*7),kg:+f(i).toFixed(1)}));let x;
x=await R([3,2,1,0].map((d,i)=>({date:D(d),kg:[80,80.3,79.6,79.5][i]})));T(8,a,'4 dias seguidos não viram ritmo',()=>!/kg\/sem/.test(x.tx)&&x.t===null);
x=await R([41,34,27,20].map((d,i)=>({date:D(d),kg:80-i*.3})));T(8,a,'pesagem velha não vira ritmo de hoje',()=>!/kg\/sem/.test(x.tx)&&/há 20 dias/.test(x.tx));
x=await R(sem(i=>80));T(7,a,'peso igual: sem NaN, sem -0,0 e com faixa',()=>!/NaN/.test(x.tx)&&!/−0,0/.test(x.tx)&&/−\d,\d a \+\d,\dkg\/sem/.test(x.tx));
x=await R(sem(i=>h?80*(1+.012*i):62*(1-.016*i)));T(7,a,'ritmo alto demais é dito',()=>(h?/acima do alvo/:/rápido/).test(x.tx));
x=await R(sem(i=>h?(i<6?80+.35*i:81.75-.5*(i-5)):(i<6?62-.4*i:60+.45*(i-5)),9));T(7,a,'virou há 3 semanas: não diz que está no rumo antigo',()=>h?/abaixo do alvo/.test(x.tx):/ainda não está no ritmo/.test(x.tx));
let e=sem(i=>80+(i%2?.2:-.2));e[4].kg=800;x=await R(e);T(5,a,'800 fica fora da conta e é avisado',()=>/800 kg.*fora da conta/.test(x.tx));
e=sem(i=>80+(i%2?.15:-.15));e[8].kg=81.6;x=await R(e);T(9,a,'salto da semana dito à parte',()=>/pulou \+1,\d kg/.test(x.tx));
x=await R(sem(i=>80+[0,.1,-.1,1.3][i],4));T(9,a,'com 4 semanas de dado não crava',()=>/primeiras semanas/.test(x.tx));
w=await mk({bw:Array.from({length:60},(_,i)=>({date:D(59-i),kg:70+i/6}))});w.E(`setTab('corpo')`);T(10,a,'sem delta de período trocado nem "desde" sem treino',()=>{const t=w.E(`document.getElementById('app').textContent`);return !/em 30 pesagens/.test(t)&&!t.includes('desde '+D(59).slice(5).split('-').reverse().join('/'));});w.close();
// cor, ano, peso perto
w=await mk({measures:[{date:'2025-01-05',cintura:85,quadril:98,ombro:115},{date:D(0),cintura:80,quadril:102,ombro:118}],bw:[{date:D(0),kg:70}]});E=w.E;E(`setTab('corpo');`+(h?'openMeasCompare()':'openMeasureCompare()'));
const cor=r=>E(`(()=>{const l=[...document.querySelectorAll('.mc-table tbody tr,.mcmp-table tbody tr')].find(x=>/^${r}/.test(x.textContent));const c=l.lastElementChild;return c.style.color||(c.querySelector('b')||{style:{}}).style.color})()`);
T(4,a,'cintura menor é verde',()=>cor('Cintura')==='var(--ok)');T(4,a,'quadril e ombro neutros',()=>cor('Quadril')==='var(--ink2)'&&cor('Ombro')==='var(--ink2)');
T(12,a,'ano aparece quando não é o atual',()=>/05\/01\/25/.test(E(`document.getElementById('${h?'measCompare':'measureCompare'}').textContent`)));T(11,a,'peso de meses depois não é daquele dia',()=>E(`nearestBW('2025-01-05')`)===null);
T(23,a,'voltar fecha a comparação de medidas',()=>E('_camadas.length')===1);w.close();
// fotos
w=await mk({logs:{x:[{date:D(1),sets:[{kg:'10',reps:'10',done:true}]}]},bw:[{date:D(10),kg:80}],measures:[{date:D(40),cintura:80}],photometa:[{id:'p1',date:D(1),angle:h?'front':'frente'},{id:'p2',date:D(1),angle:h?'front':'frente'}]});E=w.E;E(`setTab('corpo')`);await w._tick(60);
T(13,a,'foto pode vir da galeria',()=>!/capture=/.test(E(`document.getElementById('app').innerHTML`)));T(21,a,'foto ausente é explicada',()=>/não está neste aparelho/.test(E(`document.getElementById('app').textContent`)));
T(14,a,'data da foto é editável',()=>{E(`openFoto('p1');fotoData('p1','${D(30)}')`);return w._ls('photometa').find(p=>p.id==='p1').date===D(30);});
T(22,a,'foto nova não tem × em cima e abre ao tocar',()=>E(`document.querySelectorAll('.pthumb .px').length`)===0&&E(`!!document.querySelector('.pthumb[onclick]')`));
E(`try{closeFoto()}catch(e){}`);if(h)T(24,a,'lembrete não acusa foto da véspera',()=>!/foto/i.test(E('cardCorpoPendente()')));
if(!h){E(`ST.photometa.forEach(p=>p.date=today());openPhotoCompare()`);T(17,a,'duas fotos do mesmo dia comparam',()=>E(`(()=>{const s=[...document.querySelectorAll('select')].filter(x=>/PhotoCmp|photoCmp/.test(x.outerHTML));return s.length===2&&s[0].value!==s[1].value})()`));}
T(16,a,'foto que termina depois não troca a tela do treino',()=>{E(`setTab('treino')`);const s=E(h?'addPhotoFile.toString()':'addPhoto.toString()');return !/renderCorpo\(\)/.test(s);});T(15,a,'arquivo ruim avisa',()=>/onerror/.test(E(h?'addPhotoFile.toString()':'addPhoto.toString()')));
T(25,a,'um prazo só de foto',()=>!/cada 2 semanas/.test(fs.readFileSync(H.APPS[a],'utf8')));
if(h){E(`ST.photometa.push({id:'q1',date:today(),angle:"Bíceps d'água"},{id:'q2',date:'${D(9)}',angle:"Bíceps d'água"});setTab('corpo');openPhotoCompare()`);T(20,a,'ângulo com apóstrofo abre',()=>{const b=[...w.document.querySelectorAll('[onclick^="pcSetAngle"]')].find(b=>/ceps/.test(b.textContent));new w.Function(b.getAttribute('onclick'));return true;});}
w.close();
// a correção de peso e a remoção de campo viajam pela nuvem
{const W=fakeWorker(),m={workerUrl:'https://w.test',workerToken:'t'},base={logs:{x1:[{date:D(3),sets:[{kg:'10',reps:'10',done:true}]}]}};const A=await mk({meta:m,bw:[{date:D(14),kg:80},{date:D(7),kg:800}],...base},{fetch:W});await A.E('enviarNuvem()');await A._tick(150);const B=await mk({meta:m},{fetch:W});await B.E('sincronizarNuvem()');await B._tick(200);
T(5,a,'correção chega ao 2º aparelho e não volta',()=>{A.E(`bwGrava('${D(7)}',70,true)`);return true;});await A.E('sincronizarNuvem()');await A.E('enviarNuvem(true)');await A._tick(200);await B.E('sincronizarNuvem()');await B._tick(200);await B.E('enviarNuvem(true)');await B._tick(150);await A.E('sincronizarNuvem()');await A._tick(200);
for(const [q,z] of [['B',B],['A',A]])T(5,a,'nuvem: '+q+' com 70 confirmado',()=>{const b=z._ls('bw').find(x=>x.date===D(7));return b.kg===70&&b.ok===1;});A.close();B.close();}
}console.log(ok+'/'+n+' ok; achados que falham:',[...ruim].sort((x,y)=>x-y).join(',')||'nenhum');process.exit(ok===n?0:1)})().catch(e=>{console.log('ERRO',e);process.exit(1)});
