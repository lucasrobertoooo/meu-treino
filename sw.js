/* Service Worker — Treino ABCD
   Estratégia:
   - app shell (index, manifest, ícones): cache-first com refresh em background
   - fotos dos exercícios (img/): cache-first, persistente (sobrevive a updates)
*/
/* Os dois apps moram na MESMA origem (lucasrobertoooo.github.io) e dividem a lista de caches. Com
   nomes iguais, atualizar um apagava o offline do outro: por isso o prefixo. */
const SHELL = 'meutreino-shell-v73';
const PHOTOS = 'meutreino-fotos-v2';
const ANTIGOS = ['treino-shell-v71'];   // só os deste app
const MINHAS = /free-exercise-db\/|\/meu-treino\/img\//;   // endereços das fotos deste app

const SHELL_FILES = [
  './',
  'index.html',
  'manifest.json',
  'icon-192.png',
  'icon-512.png',
  'apple-touch-icon.png',
];

self.addEventListener('install', e => {
  e.waitUntil(
    /* addAll e ATOMICO: um unico 404 rejeita o install inteiro, o SW novo nunca ativa e o
       usuario fica preso na versao antiga sem nenhum sinal. Agora cada arquivo falha sozinho
       — o que existe entra no cache e a atualizacao acontece de qualquer forma. */
    caches.open(SHELL)
      .then(c => Promise.all(SHELL_FILES.map(f => f === 'index.html'
        ? c.add(new Request(f, {cache: 'reload'}))   // sem a página não há app offline: falhou, a versão nova não entra e a antiga continua
        : c.add(new Request(f, {cache: 'reload'})).catch(() => null))))   // 'reload': sem isso o cache HTTP do GitHub (10 min) guardava a página VELHA na versão nova
      .then(() => self.skipWaiting())
  );
});

/* As fotos já guardadas mudam de lugar sem baixar de novo: do cache antigo, que era dos dois apps, para o
   deste app, e do ramo main do banco de fotos para o commit fixo do PHOTO_BASE. Só mexe no que é deste app. */
const FOTOS_FIXO = 'a304abf2afcf2d2e89db658431f2a1ae52b5ebf1';
async function mudarFotos(){
  const novo = await caches.open(PHOTOS);
  for (const nome of ['treino-photos-v1', PHOTOS]) {
    if (!(await caches.has(nome))) continue;
    const c = await caches.open(nome);
    for (const r of await c.keys()) {
      const minha = MINHAS.test(r.url), u = r.url.replace('/free-exercise-db/main/', '/free-exercise-db/' + FOTOS_FIXO + '/');
      if (!minha || (nome === PHOTOS && u === r.url)) continue;
      const res = await c.match(r); if (res && !(await novo.match(u))) await novo.put(u, res);
      await c.delete(r);
    }
    if (nome !== PHOTOS && !(await c.keys()).length) await caches.delete(nome);
  }
}

self.addEventListener('activate', e => {
  e.waitUntil(
    mudarFotos().catch(() => null).then(() => caches.keys()).then(keys => Promise.all(
      keys.filter(k => ANTIGOS.includes(k) || (k.startsWith('meutreino-') && k !== SHELL && k !== PHOTOS)).map(k => caches.delete(k))
    )).then(() => self.clients.claim())
  );
});

// Push event — recebe notificação remota do Worker

/* ASSINATURA-2026-09-14 · trocar de aparelho, reinstalar o PWA ou limpar dados do site INVALIDA a
   assinatura de push. Sem este handler ela só morria em silêncio: o Worker seguia mandando pro
   endereço velho e nada chegava. Aqui a gente reassina na hora e deixa a nova num cache; a página
   empurra pro Worker na primeira abertura (o token do Worker vive lá, não aqui). */
self.addEventListener('pushsubscriptionchange', e => {
  e.waitUntil((async () => {
    try{
      const antiga = e.oldSubscription || await self.registration.pushManager.getSubscription();
      const chave = antiga && antiga.options && antiga.options.applicationServerKey;
      if (!chave) return;   // sem a chave do servidor não dá pra reassinar aqui
      const nova = await self.registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: chave });
      const c = await caches.open('push-pendente');
      await c.put('/nova-assinatura', new Response(JSON.stringify(nova), { headers: { 'Content-Type': 'application/json' } }));
      const cls = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      cls.forEach(cl => { try{ cl.postMessage({ tipo: 'assinatura-nova' }); }catch(err){} });
    }catch(err){ /* a página tenta de novo no boot */ }
  })());
});

self.addEventListener('push', e => {
  let data = { title: 'Descanso terminado', body: 'Próxima série!' };
  try {
    if (e.data) data = e.data.json();
  } catch (err) {
    try { data.body = e.data.text(); } catch (err2) {}
  }
  e.waitUntil((async () => {
    /* O iPhone não troca notificação de mesma tag, empilha (WebKit 258922): fecha a velha antes.
       Com limite de tempo, porque push sem notificação faz o iOS cortar a permissão. */
    try {
      const velhas = await Promise.race([self.registration.getNotifications(), new Promise(r => setTimeout(() => r([]), 500))]);
      velhas.forEach(n => { if (!n.tag || n.tag.startsWith('meutreino-push')) n.close(); });
    } catch (err) {}
    return self.registration.showNotification(data.title || 'Descanso terminado', {
      body: data.body || 'Próxima série!',
      icon: 'icon-192.png',
      badge: 'icon-192.png',
      tag: 'meutreino-push-' + Date.now(),   // única: repetida, o iPhone empilha e some da lista de getNotifications()
      renotify: true,
    });
  })());
});

// Notification click — abre/foca o app
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of all) {
      if (c.url.includes('/meu-treino/') && 'focus' in c) return c.focus();   // escopo exato: 'meu-treino' tambem casava com 'meu-treino-ela'
    }
    if (self.clients.openWindow) return self.clients.openWindow('./');
  })());
});

const LIMITE_REDE = 4000;
const ehRaiz = u => u.pathname.endsWith('/') || u.pathname.endsWith('/index.html');

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);

  /* Fotos locais de exercicio (img/) vao pro cache PERSISTENTE, nao pro SHELL.
     Motivo: o activate apaga o SHELL inteiro a cada bump de versao, e as fotos locais
     (2,8 MB no app dela, 35 arquivos) eram re-baixadas depois de toda publicacao — na
     academia com sinal ruim, apareciam quebradas. O cache PHOTOS sobrevive aos updates,
     que sempre foi a intencao declarada no topo deste arquivo. */
  const fotoDeFora = url.hostname === 'raw.githubusercontent.com' && url.pathname.includes('free-exercise-db');
  if (fotoDeFora || (url.origin === location.origin && /\/img\//.test(url.pathname))) {
    e.respondWith(
      caches.open(PHOTOS).then(c =>
        c.match(req).then(hit => hit || fetch(req).then(res => {
          if (res.ok) c.put(req, res.clone());
          return res;
        }).catch(() => hit || Response.error()))
      )
    );
    return;
  }

  /* PÁGINA (index / navegação) → REDE PRIMEIRO, com 4 s de limite, e cópia guardada só sem
     sinal. Era cache-first: a primeira abertura depois de publicar sempre mostrava a versão
     velha, e no iPhone um PWA que "volta" da memória nem recarrega — ela ficou dias sem
     receber o plano novo (15/11/2026). Ícones e manifest seguem cache-first abaixo. */
  const ehPagina = req.mode === 'navigate' || url.pathname.endsWith('/') || url.pathname.endsWith('.html');
  if (url.origin === location.origin && ehPagina && !url.search.includes('ping=')) {
    /* Só vale a página INTEIRA e com 200. Sinal ruim entrega o cabeçalho e trava no meio: a resposta
       "chegava", ganhava do limite e a tela ficava em branco com a cópia boa guardada. */
    const aberta = caches.open(SHELL);
    const copia = () => aberta.then(async c => (await c.match(req)) || (await c.match('./')) || (await c.match('index.html')));
    const rede = fetch(req, {cache: 'no-store'}).then(async res => {
      if (res.type === 'opaqueredirect') return res;
      const corpo = await res.blob();
      const inteira = new Response(corpo, {status: res.status, statusText: res.statusText, headers: res.headers});
      if (res.ok) { try { const c = await aberta; await c.put(ehRaiz(url) ? './' : url.pathname, inteira.clone()); } catch (err) {} }   // armazenamento cheio não pode derrubar a página que chegou
      return inteira;
    });
    e.waitUntil(rede.catch(() => {}));   // chegou depois do limite: ainda assim atualiza a cópia
    // tocou em "Atualizar" agora há pouco (?r=hora): espera mais, a pessoa quer a versão nova
    const pediu = Date.now() - (+url.searchParams.get('r') || 0) < 60000;
    const limite = new Promise(r => setTimeout(r, pediu ? 7000 : LIMITE_REDE));
    e.respondWith((async () => {
      const r = await Promise.race([rede.catch(() => null), limite]);
      if (r && (r.ok || r.type === 'opaqueredirect')) return r;
      return (await copia()) || r || rede;   // erro do servidor (5xx, 404) também cai na cópia
    })());
    return;
  }

  // mesma origem → cache-first com refresh em background
  if (url.origin === location.origin) {
    e.respondWith(
      caches.open(SHELL).then(c =>
        c.match(req).then(hit => {
          /* Nao cacheia a URL com carimbo que o proprio "Atualizar agora" cria (?r=...):
             cada atualizacao deixava uma entrada nova no SHELL que nunca era podada. */
          // nem o ?r= do "Atualizar agora" nem o ?ping= da checagem de versão: virariam entradas eternas no SHELL
          const cacheavel = !url.search.includes('r=') && !url.search.includes('ping=');
          const net = fetch(req).then(res => {
            if (res.ok && cacheavel) c.put(req, res.clone());
            return res;
          }).catch(() => hit);
          return hit || net;
        })
      )
    );
  }
});
