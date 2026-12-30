// MeuTreino Push Worker — v2 (Web Crypto nativo, sem dependência de web-push npm)
// Motivo da rewrite: web-push usa crypto.createECDH que não existe no nodejs_compat de Workers.
// Esta versão usa só Web Crypto API. Sem payload encryption — o SW do app injeta título/body
// fixo, então pushes "vazios" (apenas tickle) já bastam pra disparar a notificação no iOS.

const ALLOWED_ORIGIN = 'https://lucasrobertoooo.github.io';

const SNAP_MAX = 5;      // ultimas copias, sempre
const SNAP_DIAS = 14;    // mais a ultima copia de cada um dos 14 dias mais recentes com envio
const SNAP_SEMANAS = 12; // mais a ultima copia de cada uma das 12 semanas mais recentes com envio
const FUSO_MS = 3 * 3600 * 1000;   // o dia vira a meia-noite de Brasilia

/* Quantos registros cada parte do backup tem: vai no indice, pro app mostrar e escolher a copia
   sem baixar o corpo, e pra segurar a copia anterior a uma queda brusca. */
function contar(o) {
  const n = {};
  for (const k of ['logs', 'freelog']) if (o[k] && typeof o[k] === 'object') n[k] = Object.values(o[k]).reduce((t, a) => t + (Array.isArray(a) ? a.length : 0), 0);
  for (const k of ['bw', 'measures', 'photometa', 'fotos']) if (Array.isArray(o[k])) n[k] = o[k].length;
  for (const k of ['sleep', 'protein', 'suppl', 'cardio']) if (o[k] && typeof o[k] === 'object') n[k] = Object.keys(o[k]).length;
  if (o.session && Array.isArray(o.session.history)) n.hist = o.session.history.length;
  return n;
}
function encolheu(antes, agora) {
  return !!antes && Object.keys(antes).some((k) => (antes[k] > 0 && !agora[k]) || (antes[k] - (agora[k] || 0) > 5 && (agora[k] || 0) < antes[k] * 0.7));
}
/* Indice sumido ou ilegivel: remonta pela lista de corpos. Antes, o envio seguinte tratava todas as
   outras copias como orfas e apagava. Se nao der pra listar, falha o envio em vez de recomecar do zero. */
async function lerIndice(env, ns) {
  const t = await env.KV.get(`bk:${ns}:index`);
  try { const v = JSON.parse(t); if (Array.isArray(v)) return v; } catch (e) { /* remonta */ }
  const idx = []; let cursor;
  do {
    const l = await env.KV.list({ prefix: `bk:${ns}:`, ...(cursor ? { cursor } : {}) });
    for (const k of l.keys) { const id = k.name.slice(`bk:${ns}:`.length), at = parseInt(id, 10); if (id !== 'index' && Number.isFinite(at)) idx.push({ id, at, bytes: 0 }); }
    cursor = l.list_complete ? null : l.cursor;
  } while (cursor);
  return idx.sort((a, b) => b.at - a.at);
}
/* Quais copias ficam. Recebe da mais nova pra mais velha. Copia marcada `q` (a ultima antes de
   uma queda brusca) fica 90 dias, no maximo 3. */
function manter(idx, fotos, agora) {
  const ok = new Set(idx.slice(0, SNAP_MAX).map((v) => v.id));
  if (fotos) return idx.filter((v) => ok.has(v.id));   // fotos: ate 20 MB cada, so as ultimas
  const porBalde = (f, max) => { const b = new Set(); for (const v of idx) { const c = f(v.at); if (b.has(c)) continue; if (b.size >= max) break; b.add(c); ok.add(v.id); } };
  porBalde((t) => Math.floor((t - FUSO_MS) / 86400000), SNAP_DIAS);
  porBalde((t) => Math.floor(((t - FUSO_MS) / 86400000 + 3) / 7), SNAP_SEMANAS);
  idx.filter((v) => v.q && agora - v.q < 90 * 86400000).slice(0, 3).forEach((v) => ok.add(v.id));
  return idx.filter((v) => ok.has(v.id));
}

/* Os dois apps (dele e dela) podem apontar pro MESMO worker — e ai compartilhariam o
   SHARED_TOKEN, entao separar por token nao resolveria. A separacao e por app, mandado
   pelo cliente em ?app=. Sanitizado: vira chave de KV, nao aceito nada alem de a-z0-9-_. */
/* Recusa em vez de colapsar. Antes `meu.treino`, `MeuTreino` e `meu treino` caiam todos em
   `meutreino`, e `../../sub` virava `sub`: um erro de digitacao na configuracao escrevia
   DENTRO do namespace real e a rotacao comia os backups verdadeiros. */
function nsApp(url) {
  const raw = url.searchParams.get('app');
  if (raw == null || raw === '') return 'default';
  return /^[a-z0-9_-]{1,24}$/.test(raw) ? raw : null;
}

function cors(extra = {}) {
  return {
    'Access-Control-Allow-Origin': ALLOWED_ORIGIN,
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',   // o backup usa PUT: sem ele aqui o navegador barra o envio
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Max-Age': '600',   // sem isto o navegador pergunta a permissao antes de cada pedido
    'Vary': 'Origin',
    ...extra,
  };
}

/* Uma senha por app (TOKEN_MEUTREINO, TOKEN_TREINOELA). SHARED_TOKEN segue valendo pros dois até
   ser apagado, pra ninguém ficar de fora na troca. Devolve o app dono da senha, '*' ou null. */
async function igual(a, b) {
  const h = async (x) => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(x)));
  const [x, y] = [await h(a), await h(b)]; let d = 0;
  for (let i = 0; i < x.length; i++) d |= x[i] ^ y[i];
  return d === 0;
}
async function donoDaSenha(env, req) {
  const got = (req.headers.get('Authorization') || '').replace(/^Bearer /, '');
  if (!got) return null;
  let dono = null;
  for (const [nome, app] of [['TOKEN_MEUTREINO', 'meutreino'], ['TOKEN_TREINOELA', 'treinoela'], ['SHARED_TOKEN', '*']])
    if (env[nome] && await igual(got, env[nome])) dono = dono || app;
  return dono;
}
const podeNs = (dono, ns) => dono === '*' || ns === dono || ns === dono + '_fotos';

// ============ Base64url helpers ============
function b64urlEncode(bytes) {
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/=+$/g, '').replace(/\+/g, '-').replace(/\//g, '_');
}
function b64urlDecode(str) {
  const padded = str + '='.repeat((4 - (str.length % 4)) % 4);
  const b64 = padded.replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

async function hashEndpoint(endpoint) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(endpoint));
  return Array.from(new Uint8Array(buf)).slice(0, 8).map(b => b.toString(16).padStart(2, '0')).join('');
}

// ============ VAPID JWT (ES256) ============
function cleanSecret(s) {
  // Remove qualquer whitespace, newline, control chars que possa ter vindo no paste do secret
  return (s || '').replace(/\s+/g, '').trim();
}

async function importVapidPrivateKey(privateKeyB64url, publicKeyB64url) {
  const privClean = cleanSecret(privateKeyB64url);
  const pubClean = cleanSecret(publicKeyB64url);
  const pub = b64urlDecode(pubClean);
  if (pub.length !== 65 || pub[0] !== 0x04) {
    throw new Error(`Invalid VAPID public key: len=${pub.length}, byte0=0x${pub[0]?.toString(16)}`);
  }
  const priv = b64urlDecode(privClean);
  if (priv.length !== 32) {
    throw new Error(`Invalid VAPID private key: len=${priv.length} (esperado 32)`);
  }
  const jwk = {
    kty: 'EC',
    crv: 'P-256',
    d: privClean,
    x: b64urlEncode(pub.slice(1, 33)),
    y: b64urlEncode(pub.slice(33, 65)),
    ext: true,
  };
  return crypto.subtle.importKey(
    'jwk',
    jwk,
    { name: 'ECDSA', namedCurve: 'P-256' },
    false,
    ['sign']
  );
}

async function makeVapidJWT(env, audience) {
  const headerJson = JSON.stringify({ alg: 'ES256', typ: 'JWT' });
  const exp = Math.floor(Date.now() / 1000) + 12 * 3600; // 12h
  const claimsJson = JSON.stringify({ aud: audience, exp, sub: cleanSecret(env.VAPID_SUBJECT) });
  const enc = new TextEncoder();
  const headerB64 = b64urlEncode(enc.encode(headerJson));
  const claimsB64 = b64urlEncode(enc.encode(claimsJson));
  const signingInput = `${headerB64}.${claimsB64}`;
  const key = await importVapidPrivateKey(env.VAPID_PRIVATE_KEY, env.VAPID_PUBLIC_KEY);
  const sig = await crypto.subtle.sign(
    { name: 'ECDSA', hash: { name: 'SHA-256' } },
    key,
    enc.encode(signingInput)
  );
  const sigBytes = new Uint8Array(sig);
  return { jwt: `${signingInput}.${b64urlEncode(sigBytes)}`, sigLen: sigBytes.length, claims: claimsJson };
}

// ============ Send push ============
// Tickle-only push (sem payload). O Service Worker do app trata título/body fixo.
async function sendPushOne(env, subscription) {
  const audience = new URL(subscription.endpoint).origin;
  const { jwt } = await makeVapidJWT(env, audience);
  const pubKey = cleanSecret(env.VAPID_PUBLIC_KEY);



  const res = await fetch(subscription.endpoint, {
    method: 'POST',
    headers: {
      'Authorization': `vapid t=${jwt}, k=${pubKey}`,
      'TTL': '60',
      'Urgency': 'high',
      'Topic': 'descanso',   // aparelho sem sinal: o servico de push guarda so o ultimo
    },
  });

  if (!res.ok) {
    const body = await res.text().catch(() => '');
    console.log('Push REJECTED:', JSON.stringify({
      status: res.status,
      body: body.slice(0, 500),
    }));
    const err = new Error(`Push ${res.status}: ${body.slice(0, 200)}`);
    err.status = res.status;
    throw err;
  }
  console.log('Push OK:', res.status);
  return res;
}

// ============ Routes ============
export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);

    if (req.method === 'OPTIONS') return new Response(null, { headers: cors() });

    if (url.pathname === '/vapid-key' && req.method === 'GET') {
      return Response.json({ publicKey: env.VAPID_PUBLIC_KEY }, { headers: cors() });
    }

    const dono = await donoDaSenha(env, req);
    if (url.pathname === '/backup' && dono && nsApp(url) && !podeNs(dono, nsApp(url))) {
      return new Response('Forbidden', { status: 403, headers: cors() });
    }
    if (!dono) {
      return new Response('Unauthorized', { status: 401, headers: cors() });
    }

    try {
      if (url.pathname === '/subscribe' && req.method === 'POST') {
        const { subscription } = await req.json();
        if (!subscription?.endpoint || !/^https:\/\/([a-z0-9-]+\.)*(push\.apple\.com|googleapis\.com|push\.services\.mozilla\.com|notify\.windows\.com)\//.test(subscription.endpoint)) {
          return new Response('Invalid subscription', { status: 400, headers: cors() });
        }
        const hash = await hashEndpoint(subscription.endpoint);
        await env.KV.put(`sub:${hash}`, JSON.stringify(subscription));
        return Response.json({ hash }, { headers: cors() });
      }

      /* Descanso: um objeto por aparelho, um alarme por objeto. Agendar troca, cancelar apaga. */
      if ((url.pathname === '/schedule' || url.pathname === '/cancel') && req.method === 'POST') {
        const { hash, fireAt, seq } = await req.json();
        const quer = url.pathname === '/schedule' ? Number(fireAt) : 0;
        if (!/^[0-9a-f]{16}$/.test(String(hash)) || !Number.isFinite(quer) || (url.pathname === '/schedule' && quer <= 0)) {
          return new Response('Missing params', { status: 400, headers: cors() });
        }
        const obj = env.DESCANSO.get(env.DESCANSO.idFromName(hash));
        const r = await obj.fetch('https://descanso/', { method: 'POST', body: JSON.stringify({ hash, fireAt: quer, seq }) });
        return new Response(await r.text(), { status: r.status, headers: { ...cors(), 'Content-Type': 'application/json' } });
      }

      /* ===== BACKUP NA NUVEM =====
         Nasceu como backup (sobreviver a reinstalacao do PWA e a limpeza de storage — o Lucas
         ja perdeu historico duas vezes). Desde 19/09/2026 tambem e o canal de SYNC entre
         aparelhos: o app puxa o ultimo snapshot e funde, e envia o resultado. Fotos vao num
         namespace proprio (`<app>_fotos`), por isso o teto e 20MB (KV aceita ate 25MB).

         Guarda os ultimos SNAP_MAX snapshots, nao so o ultimo: se um estado ruim for enviado,
         ainda da pra voltar num anterior. Chave por token (um usuario por worker). */
      if (url.pathname === '/backup' && req.method === 'PUT') {
        if (nsApp(url) === null) return new Response('Invalid app namespace', { status: 400, headers: cors() });
        const body = await req.text();
        if (!body || body.length < 2) return new Response('Empty', { status: 400, headers: cors() });
        /* Mede BYTES, nao chars: 3M de "e" com acento passavam pelos 4M de comprimento e
           chegavam a 6MB reais no KV. 20MB: dados ficam em ~200kB, fotos sobem juntas. */
        const bytes = new TextEncoder().encode(body).length;
        if (bytes > 20 * 1024 * 1024) return new Response('Too large', { status: 413, headers: cors() });
        /* Corpo precisa ser JSON de objeto. Antes qualquer texto virava snapshot valido e a
           rotacao ainda empurrava um backup BOM pra fora pra dar lugar ao lixo. */
        let parsed;
        try { parsed = JSON.parse(body); } catch (e) {
          return new Response('Body is not valid JSON', { status: 400, headers: cors() });
        }
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
          return new Response('Body must be a JSON object', { status: 400, headers: cors() });
        }
        const ns = nsApp(url);
        const now = Date.now();
        const idx = await lerIndice(env, ns);
        /* Sufixo aleatorio: com id = Date.now() puro, dois envios no MESMO milissegundo
           recebiam o mesmo id, e a rotacao apagava o corpo de um snapshot que o indice
           ainda listava — indice com 5 entradas e zero arquivos. Pego testando. */
        const id = `${now}-${Math.random().toString(36).slice(2, 8)}`;
        await env.KV.put(`bk:${ns}:${id}`, body);
        const n = contar(parsed), topo = idx[0];
        if (topo && encolheu(topo.n, n) && !idx.some((v) => v.q && now - v.q < 86400000)) topo.q = now;
        idx.unshift({ id, at: now, bytes: body.length, n });
        const novo = manter(idx, ns.endsWith('_fotos'), now);
        /* So apaga id que NAO ficou na lista mantida: guarda contra id repetido. */
        const mantidos = new Set(novo.map((v) => v.id));
        for (const v of idx) {
          if (!mantidos.has(v.id)) await env.KV.delete(`bk:${ns}:${v.id}`);
        }
        await env.KV.put(`bk:${ns}:index`, JSON.stringify(novo));
        /* KV nao tem compare-and-swap: dois PUT simultaneos leem o mesmo indice e um
           sobrescreve o outro, deixando o corpo do perdedor orfao pra sempre (a rotacao so
           apaga id que estava no indice que ELA leu).
           Reconciliacao com GUARDA DE IDADE: so apaga orfao com mais de 1 hora. Sem essa
           guarda a varredura virava o proprio bug — sob 8 PUT simultaneos cada uma apagava o
           corpo que a outra tinha acabado de gravar, e sobrava indice cheio com zero
           arquivos. Escrita concorrente acontece em milissegundos; 1 hora nunca a alcanca. */
        /* list e a cota mais curta do plano gratis: varre so no primeiro envio do dia. */
        const dia = (t) => Math.floor((t - FUSO_MS) / 86400000);
        if (!topo || dia(topo.at) !== dia(now)) try {
          const UMA_HORA = 3600 * 1000;
          const agora = Date.now();
          const listadas = await env.KV.list({ prefix: `bk:${ns}:` });
          const vivos = new Set(novo.map((v) => `bk:${ns}:${v.id}`));
          vivos.add(`bk:${ns}:index`);
          for (const k of (listadas.keys || [])) {
            if (vivos.has(k.name)) continue;
            const ts = parseInt(String(k.name).split(':').pop().split('-')[0], 10);
            if (Number.isFinite(ts) && agora - ts > UMA_HORA) await env.KV.delete(k.name);
          }
        } catch (e) { /* list indisponivel: segue sem reconciliar */ }
        return Response.json({ ok: true, id, app: ns, guardados: novo.length }, { headers: cors() });
      }

      if (url.pathname === '/backup' && req.method === 'DELETE') {
        const ns = nsApp(url), manter = url.searchParams.get('manter');
        if (ns === null) return new Response('Invalid app namespace', { status: 400, headers: cors() });
        const idx = JSON.parse((await env.KV.get(`bk:${ns}:index`)) || '[]').filter((v) => v.id === manter);
        if (manter && !idx.length) return new Response('Not Found', { status: 404, headers: cors() });
        await env.KV.put(`bk:${ns}:index`, JSON.stringify(idx));
        let cursor, apagados = 0;
        do {
          const l = await env.KV.list({ prefix: `bk:${ns}:`, cursor });
          for (const k of l.keys) if (k.name !== `bk:${ns}:index` && k.name !== `bk:${ns}:${manter}`) { await env.KV.delete(k.name); apagados++; }
          cursor = l.list_complete === false ? l.cursor : null;
        } while (cursor);
        return Response.json({ ok: true, apagados }, { headers: cors() });
      }

      if (url.pathname === '/backup' && req.method === 'GET') {
        if (nsApp(url) === null) return new Response('Invalid app namespace', { status: 400, headers: cors() });
        const ns = nsApp(url);
        const id = url.searchParams.get('id');
        if (!id) {
          /* fotos sem indice = caso comum de quem nao tem foto: nao gasta list a cada abertura (o proximo PUT remonta) */
          const idx = ns.endsWith('_fotos') ? JSON.parse((await env.KV.get(`bk:${ns}:index`)) || '[]') : await lerIndice(env, ns);
          return Response.json({ app: ns, snapshots: idx }, { headers: cors() });
        }
        const body = await env.KV.get(`bk:${ns}:${id}`);
        if (!body) return new Response('Not Found', { status: 404, headers: cors() });
        return new Response(body, { headers: { ...cors(), 'Content-Type': 'application/json' } });
      }

      if (url.pathname === '/test' && req.method === 'POST') {
        const { hash } = await req.json();
        const sub = await env.KV.get(`sub:${hash}`, 'json');
        if (!sub) return new Response('No subscription for this hash', { status: 404, headers: cors() });
        await sendPushOne(env, sub);
        return Response.json({ ok: true }, { headers: cors() });
      }

      return new Response('Not Found', { status: 404, headers: cors() });
    } catch (e) {
      console.error('handler error:', e.message, e.stack);
      return new Response(`Error: ${e.message}`, { status: 500, headers: cors() });
    }
  },
};

/* O descanso de UM aparelho. Substitui o KV + cron: o cron so passava de minuto em minuto (aviso
   ate 60 s atrasado) e gastava 1.440 list() por dia, acima dos 1.000 do plano gratis. */
const TARDE_MS = 45 * 1000;   // aviso mais velho que isso so atrapalha

export class Descanso {
  constructor(state, env) { this.s = state.storage; this.env = env; }

  async fetch(req) {
    const { hash, fireAt, seq } = await req.json();
    const a = (await this.s.get('a')) || { seq: 0, fireAt: 0 };
    // app antigo nao manda seq: vale a ordem de chegada
    const n = Number(seq) > 0 ? Number(seq) : Math.max(Date.now(), a.seq + 1);
    const novo = n > a.seq;
    if (novo) {
      const vale = fireAt > Date.now() - TARDE_MS ? fireAt : 0;
      await this.s.put('a', { seq: n, fireAt: vale, hash, tent: 0 });
      if (vale) await this.s.setAlarm(Math.max(vale, Date.now())); else await this.s.deleteAlarm();
    }
    const sub = fireAt ? !!(await this.env.KV.get(`sub:${hash}`)) : undefined;
    return Response.json({ v: 3, novo, willFireAt: novo ? fireAt : a.fireAt, assinatura: sub });
  }

  async alarm() {
    const a = await this.s.get('a');
    if (!a || !a.fireAt) return;
    if (Date.now() < a.fireAt - 500) { await this.s.setAlarm(a.fireAt); return; }
    const tarde = Date.now() - a.fireAt > TARDE_MS;
    const sub = tarde ? null : await this.env.KV.get(`sub:${a.hash}`, 'json');   // antes de apagar: se falhar, a plataforma repete o alarme e o aviso ainda sai
    if ((await this.s.get('a')).seq !== a.seq) return;   // durante a leitura chegou outro descanso ou um cancelamento
    await this.s.put('a', { ...a, fireAt: 0 });   // apaga antes de enviar: repeticao do alarme nao vira segundo aviso
    if (!sub) return;
    try { await sendPushOne(this.env, sub); }
    catch (e) {
      console.error('push falhou:', e.message);
      if (e.status === 404 || e.status === 410) { await this.env.KV.delete(`sub:${a.hash}`); return; }
      const agora = await this.s.get('a');
      if (agora.seq !== a.seq || a.tent >= 3) return;   // ja existe outro descanso
      await this.s.put('a', { ...a, tent: a.tent + 1 });
      await this.s.setAlarm(Date.now() + 2000);
    }
  }
}
