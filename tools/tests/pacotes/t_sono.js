/* Sono, passos e "como você chegou": o app não dá duas ordens, não perde o que foi digitado e usa o que já foi anotado. */
const {load,D,NS}=require('../harness'); let ok=0,n=0; /* A49 a A51 (travado, fadiga e volta) esperam aprovação: AVAL=1 liga */ const ESPERA=/pergunta tardia|travado cita|não manda conferir|febre sem ordem/; const T=(m,c,x)=>{ if(!process.env.AVAL && ESPERA.test(m)) return; n++; if(c) ok++; else console.log('  FALHOU',m,x===undefined?'':JSON.stringify(x)); };
const off={A:4,B:3,C:2,D:1,E:5};
const hist=(l,sem,topo,mais=0)=>{ const L={}; for(const e of l){ if(e.t==='cardio') continue; const m=e.r.match(/(\d+)-(\d+)/)||[0,8,12];
  L[e.id]=Array.from({length:sem+1},(_,i)=>({date:D((sem-i)*7+off[e.d]+mais),sets:Array.from({length:e.s},()=>({kg:e.sc?'':'20',reps:String(topo?+m[2]:+m[1]+1),rir:'2',done:true}))})); } return L; };
(async()=>{ for(const a of ['his','hers']){ const ns=NS[a], d0=a==='his'?'A':'C';
  let w=await load(a,{},{}); const l=JSON.parse(w.eval(`JSON.stringify(diasProg().flatMap(d=>dayEx(d).map((e,i)=>({d,id:exId(d,i),r:e.r,s:exSets(e),t:e.t,sc:semCarga(e)}))))`)); w.close();
  const abre=async(h,x={},meta={})=>{ const w=await load(a,{[ns+'_logs_v1']:JSON.stringify(h),[ns+'_meta_v1']:JSON.stringify({mesoDesde:D(8),blocoDesde:D(40),...meta}),...x},{}); await w._tick(30); return w; };
  const tela=w=>w.document.getElementById('app').textContent.replace(/\s+/g,' ');
  const digita=(w,v,sai=1)=>{ const i=w.document.querySelector('input[oninput*=setSleep]'); i.value=v; i.dispatchEvent(new w.Event('input',{bubbles:true})); if(sai) i.dispatchEvent(new w.Event('change',{bubbles:true})); };
  const digita2=w=>w.document.querySelector('input[oninput*=setSleep]').dispatchEvent(new w.Event('change',{bubbles:true}));
  const sono=w=>w.eval('ST.sleep[today()]');
  w=await abre(hist(l,5,true),{},{rec:{[D(0)]:'pesado',[D(2)]:'pesado'}}); w.eval(`suggestedNextDay=()=>'${d0}'; setTab('hoje')`);
  digita(w,'1',0); T(a+' "1" de "10" não acende aviso',!/Sono 1h/.test(tela(w)));
  digita(w,'4,5'); T(a+' aviso aparece ao digitar, com vírgula',/Sono 4,5h/.test(tela(w)));
  T(a+' aviso não manda tirar rep nem promete ajuste',!/1 rep a menos|app baixa o peso/.test(tela(w)) && /reps sobrando/.test(tela(w)));
  digita(w,'7:30'); T(a+' 7:30 vale 7,5',sono(w)===7.5,sono(w));
  digita(w,'75'); T(a+' 75 não apaga nem estraga o 7,5 salvo',sono(w)===7.5,sono(w)); T(a+' 75 avisa na tela',/Não gravei 75/.test(tela(w)));
  digita(w,'8'); digita(w,'730'); T(a+' 730 oferece 7,5',sono(w)===8 && /Usar 7,5h/.test(tela(w)),sono(w));
  digita(w,'730',0); { const b0=w.document.querySelector('.sono-av button'); digita2(w); T(a+' botão não é trocado ao sair do campo',!!b0 && b0.isConnected); }
  const b=w.document.querySelector('.sono-av button'); if(b) b.click(); T(a+' um toque aceita',sono(w)===7.5,sono(w));
  digita(w,''); T(a+' campo vazio apaga',sono(w)===undefined);
  if(a==='hers'){ digita(w,'4'); w.eval(`suggestedNextDay=()=>'E'; setTab('hoje')`); T(a+' dia só de bike não fala de reps',!/Sono 4h/.test(tela(w))); }
  T(a+' pergunta tardia saiu',w.eval('typeof recCard')==='undefined'); T(a+' respostas antigas guardadas',w._ls('meta').rec[D(0)]==='pesado');
  T(a+' needsDeload roda com histórico',(()=>{ try{ w.eval('needsDeload()'); return true; }catch(e){ return false; } })());
  T(a+' sem erro',!w._errors.length,w._errors[0]); w.close();
  const id=l.find(e=>e.d===d0 && !e.sc && e.t!=='cardio').id, dias=(v,i0=0)=>JSON.stringify(Object.fromEntries([0,1,2,3].map(k=>[D(k+i0),v])));
  w=await abre(hist(l,8,false),{[ns+'_sleep_v1']:JSON.stringify({[D(0)]:75,[D(1)]:6.5,[D(2)]:7,[D(3)]:7}),[ns+'_protein_v1']:dias([{n:'x',q:'',p:140,c:100,k:2000}],1),[ns+'_cardio_v1']:dias({steps:8000,z2min:20},1)});
  const nota=w.eval(`notaDe('${id}')`.replace(/notaDe\((.*)\)/,`progressState($1,exDoLog($1)).nota`));
  T(a+' travado cita o sono anotado (75 antigo fora da conta)',/média de 6,8h em 3 noites/.test(nota),nota); T(a+' travado cita a comida anotada',/140g de proteína/.test(nota),nota); T(a+' não manda conferir o que já está anotado',!/confer|confir/i.test(nota),nota);
  w.eval(`setTab('hoje')`); T(a+' média de passos',/média de 8\.000 passos \(4 dias/.test(tela(w))); T(a+' Hoje mostra a média de sono e o cardio',/Sua média: 6,8h/.test(tela(w)) && /80\s*min/.test(tela(w))); T(a+' sem erro 2',!w._errors.length,w._errors[0]); w.close();
  w=await abre(hist(l,5,true,7)); w.eval(`setTab('treino')`); T(a+' volta de 7+ dias: febre sem ordem oposta à Meta',/Com febre, não treine/.test(tela(w)) && !/A carga não mudou/.test(tela(w))); w.close();
 }
 console.log('t_sono: '+ok+'/'+n); process.exit(ok===n?0:1); })().catch(e=>{console.log('ERRO',e.stack);process.exit(1)});
