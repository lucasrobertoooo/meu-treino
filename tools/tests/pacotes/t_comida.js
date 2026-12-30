/* Aba Hoje: comida, balança, ontem. Cada bloco é independente: no app antigo falha e segue. */
const {load,D}=require('../harness'); const j=JSON.stringify; let ok=0,no=0;
const t=(n,c,x)=>{ c?ok++:no++; console.log((c?'  ok ':'  XX ')+n+(c||x===undefined?'':'  -> '+(j(x)||'').slice(0,160))); };
const bloco=async(n,f)=>{ try{ await f(); }catch(e){ t(n+' (erro: '+String(e.message).slice(0,70)+')',false); } };
(async()=>{ for(const app of ['his','hers']){ console.log('== '+app); const ns=app==='his'?'meutreino':'treinoela',K=k=>ns+'_'+k+'_v1',b=app==='his'?75:60;
 const bw=[]; for(let i=26;i>=2;i-=2) bw.push({date:D(i),kg:b+(i%4?.2:-.2)});
 const abre=async(s={})=>{ const w=await load(app,{[K('bw')]:j(bw),...s}); w.setTab('hoje'); w.$=q=>w.document.querySelector(q); w.P=n=>(w._ls('protein')||{})[D(n||0)]||[]; w.bwDe=n=>((w._ls('bw')||[]).find(x=>x.date===D(n))||{}).kg;
   w.bus=q=>{ const i=w.$('#foodSearch'); i.value=q; w.updateFoodResults(); return [...w.document.querySelectorAll('.food-item .fnm')].map(e=>e.firstChild.textContent.trim()); }; w.digita=v=>{ const i=w.$('input[oninput^=bwDigita]'); i.focus(); for(let k=1;k<=v.length;k++){ i.value=v.slice(0,k); i.dispatchEvent(new w.Event('input',{bubbles:true})); } i.dispatchEvent(new w.Event('change',{bubbles:true})); }; return w; };
 const serie=(s,dias)=>j(dias.map((d,i)=>({date:D(d),kg:Math.round((b-s*d/7+(i%3-1)*.2)*10)/10}))), mes=[...Array(45).keys()].reverse();
 // 0 ritmo
 await bloco('0',async()=>{ let w=await abre({[K('bw')]:j([b+.8,b+.5,b+.2,b-.1].map((k,i)=>({date:D(3-i),kg:k})))}); t('0 quatro dias seguidos nao dao veredito',w.bwRateInfo()===null,w.bwRateInfo());
  w=await abre({[K('bw')]:serie(app==='his'?.28:-.39,[42,35,28,21,14,7,0])}); let r=w.bwRateInfo(); t('0 uma pesagem por semana mostra numero com margem',!!r&&r.lo<r.hi,r);
  w=await abre({[K('bw')]:serie(app==='his'?.28:-.39,mes)}); r=w.bwRateInfo(); t('0 todo dia no alvo',r&&/no alvo/.test(r.txt),r);
  w=await abre({[K('bw')]:serie(0,mes)}); r=w.bwRateInfo(); t('0 parado nao e alvo',r&&r.k!=='ok',r);
  w=await abre({[K('bw')]:j(bw.concat({date:D(1),kg:b*10+5}))}); r=w.bwRateInfo(); t('0 um 755 antigo nao muda o ritmo',!!r&&Math.abs(r.kgSem)<.3,r); });
 // 1 peso (a balança veio do pacote de medidas: pergunta ao sair do campo; o resto está em t_corpo.js 5 e 6)
await bloco('1',async()=>{ let w=await abre(); w.digita(String(b)+',5'); t('1 75,5 grava sem pergunta',w.bwDe(0)===b+.5,w.bwDe(0));
  w.confirm=()=>false; w.digita(String(b)+'5'); t('1 755 preserva o peso ja gravado',w.bwDe(0)===b+.5,w.bwDe(0));
  w.setDiaReg(1); w.confirm=()=>true; w.digita(String(b)); t('1 peso em "ontem" vai pra ontem',w.bwDe(1)===b&&w.bwDe(0)===b+.5,[w.bwDe(1),w.bwDe(0)]);
  w=await abre({[K('bw')]:'[]'}); w.digita(String(b)); t('1 primeira pesagem da vida entra',w.bwDe(0)===b); });
// 2 usados
 await bloco('2',async()=>{ const A=[{n:'Ovo inteiro',q:'1 un',p:6,c:0,k:70},{n:'Banana',q:'1 unid 100g',p:1,c:23,k:90},{n:'Whey protein',q:'1 scoop 30g',p:24,c:3,k:120}];
  let w=await abre({[K('protein')]:j({[D(1)]:A})}); const c=()=>w.$('.cz-chip'); const nome=c().firstChild.textContent; c().click(); c().click(); t('2 dois toques no mesmo botao = mesmo alimento',w.P().length===1&&w.P()[0].n===nome&&w.P()[0].x===2,w.P());
  w=await abre({[K('protein')]:j({[D(1)]:A})}); w.repetirOntem(); t('2 repetir o dia anterior',w.P().length===3); w.desfazerComida(); t('2 desfaz inteiro',w.P().length===0);
  const cr=(n,k)=>{ if(w.$('#customFoodForm').classList.contains('hidden')) w.toggleCustomFood(); w.$('#cf_name').value=n; w.$('#cf_k').value=k; w.addCustomFood(); }; cr('Sanduíche',300); cr('Sanduíche',500); t('2 dois sanduiches diferentes somam 800',w.P().reduce((a,e)=>a+e.k,0)===800,w.P());
  w=await abre({[K('protein')]:j({[D(1)]:[{n:'Mandioca cozida',q:'100g',p:1,c:38,k:160},A[0]]})}); w.repetirOntem(); t('2 repetir usa o valor corrigido do banco',w.P()[0].k===125,w.P()[0]); t('2 ontem nao muda',w.P(1)[0].k===160); });
 // 3 busca seguida
 await bloco('3',async()=>{ const w=await abre(); w.$('#foodSearch').focus(); w.bus('ovo'); w.$('.food-item').click(); t('3 foco fica no campo',w.document.activeElement.id==='foodSearch',w.document.activeElement.tagName); t('3 campo limpo',w.$('#foodSearch').value==='',w.$('#foodSearch').value); t('3 avisa que entrou',/Anotado: Ovo/.test((w.$('#comidaAviso')||{}).textContent)); });
 // 4 quantidade
 await bloco('4',async()=>{ const w=await abre(); w.bus('arroz branco'); w.$('.food-item').click(); const i=w.$('.cz-g input'); const mais=w.document.querySelectorAll('.cz-b')[1]; i.value='150'; i.dispatchEvent(new w.Event('change',{bubbles:true})); t('4 150 g de 200 g = 195 kcal',w.P()[0].k===195&&w.P()[0].x===.75,w.P()[0]); t('4 o botao + continua o mesmo depois dos gramas',mais.isConnected); mais.click(); t('4 + vai pra 1 porcao inteira',(w.P()[0].x||1)===1&&w.P()[0].k===260,w.P()[0]); });
 // 5 busca
 await bloco('5',async()=>{ const w=await abre(); const pr=(q,re)=>t('5 busca "'+q+'"',re.test(w.bus(q)[0]||''),w.bus(q)); pr('azeite',/Azeite/); pr('maçã',/^Maçã/); pr('mel',/^Mel$/); pr('bananas',/Banana/); pr('café',/Café/); pr('laranja',/laranja/i); pr('batata doce',/Batata-doce/); t('5 maca nao traz macarrao',!w.bus('maçã').some(n=>/Macarr/.test(n)),w.bus('maçã')); const m=w.bus('feijão com arroz').join(); t('5 feijao com arroz traz os dois',/Feij/.test(m)&&/Arroz/.test(m),m); t('5 peixe acha o atum',w.bus('peixe').some(n=>/Atum/.test(n)),w.bus('peixe')); t('5 peixe fresco so no dela',w.bus('salmão').some(n=>/^Salmão/.test(n))===(app==='hers'),w.bus('salmão')); });
 // 6
 await bloco('6',async()=>{ const w=await abre(); w.bus('mandioca cozida'); w.$('.food-item').click(); t('6 mandioca cozida 125 kcal',w.P()[0].k===125,w.P()[0]); });
 // 7
 await bloco('7',async()=>{ const w=await abre(); w.toggleCustomFood(); w.$('#cf_name').value='Bolo'; w.$('#cf_k').value='200'; w.document.querySelector('[onclick*="toggleSuppl"]').click(); t('7 suplemento nao apaga o formulario',w.$('#cf_name').value==='Bolo'&&!w.$('#customFoodForm').classList.contains('hidden'),w.$('#cf_name').value); t('7 suplemento gravou',!!w._ls('suppl')[D(0)]); w.renderHoje(); t('7 nem redesenhar',w.$('#cf_name').value==='Bolo'); w.setTab('corpo'); w.setTab('hoje'); t('7 nem trocar de aba',w.$('#cf_name').value==='Bolo'&&!w.$('#customFoodForm').classList.contains('hidden'));
  w.$('#cf_name').value=''; w.toggleCustomFood(); w.setTab('corpo'); w.setTab('hoje'); w.toggleCustomFood(); t('7 abre no primeiro toque',!w.$('#customFoodForm').classList.contains('hidden')); });
 // 8
 await bloco('8',async()=>{ const w=await abre(); w.addFood(0); w.addFood(4); w.addFood(6); w.removeFoodEntry(0); w.showToast('Outro aviso'); const el=w.$('#toast'); el.onclick&&el.onclick(); t('8 tocar em outro aviso nao mexe na comida',w.P().length===2,w.P().map(e=>e.n)); w.removeFoodEntry(0); w.desfazerComida(); w.desfazerComida(); t('8 removeu 2, desfez 2',w.P().length===3,w.P().map(e=>e.n));
  const o=w.localStorage.setItem; w.localStorage.setItem=(k,v)=>{ if(k.includes('protein')) throw Error('quota'); o(k,v); }; w.removeFoodEntry(0); t('8 sem espaco: aviso de erro fica',/Memória do app cheia|Sem espaço/.test(el.textContent),el.textContent); w.localStorage.setItem=o; t('8 e a tela mostra o que esta gravado',w.document.querySelectorAll('.food-entry').length===w.P().length,[w.document.querySelectorAll('.food-entry').length,w.P().length]); });
 // 9
 await bloco('9',async()=>{ let w=await abre(); w.setDiaReg(1); w.setSleep('7'); w.addFood(0); w.setBW(String(b+.4),true); t('9 sono, comida e peso de ontem',(w._ls('sleep')||{})[D(1)]===7&&w.P(1).length===1&&w.P(0).length===0&&w.bwDe(1)===b+.4); w.setTab('corpo'); w.setTab('hoje'); w.setSleep('6'); t('9 volta pra hoje ao trocar de aba',w._ls('sleep')[D(0)]===6);
  w=await abre(); w.setDiaReg(1); const R=w.Date; w.Date=class extends R{constructor(...a){a.length?super(...a):super(R.now()+864e5)}static now(){return R.now()+864e5}}; w.setSleep('8'); t('9 virou a meia-noite: grava no dia que a tela mostra',(w._ls('sleep')||{})[D(1)]===8,w._ls('sleep')); w.document.dispatchEvent(new w.Event('visibilitychange')); t('9 ao voltar ao app em outro dia, volta pra hoje',w.diaReg()===D(-1),w.diaReg()); });
 // 13
 await bloco('13',async()=>{ const w=await abre(); const h=w.$('#app').textContent; t('13 frases corrigidas',!/Cada hora a menos|reduzir abd/.test(h)); t('sem erro de script',w._errors.length===0,w._errors[0]); });
 } console.log(ok+'/'+(ok+no)+' ok'); process.exit(no?1:0); })();
