// Worker real + KV em memória
exports.mk=async(arq='./worker.mjs')=>{const W=(await import(arq)).default;const m=new Map();let ops={get:0,put:0,list:0,del:0};
 const KV={get:async(k,t)=>{ops.get++;const v=m.get(k);return v==null?null:t==='json'?JSON.parse(v):v},put:async(k,v)=>{ops.put++;m.set(k,v)},delete:async k=>{ops.del++;m.delete(k)},list:async({prefix})=>{ops.list++;return{keys:[...m.keys()].filter(k=>k.startsWith(prefix)).map(name=>({name}))}}};
 const env={KV,SHARED_TOKEN:'senha-falsa-teste',VAPID_PUBLIC_KEY:'x',VAPID_PRIVATE_KEY:'y',VAPID_SUBJECT:'mailto:t@t.test'};
 const f=async(u,o={})=>{const r=await W.fetch(new Request(u,o),env,{waitUntil(){}});return r};return{f,m,env,ops,W}};
