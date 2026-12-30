// node t_semana.js [pasta com his.html e hers.html | orig]
const LAB='/private/tmp/claude-501/s/966518728318/scratchpad/aud2/';const H=require('../harness');const V='orig';
if(V!=='orig'){H.APPS.his=__dirname+'/'+V+'/his.html';H.APPS.hers=__dirname+'/'+V+'/hers.html';}
const {agenda,rng}=require('./apoio/regras.js');
let ok=0,mau=0;const C=(n,g,e)=>{if(String(g)===String(e))ok++;else{mau++;console.log('FALHA',n,'| deu',g,'| esperado',e)}};
const SEG=Date.UTC(2026,10,16,12),iso=t=>new Date(SEG+t*864e5).toISOString().slice(0,10),W=16;   // 16/11/2026 é segunda
const fixo=ds=>[].concat(...Array.from({length:W},(_,k)=>ds.map(d=>k*7+d)));
(async()=>{const abre=async app=>{const w=await H.load(app,{},{});await w._tick(40);const E=x=>w.eval(x);
 E(`window.today=()=>window.__t;window.diaTreino=()=>window.__t;window.saveK=()=>{};window.S=(d,n,fora)=>dayEx(d).slice(0,n||99).forEach(e=>{if(fora&&fora.includes(e.id))return;const id=exLogId(e);(ST.logs[id]=ST.logs[id]||[]).push({date:today(),sets:Array.from({length:n||exSets(e)},()=>({kg:e.t==='cardio'?'':'20',reps:'10',rir:'2',done:true}))})})`);
 const z={w,E,local:m=>app==='hers'&&E(`ST.meta.local='${m}';WK=${m==='casa'?'WK_CASA':'WK_GYM'}`),
  zera:()=>{E('ST.logs={}');z.local('academia')},
  em:(dt,d,n,fora)=>{w.__t=dt;E(`S('${d}',${n||0},${JSON.stringify(fora||null)})`)},
  hist:(hoje,l)=>{z.zera();for(const [dt,d,n,casa] of l){z.local(casa?'casa':'academia');z.em(dt,d,n)}z.local('academia');w.__t=hoje;return z.sug()},
  sug:()=>E('suggestedNextDay()'),card:()=>E('cardAtrasados()').replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim(),nome:d=>E(`WK['${d}'].name`)};return z};
 // percorre a agenda; quem decide o treino é `faz(sugerido, cartão, i)`
 const corre=(a,ag,{faz=(s)=>s,fora,diario=1}={})=>{a.zera();const set=new Set(ag),r={seq:'',sug:'',contra:0,cartao:0,muda:0,bulg:0,anun:0,n:0};let ant=null,u=null,pr=null;
  for(let t=0;t<W*7;t++){if(!diario&&!set.has(t))continue;a.w.__t=iso(t);const s=a.sug(),c=a.card();if(c){r.cartao++;if(!c.includes(a.nome(s)))r.contra++}
   if(ant&&ant!==s)r.muda++;ant=set.has(t)?null:s;if(!set.has(t))continue;if(pr){r.n++;if(pr===s)r.anun++}
   const d=faz(s,c,r.seq.length);if(u&&u[0]===t-1&&/^(A|C)$/.test(d)&&/^(A|C)$/.test(u[1]))r.bulg++;u=[t,d];r.seq+=d;r.sug+=s;a.em(iso(t),d,0,t>=14?fora:null);pr=a.sug()}return r};
 const qt=(s,x)=>s.split(x).length-1;
 const a=await abre('hers');const nomes=JSON.parse(a.E('JSON.stringify(Object.fromEntries(diasProg().map(d=>[WK[d].name,d])))'));
 const citado=c=>{for(const n in nomes)if(c.includes(n))return nomes[n]};let r;
 for(const [n,ds] of [['2',[0,3]],['3',[0,2,4]],['qua/qui',[2,3]]]){r=corre(a,fixo(ds));C(`${n} idas: dias em que o cartão cita outro treino`,r.contra,0);console.log('  ',n,r.seq,'cartão',r.cartao,'muda',r.muda,'anunciado',r.anun+'/'+r.n)}
 r=corre(a,fixo([0,2,4]),{faz:(s,c)=>citado(c)||s,diario:0});C('3 idas obedecendo ao cartão: o treino 1 não some',qt(r.seq,'A')>=8,'true');console.log('  ',r.seq);
 r=corre(a,fixo([0,1,3,4]));C('4 idas (controle): ordem e bike dela como hoje',r.seq.startsWith('ABCDEABCDEABCDE')&&!r.muda,'true');
 r=corre(a,fixo([0,1,2,3,4]));C('5 idas: idem',r.seq.startsWith('ABCDEABCDEABCDE')&&!r.muda,'true');C('5 idas: o próximo anunciado acerta sempre',r.anun,r.n);
 for(const ds of [[0,3],[0,2,4],[0,1,3,4]]){r=corre(a,fixo(ds),{fora:['a_4','c_2','d_abd'],diario:0});C(ds.length+' idas sem abdutora: superior continua',qt(r.seq,'B')>=r.seq.length*.17,'true');
  r=corre(a,fixo(ds),{fora:['b2_grv','d_6'],diario:0});C(ds.length+' idas sem remada e graviton: superior não repete',/BB/.test(r.seq),'false')}
 r=corre(a,fixo([0,2,4]),{faz:(s,c,i)=>s==='B'?'ACD'[i%3]:s,diario:0});C('recusa sempre o superior: a sugestão anda',/BBB/.test(r.sug),'false');C('mas ele volta a ser oferecido',qt(r.sug.slice(-15),'B')>0,'true');console.log('  ',r.sug);
 r=corre(a,fixo([0,2,4]),{faz:(s,c,i)=>s==='E'?'ACD'[i%3]:s,diario:0});C('recusa sempre a bike: a sugestão anda',/EEE/.test(r.sug),'false');
 for(const s of [1,2]){r=corre(a,agenda('i3',W,rng(s*977+7)));C('irregular '+s+': búlgaro em dias seguidos',r.bulg,0);C('irregular '+s+': cartão cita outro treino',r.contra,0)}
 C('sem histórico',a.hist('2026-12-14',[]),'A');
 C('pulou o D: ele é o próximo',a.hist('2026-12-18',[['2026-12-10','A'],['2026-12-11','B'],['2026-12-14','C'],['2026-12-16','A']]),'D');
 C('dois no mesmo dia não repete nenhum',a.hist('2026-12-18',[['2026-12-14','A'],['2026-12-16','A'],['2026-12-16','B']]),'C');
 C('superior feito em casa conta na academia',a.hist('2026-12-18',[['2026-12-14','A'],['2026-12-16','C',0,1]]),'C');
 C('sessão com data futura não manda',a.hist('2026-12-18',[['2026-12-16','A'],['2026-12-30','C']]),'B');
 C('costas há 9 dias passa na frente',a.hist('2026-12-18',[['2026-12-07','A'],['2026-12-09','B'],['2026-12-12','C'],['2026-12-16','D']]),'B');
 C('cartão diz o motivo',a.card(),'Costas: 9 dias sem treino Por isso o Superior + cardio passou na frente.');
 a.E(`setTab('treino')`);C('Início: HOJE é o mesmo do cartão',/Hoje · Superior \+ cardio/.test(a.E(`document.getElementById('app').textContent`)),'true');C('sem erro de script',a.w._errors.length,0);a.w.close();
 const b=await abre('his');r=corre(b,agenda('i2',W,rng(984)),{faz:(s,c)=>{if(/sem pular/.test(c))b.bronca=1;return s}});C('dele: ordem não muda',r.seq.startsWith('ABCDABCDABCD'),'true');C('dele: quem não pulou não leva "sem pular"',b.bronca||0,0);C('dele: cartão continua informando',r.cartao>0,'true');C('dele: sem erro',b.w._errors.length,0);
 console.log(V,ok,'ok',mau,'falhas');process.exit(mau?1:0)})()
