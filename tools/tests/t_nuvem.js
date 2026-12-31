/* Backup automático: ninguém pede para exportar; o aviso só aparece quando a pessoa precisa agir;
   o código liga um celular com ou sem histórico; a cópia volta inteira e um app não vê o outro. */
const {load, D, fakeWorker, NS}=require('./harness');
let fails=0, n=0; const ok=(c,m,x)=>{ n++; if(!c){ fails++; console.log('  ✗',m,x!==undefined?JSON.stringify(x).slice(0,400):''); } else console.log('  ✓',m); };
(async()=>{ const worker=fakeWorker(), DIA=86400000;
 for(const app of ['his','hers']){ console.log('\n=== '+app+' ==='); const ns=NS[app], P=k=>ns+'_'+k+'_v1';
  let rede='ok'; const pedidos=[]; const f=async(u,o)=>{ pedidos.push([String(u),o]); if(rede==='cai') throw new TypeError('sem rede'); if(rede==='401') return {ok:false,status:401,json:async()=>({}),text:async()=>''}; return worker(u,o); };
  const w0=await load(app,{}); const id=w0.eval("exLogId(dayEx('A').filter(e=>e.t!=='cardio')[0])");
  const dados={ [P('logs')]:{[id]:[9,6,2].map((d,i)=>({date:D(d),sets:[{kg:String(40+i),reps:'10',rir:'2',done:true},{kg:String(40+i),reps:'9',rir:'1',done:true}]}))},
    [P('bw')]:[{date:D(6),kg:70.5},{date:D(1),kg:70.2}], [P('measures')]:[{date:D(5),cintura:80}], [P('sleep')]:{[D(1)]:7.5}, [P('protein')]:{[D(1)]:[{n:'Iogurte',q:'1',p:20,c:10,k:150}]},
    [P('cardio')]:{[D(1)]:{z2min:30}}, [P('freelog')]:{}, [P('session')]:{active:null,history:[{workoutId:'A',date:D(2),startedAt:Date.now()-2*DIA,endedAt:Date.now()-2*DIA+3600000}]} };
  const seed=meta=>Object.fromEntries([...Object.entries(dados),[P('meta'),meta||{}]].map(([k,v])=>[k,JSON.stringify(v)]));
  const abre=(s,o)=>load(app,s,{fetch:f,idb:new Map(),...o}); const lig={workerUrl:'https://w.test',workerToken:'segredo-'+app};
  const hoje=w=>{ w.eval("tab='hoje'"); w.render(); return {al:w.document.getElementById('nuvemAl').textContent, li:w.document.getElementById('nuvemLi').textContent, bt:[...w.document.querySelectorAll('#nuvemAl button')]}; };
  const toasts=w=>{ const L=[]; const s=w.showToast; w.showToast=(m,...a)=>{ L.push(m); return s(m,...a); }; return L; };

  { const w=await abre(seed()); const L=toasts(w); const h=hoje(w); await w._tick(1900);
    ok(/só neste aparelho/.test(h.al)&&/Ligar backup automático/.test(h.al)&&!h.li,'desligada: oferece ligar',h);
    ok(!L.some(x=>/export|backup/i.test(x)),'desligada: nenhum aviso de exportar',L);
    h.bt[0].click(); await w._tick(20); ok(w.eval('tab')==='mais'&&w.document.getElementById('cxUrl'),'botão abre a conexão');
    hoje(w).bt[1].click(); ok(!hoje(w).al,'"Agora não" cala');
    w.localStorage.setItem(ns+'_nuvemdepois_v1',String(Date.now()-31*DIA)); ok(/Ligar/.test(hoje(w).al),'volta depois de 30 dias'); }
  { const w=await abre({}); ok(!hoje(w).al&&!hoje(w).li,'app vazio: nada'); }
  { const w=await abre(seed({...lig,nuvemAt:Date.now()-20*DIA,lastBackupAt:Date.now()-20*DIA})); const L=toasts(w); const h=hoje(w); await w._tick(1900);
    ok(!h.al&&/Guardado/.test(h.li)&&!L.some(x=>/export/i.test(x)),'20 dias sem treinar, nuvem em dia: só a linha',{h,L}); }

  const B0=worker.puts.length, w=await abre(seed()); w.eval("tab='mais'"); w.renderMais();
  const cod=w.btoa(JSON.stringify([lig.workerUrl,lig.workerToken]));
  const colar=[...w.document.querySelectorAll('button')].find(b=>/Colar o código/.test(b.textContent)); ok(colar,'celular com histórico: tem "Colar o código"');
  w.prompt=()=>'lixo'; await w.ligarPorCodigo(); ok(!w.eval('ST.meta.workerToken'),'código errado não liga');
  rede='401'; w.prompt=()=>cod; await w.ligarPorCodigo(); ok(!w.eval('ST.meta.workerToken'),'senha recusada não liga'); rede='ok';
  w.eval("tab='mais'"); w.renderMais(); await w.ligarPorCodigo(); await w._tick(60);
  ok(w.nuvemPronta()&&worker.puts.length>B0,'código certo liga e já envia'); let h=hoje(w); ok(!h.al&&/Guardado agora|Guardado há/.test(h.li),'depois de ligar: guardado',h);
  ok(pedidos.every(([u])=>!u.includes('segredo')),'senha nunca vai no endereço'); ok(!JSON.stringify(worker.latest(ns)).includes('segredo'),'senha não vai na cópia');
  const antes=w._ls('meta'); rede='401'; w.eval("tab='mais'"); w.renderMais(); w.prompt=()=>w.btoa(JSON.stringify(['https://outro.test','x'])); await w.ligarPorCodigo(); ok(w._ls('meta').workerUrl===antes.workerUrl,'código ruim não troca ligação boa');
  await w.sincronizarNuvem('manual'); h=hoje(w); ok(/senha não foi aceita/.test(h.al)&&/Conferir/.test(h.al)&&!h.li,'recusa: diz o motivo',h);
  rede='cai'; w.eval("_nuvemErro=null; ST.meta.nuvemAt=Date.now()-3600000"); await w.sincronizarNuvem('manual'); ok(!hoje(w).al,'sem sinal por 1 h: não incomoda');
  w.eval('ST.meta.nuvemAt=Date.now()-5*86400000'); h=hoje(w); ok(/sem conexão/.test(h.al)&&/Tentar de novo/.test(h.al),'5 dias sem enviar: avisa',h);
  rede='ok'; h.bt[0].click(); await w._tick(400); ok(!w.document.getElementById('nuvemAl').textContent&&/Guardado/.test(hoje(w).li),'"Tentar de novo" envia e some');

  const c=await abre({}); c.prompt=()=>cod; c.usarCodigo(); await c._tick(150);
  const norm=(k,x)=>JSON.stringify(k==='session'?(x.history||[]).map(s=>[s.workoutId,s.date]):x,(a,b)=>/^_|^(at|upd|m)$/.test(a)?undefined:b);
  for(const k of ['logs','bw','measures','sleep','protein','cardio','session']){ const a=norm(k,w._ls(k)), b=norm(k,c._ls(k)); ok(a===b&&a.length>10,'aparelho limpo recebe '+k+' inteiro',{a,b}); }
  ok(!w._errors.length&&!c._errors.length,'sem erro de tela',w._errors.concat(c._errors));
 }
 const k=x=>Object.keys(x.logs).sort().join(), H=worker.latest('meutreino'), E=worker.latest('treinoela');
 ok(H._app==='meutreino'&&E._app==='treinoela'&&!!worker.idx.meutreino&&!!worker.idx.treinoela,'cada app na sua gaveta',[H._app,E._app]);
 ok(Object.keys(worker.kv).filter(x=>!/^(meutreino|treinoela)(_fotos)?:/.test(x)).length===0,'nenhuma gaveta estranha',Object.keys(worker.kv));
 console.log(`\n${n-fails}/${n} ok`); process.exit(fails?1:0); })();
