/* Aviso do descanso e abertura sem sinal, nos dois apps, com o Worker e o sw.js de verdade num mundo simulado.
   node t_aviso.js [pasta com MeuTreino e Treino-Ela]   -> cada linha falha no codigo de hoje e passa no corrigido */
const {mundo}=require('./mundo.js'),fs=require('fs'),vm=require('vm');
const B=require('path').resolve(process.argv[2]||__dirname+'/../../../../..'),WK=B+'/MeuTreino/push-worker/src/index.js';
let ok=0,ruim=0;const T=(n,c)=>{c?ok++:(ruim++,console.log('  FALHOU',n));};
const HASH='abababababababab';
(async()=>{for(const app of ['his','hers']){const pasta=app==='his'?'MeuTreino':'Treino-Ela';
 const caso=async(n,f,op={})=>{let M;try{M=await mundo({app,base:B,worker:WK,...op});T(n+' ['+app+']',await f(M));}catch(e){T(n+' ['+app+'] '+e.message.slice(0,80),false);}if(M)await M.mata();};
 const vai=(M,s)=>M.R.vai(s*1000),fim=M=>M.estado().fim;
 const el=(M,i)=>(M.w.document.getElementById(i)||{}).textContent||'';
 await caso('0 minimiza e marca a proxima: 1 aviso so',async M=>{M.serie(0);await vai(M,60);M.w.minimizeTimer();M.serie(1);await vai(M,1);await M.esconde();await vai(M,400);return M.avisos.length===1;});
 await caso('0 uma falha de rede: o aviso ainda chega',async M=>{let n=0;M.rede.cai=()=>n++===0;M.serie(0);await vai(M,12);await M.esconde();await vai(M,400);return M.avisos.length===1;});
 await caso('0 cancelar chega antes do agendar: nenhum aviso',async M=>{let n=0;M.rede.lat=()=>[4000,100,300,100][n++]||100;M.serie(0);await vai(M,1);M.w.closeTimer();await vai(M,9);await M.esconde();await vai(M,400);return M.avisos.length===0;});
 await caso('0 sem sinal aparece na pilula',async M=>{M.rede.cai=()=>true;M.serie(0);await vai(M,3);M.w.minimizeTimer();return el(M,'mtav')==='deixe aberto';});
 await caso('4 aviso com a tela bloqueada ate 2 s depois do fim',async M=>{M.serie(0);const f=fim(M);await vai(M,1);await M.esconde();await vai(M,300);return M.avisos.length===1&&M.avisos[0].t-f<2000;});
 await caso('4 falha de leitura no alarme: a repeticao entrega',async M=>{M.serie(0);await vai(M,1);await M.esconde();const o=M.KV.get;let q=0;M.KV.get=async(...x)=>{if(q++===0)throw Error('KV');return o(...x)};await vai(M,200);return !!M.DO&&M.avisos.length===1;});
 await caso('4 descanso novo durante o alarme velho nao se perde',async M=>{if(!M.DO)return false;const st=M.DO.get(HASH),p=b=>st.fetch('https://d/',{method:'POST',body:JSON.stringify({hash:HASH,...b})}),t=M.R.t;await p({fireAt:t+10e3,seq:1});await M.esconde();const o=M.KV.get;let l=1;M.KV.get=async(...x)=>{if(l){l=0;await new Promise(r=>M.R.add(r,800));}return o(...x)};await vai(M,10.2);await p({fireAt:t+60e3,seq:2});await vai(M,100);return M.avisos.length===1&&Math.abs(M.avisos[0].t-t-60e3)<1000;},{doSolto:true});
 await caso('5 volta 5 min depois: sem sino e sem segundo aviso',async M=>{M.w.eval('window.__s=0;playChime=function(){window.__s++;}');M.serie(0);await vai(M,3);await M.esconde();await vai(M,300);await M.volta();await vai(M,6);return M.w.__s===0&&M.avisos.length===1;});
 await caso('7 tempo pronto no meio segue contando desde o comeco',async M=>{M.serie(0);const t=M.R.t;await vai(M,40);const b=M.w.document.querySelectorAll('.preset[data-s]')[0];b.click();return Math.abs((fim(M)-t)/1000-b.dataset.s)<1;});
 await caso('7 botao Descanso de outro tempo vale o que esta escrito',async M=>{const s=M.w.eval('REST.iso');M.serie(0);const t=M.R.t;await vai(M,20);M.w.minimizeTimer();M.w.openTimer(s);await vai(M,1);return Math.abs((fim(M)-t)/1000-s)<1&&M.pendentes().length===1;});
 await caso('8 desmarcar o toque errado devolve o descanso certo',async M=>{M.serie(0);const f=fim(M);await vai(M,20);M.w.minimizeTimer();M.serie(1);await vai(M,2);M.w.minimizeTimer();M.serie(1);await vai(M,2);return Math.abs(fim(M)-f)<50&&M.pendentes().length===1;});
 await caso('8 desmarcar a propria serie, minimizado, encerra tudo',async M=>{M.serie(0);await vai(M,5);M.w.minimizeTimer();M.serie(0);await vai(M,1);return M.estado().s==='idle'&&!M.pendentes().length;});
 await caso('10 assinatura morta: tela Mais para de dizer ativa',async M=>{M.KV.m.delete('sub:'+HASH);M.serie(0);await vai(M,1);M.w.closeTimer();M.w.setTab('mais');const t=[...M.w.document.querySelectorAll('p')].map(p=>p.textContent).join('\n');return /desligou o aviso/.test(t)&&!/Subscription ativa|Push ativo/.test(t);});
 // sw.js: corpo que trava no meio
 {const h={},c={match:async k=>String(k.url||k).includes('?')?undefined:new Response('COPIA'),put:async()=>{},add:async()=>{}};
  const ctx={URL,Promise,setTimeout:(f,ms)=>setTimeout(f,ms/50),console,Response,Request,Date,ReadableStream,caches:{open:async()=>c,keys:async()=>[]},location:{origin:'https://x'},fetch:async()=>new Response(new ReadableStream({start(k){k.enqueue(new Uint8Array(30000));}}))};
  ctx.self={addEventListener:(k,g)=>h[k]=g,registration:{},clients:{}};vm.runInNewContext(fs.readFileSync(`${B}/${pasta}/sw.js`,'utf8'),ctx);let r;h.fetch({request:{method:'GET',url:'https://x/t/',mode:'navigate'},respondWith:p=>r=p,waitUntil(){}});
  T('2 corpo travado abre a copia ['+app+']',await Promise.race([Promise.resolve(r).then(x=>x.text()).then(x=>x==='COPIA'),new Promise(k=>setTimeout(()=>k(false),1500))]));
  let pedido=[];ctx.caches.open=async()=>({add:async q=>{pedido.push(q)}});let w;ctx.Request=class{constructor(u,o){this.u=u;this.cache=(o||{}).cache}};try{h.install({waitUntil:p=>w=p});await w;}catch(e){}
  T('3 instalacao ignora o cache HTTP ['+app+']',pedido.length>0&&pedido.every(q=>q.cache==='reload'));}
}
console.log(`${ok}/${ok+ruim} ok`);process.exit(ruim?1:0)})();
