/* Paridade GERAL de funções entre os dois apps.
     node t_paridade.js                     confere
     node t_paridade.js --ver NOME          mostra os dois corpos
     node t_paridade.js --aceitar NOME "motivo"   registra a diferença como está agora
     node t_paridade.js --levar dele|dela NOME    copia a função daquele app para o outro
   Regra: função de mesmo nome tem o mesmo corpo. Diferença só vale se estiver em paridade.json, com
   motivo E com a impressão dos dois corpos: mexeu num lado só, o teste cai e pergunta pelo outro.
   Função que só existe num app também precisa de motivo. */
const fs=require('fs'), path=require('path'), crypto=require('crypto');
const {APPS}=require('./harness'); const REG=path.join(__dirname,'paridade.json');
/* Um leitor só: tira comentário e espaço sem se perder em texto, template e regex, e para na chave
   que fecha a função. Devolve [texto limpo, onde acabou]. */
function ler(s, ini, tipo){
  let i=ini; const n=s.length;
  const antesDeRegex=r=>/(^|[(,=:\[!&|?{};+\-*%~^<>])$/.test(r) || /\b(return|typeof|case|in|of)$/.test(r);
  const codigo=modo=>{ let r='', chave=0, par=0;
    while(i<n){ const c=s[i];
      if(c==='/'&&s[i+1]==='*'){ i=s.indexOf('*/',i)+2; continue; }
      if(c==='/'&&s[i+1]==='/'){ const f=s.indexOf('\n',i); i=f<0?n:f; continue; }
      if(/\s/.test(c)){ let j=i; while(/\s/.test(s[j]||'')) j++; if(/[\w$]$/.test(r) && /[\w$]/.test(s[j]||'')) r+=' '; i=j; continue; }
      if(c==='"'||c==="'"){ let j=i+1; while(j<n && s[j]!==c){ if(s[j]==='\\') j++; j++; } r+=JSON.stringify(s.slice(i+1,j).replace(/\\(['"])/g,'$1')); i=j+1; continue; }
      if(c==='`'){ r+='`'; i++; while(i<n && s[i]!=='`'){ if(s[i]==='\\'){ r+=s.slice(i,i+2); i+=2; } else if(s[i]==='$'&&s[i+1]==='{'){ i+=2; r+='${'+codigo('template')+'}'; } else r+=s[i++]; } i++; r+='`'; continue; }
      if(c==='/' && antesDeRegex(r)){ let j=i+1, cl=false; while(j<n && (s[j]!=='/'||cl)){ if(s[j]==='\\') j++; else if(s[j]==='[') cl=true; else if(s[j]===']') cl=false; j++; } r+=s.slice(i,j+1); i=j+1; continue; }
      if(modo==='template' && c==='}' && !chave){ i++; return r; }
      if(modo==='const' && c===';' && !chave && !par) return r;
      if(c==='('||c==='[') par++; else if(c===')'||c===']') par--; else if(c==='{') chave++; else if(c==='}') chave--;
      r+=c; i++;
      if(modo==='funcao' && c==='}' && !chave && !par) return r; }
    return r; };
  return [codigo(tipo||'funcao'), i];
}
function funcoes(html){
  const o={}, re=/^(?:async )?function ([\w$]+)/gm; let m;
  while((m=re.exec(html))){ const [limpo,fim]=ler(html, m.index);
    if(o[m[1]]) o[m[1]].dupla=true; else o[m[1]]={ini:m.index, src:html.slice(m.index,fim), limpo, h:crypto.createHash('sha1').update(limpo).digest('hex').slice(0,10)}; }
  // tabelas e listas do topo do arquivo (EXCAT, REST...) também divergem calado
  const rc=/^const ([\w$]+)\s*=/gm;
  while((m=rc.exec(html))){ if(o[m[1]]) continue; const [limpo,fim]=ler(html, m.index, 'const');
    o[m[1]]={ini:m.index, src:html.slice(m.index,fim), limpo, h:crypto.createHash('sha1').update(limpo).digest('hex').slice(0,10), valor:true}; }
  return o;
}
function comparar(fH,fE,reg){
  const H=funcoes(fs.readFileSync(fH,'utf8')), E=funcoes(fs.readFileSync(fE,'utf8')), erros=[], conta={iguais:0,registradas:0,exclusivas:0}, decidir=[];
  const motivo=(k,t)=>{ if(/^falta\b/i.test(t)) erros.push(`${k}: ${t}`); else if(/^decidir\b/i.test(t)) decidir.push(`${k}: ${t}`); };   // pendência não vale como exceção
  for(const k of new Set([...Object.keys(H),...Object.keys(E)])){ const h=H[k], e=E[k], r=reg.diferentes[k];
    if((h&&h.dupla)||(e&&e.dupla)) erros.push(`${k}: declarada duas vezes no app ${h&&h.dupla?'dele':'dela'}`);
    if(h&&e){
      if(h.h===e.h){ conta.iguais++; if(r) erros.push(`${k}: ficou igual nos dois; tire de paridade.json`); continue; }
      if(!r){ erros.push(`${k}: corpos diferentes e sem motivo registrado`); continue; }
      const mh=r.dele!==h.h, me=r.dela!==e.h;
      if(mh&&!me) erros.push(`${k}: mudou só no app DELE. Leve ao dela ou aceite. (${r.motivo})`);
      else if(me&&!mh) erros.push(`${k}: mudou só no app DELA. Leve ao dele ou aceite. (${r.motivo})`);
      else if(mh&&me) erros.push(`${k}: mudou nos dois e continua diferente. Confira e aceite. (${r.motivo})`);
      else conta.registradas++;
      motivo(k, r.motivo);
    } else { const lado=h?'dele':'dela'; if(!(reg['so_'+lado][k])) erros.push(`${k}: só existe no app ${lado}, sem motivo registrado`); else { conta.exclusivas++; motivo(k, reg['so_'+lado][k]); } }
  }
  for(const l of ['dele','dela']) for(const k of Object.keys(reg['so_'+l])) if(!(l==='dele'?H:E)[k]) erros.push(`${k}: registrada como só ${l}, mas saiu do app`);
  for(const k of Object.keys(reg.diferentes)) if(!H[k]||!E[k]) erros.push(`${k}: registrada como diferente, mas sumiu de um dos apps`);
  return {erros,conta,decidir,H,E};
}
module.exports={funcoes,comparar};
if(require.main===module){
  const reg=fs.existsSync(REG)?JSON.parse(fs.readFileSync(REG,'utf8')):{diferentes:{},so_dele:{},so_dela:{}};
  const [op,x,y]=process.argv.slice(2); const R=comparar(APPS.his,APPS.hers,reg);
  if(op==='--ver'){ console.log('--- dele\n'+((R.H[x]||{}).src||'(não existe)')+'\n--- dela\n'+((R.E[x]||{}).src||'(não existe)')); process.exit(0); }
  if(op==='--aceitar'){ if(!y||y.length<8){ console.error('diga o motivo'); process.exit(1); }
    const h=R.H[x], e=R.E[x]; delete reg.diferentes[x]; delete reg.so_dele[x]; delete reg.so_dela[x];
    if(h&&e){ if(h.h!==e.h) reg.diferentes[x]={motivo:y, dele:h.h, dela:e.h}; } else if(h) reg.so_dele[x]=y; else if(e) reg.so_dela[x]=y; else { console.error('não existe'); process.exit(1); }
    fs.writeFileSync(REG, JSON.stringify(reg,null,1)); console.log('registrado: '+x); process.exit(0); }
  if(op==='--levar'){ const de=x==='dele'?'H':'E', pa=de==='H'?'E':'H', arq=x==='dele'?APPS.hers:APPS.his, f=R[de][y], v=R[pa][y];
    if(!f||!v){ console.error('a função precisa existir nos dois'); process.exit(1); }
    const s=fs.readFileSync(arq,'utf8'); fs.writeFileSync(arq, s.slice(0,v.ini)+f.src+s.slice(v.ini+v.src.length)); console.log(`${y}: corpo do app ${x} copiado para ${arq}. Rode os testes.`); process.exit(0); }
  R.decidir.forEach(e=>console.log('  ? '+e)); R.erros.forEach(e=>console.log('  ✗ '+e));
  console.log(`\niguais ${R.conta.iguais}, diferentes com motivo ${R.conta.registradas}, exclusivas com motivo ${R.conta.exclusivas}`+(R.erros.length?`, ${R.erros.length} FALHAS`:' — ok'));
  process.exit(R.erros.length?1:0);
}
