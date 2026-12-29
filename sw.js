/* Concha do app Falcon — service worker (modo offline, 2026-09-26)
   Guarda no aparelho a PÁGINA e o que ela precisa para abrir sem rede:
   os arquivos locais de script e estilo, a biblioteca do Supabase e as
   fontes. Regras:
   · página: REDE PRIMEIRO (4 s). A cópia só entra quando a rede falha ou
     demora — atualizações continuam chegando normalmente, sem versão presa;
     se a página da rede chega depois e é outra, a tela mostra "Versão nova";
   · scripts e estilos locais e bibliotecas do CDN: cópia primeiro, renova em
     2º plano (os locais têm ?v=, então versão nova = URL nova = rede);
   · imagens do conteúdo já vistas: cópia primeiro, com teto de entradas
     (pedidas como a página pede, sem tentar CORS: sem erro no console);
   · Supabase (dados, login, funções, realtime), vídeos e o resto: NUNCA
     passam por aqui — seguem direto pela rede, e a Rede do app cuida deles. */
'use strict';
const VERSAO = 'concha-v4';   // v4: /simuladododia (o simulado do dia) também passa direto pela rede; apaga cópias gravadas antes disso (29/12/2026)
                              // v2: cópias opacas nunca respondem a pedidos CORS (bug do supabase-js vindo do admin)
const C_CONCHA = VERSAO + ':concha';     // página + arquivos locais
const C_LIBS = VERSAO + ':libs';         // bibliotecas e fontes do CDN
const C_IMG = VERSAO + ':imagens';       // imagens do conteúdo já vistas
const IMG_TETO = 120;   // resposta opaca conta ~7 MB na cota do Chrome: teto baixo
const PRAZO_PAGINA_MS = 4000;
const RAIZ = new URL('./', self.location.href);   // pasta do sw.js = raiz do app
const LIB_BOOT = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.js';
const CDN_HOSTS = ['cdn.jsdelivr.net', 'cdnjs.cloudflare.com', 'unpkg.com', 'fonts.googleapis.com', 'fonts.gstatic.com'];

function naRaiz(u){ return u.origin === self.location.origin && u.href.indexOf(RAIZ.href) === 0; }
function ehApi(u){ return /supabase\.(co|in)$/.test(u.hostname) && !/^\/storage\/v1\/object\/public\//.test(u.pathname); }
function comPrazo(p, ms){
  return Promise.race([p, new Promise(function(_, rej){ setTimeout(function(){ rej(new Error('prazo')); }, ms); })]);
}
// Resposta guardada nunca sai com a marca de redirecionamento (uma navegação recusaria).
function limpa(resp){
  if(!resp || !resp.redirected) return resp;
  return new Response(resp.body, { status: resp.status, statusText: resp.statusText, headers: resp.headers });
}
// Arquivos locais de script/estilo que a página carrega (e a lib de boot).
function arquivosDaPagina(html){
  const out = new Set(); const re = /(?:src|href)="([^"]+\.(?:js|css)(?:\?[^"]*)?)"/g; let m;
  while((m = re.exec(html))){
    let u; try{ u = new URL(m[1], RAIZ); }catch(_){ continue; }
    if(naRaiz(u) || u.href === LIB_BOOT) out.add(u.href);
  }
  return Array.from(out);
}
// Páginas que não são o app e chegam por um endereço SEM ".html" (reescritas do firebase.json): cada uma guarda a sua
// própria cópia. Sem isto, abrir /aovivo gravaria a página da plateia no lugar da página do app (e, sem rede, o
// endereço /aovivo abriria o app). 08/12/2026.
const PAGINAS_PROPRIAS = [/^aovivo(\/|$)/, /^evento(\/|$)/];   // /evento/<nome>: a página do evento, 28/12/2026
// Páginas públicas de fora do app que este service worker NÃO toca: vão sempre direto pela rede, sem cópia.
// Sem isto, /simulado/<tema>/ era guardado como a página do app e, com a rede lenta, quem tem conta via a tela
// inicial da Falcon no lugar do simulado (e o app, sem rede, abria o simulado). 28/12/2026.
const FORA_DO_APP = [/^simulado(\/|$)/, /^simuladododia(\/|$)/];   // /simuladododia: o simulado do dia, 29/12/2026
function foraDoApp(u){
  if(u.origin !== self.location.origin || u.pathname.indexOf(RAIZ.pathname) !== 0) return false;
  const rel = u.pathname.slice(RAIZ.pathname.length);
  return FORA_DO_APP.some(function(re){ return re.test(rel); });
}
function chaveDaPagina(u){
  const rel = u.origin === self.location.origin && u.pathname.indexOf(RAIZ.pathname) === 0 ? u.pathname.slice(RAIZ.pathname.length) : null;
  if(rel !== null && PAGINAS_PROPRIAS.some(function(re){ return re.test(rel); })) return u.origin + RAIZ.pathname + rel.split('/')[0];
  return (/\.html$/i.test(u.pathname) && !/\/index\.html$/i.test(u.pathname)) ? (u.origin + u.pathname) : RAIZ.href;
}

self.addEventListener('install', function(ev){
  ev.waitUntil((async function(){
    const concha = await caches.open(C_CONCHA), libs = await caches.open(C_LIBS);
    const r = await fetch(new Request(RAIZ.href, { cache: 'no-cache', credentials: 'same-origin' }));
    if(!r.ok) throw new Error('página ' + r.status);
    const html = await r.clone().text();
    await concha.put(RAIZ.href, limpa(r));
    await Promise.all(arquivosDaPagina(html).map(async function(u){
      try{
        const resp = await fetch(new Request(u, { cache: 'no-cache', mode: 'cors', credentials: 'same-origin' }));
        if(resp.ok) await (u === LIB_BOOT ? libs : concha).put(u, resp);
      }catch(_){ /* fica de fora da concha; entra na 1ª vez que for usado */ }
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', function(ev){
  ev.waitUntil((async function(){
    const nomes = await caches.keys();
    await Promise.all(nomes.filter(function(n){ return n.indexOf(VERSAO + ':') !== 0; }).map(function(n){ return caches.delete(n); }));
    await self.clients.claim();
  })());
});

// Página: rede primeiro; cópia só quando a rede falha ou passa do prazo.
async function pagina(ev, u){
  const req = ev.request, chave = chaveDaPagina(u);
  const concha = await caches.open(C_CONCHA);
  const rede = fetch(req).then(async function(resp){
    if(resp && resp.ok && resp.type !== 'opaqueredirect'){
      const copia = resp.clone();
      ev.waitUntil((async function(){
        await concha.put(chave, copia.clone());
        if(chave === RAIZ.href){   // versão nova da página: arquivos locais que ela não usa mais saem
          const usados = new Set(arquivosDaPagina(await copia.text()));
          const chaves = await concha.keys();
          await Promise.all(chaves.filter(function(k){ const ku = new URL(k.url); return naRaiz(ku) && /\.(js|css)(\?|$)/.test(ku.pathname + ku.search) && !usados.has(k.url); }).map(function(k){ return concha.delete(k); }));
        }
      })().catch(function(){}));
    }
    return resp;
  });
  try{
    const resp = await comPrazo(rede, PRAZO_PAGINA_MS);
    if(resp && (resp.ok || resp.type === 'opaqueredirect')) return resp;
    return limpa(await concha.match(chave, { ignoreVary: true })) || resp;   // 404/5xx: cópia, se houver
  }catch(_){
    const copia = await concha.match(chave, { ignoreVary: true });
    if(copia){
      // A cópia saiu porque a rede passou do prazo. Se a página da rede chegar depois e for
      // DIFERENTE da cópia (versão nova publicada), a tela é avisada: "Versão nova · Atualizar"
      // (escolha do dono, 20/11/2026: aviso, nunca recarregar sozinho no meio do estudo).
      const textoCopia = copia.clone().text();
      const cliente = ev.resultingClientId || ev.clientId;
      ev.waitUntil(rede.then(async function(resp){
        if(!resp || !resp.ok || resp.type === 'opaqueredirect' || !cliente) return;
        const textos = await Promise.all([resp.clone().text(), textoCopia]);
        if(textos[0] !== textos[1]) await avisarVersaoNova(cliente);
      }).catch(function(){}));                                              // a rede pode ainda chegar e renovar a cópia
      return limpa(copia);
    }
    ev.waitUntil(rede.catch(function(){}));
    throw _;                                                                // sem cópia: o navegador mostra o erro dele
  }
}
// A aba nova pode ainda estar nascendo quando a rede chega: procura por até 20 s.
async function avisarVersaoNova(id){
  for(let i = 0; i < 40; i++){
    const c = await self.clients.get(id);
    if(c){ c.postMessage({ tipo: 'falcon-versao-nova' }); return; }
    await new Promise(function(r){ setTimeout(r, 500); });
  }
}

// Cópia primeiro, renovação em 2º plano (scripts, estilos, libs, fontes).
// ARMADILHA (2026-09-27): a mesma URL pode ser pedida em modo CORS (a página, com
// crossorigin) e em modo no-cors (admin, libs sob demanda). Uma resposta OPACA
// (no-cors) guardada na mesma chave NÃO serve a um pedido CORS: o navegador a
// recusa, o script não carrega e o app abre sem Supabase. Regras: uma resposta
// opaca nunca substitui uma completa já guardada, e nunca responde a pedido CORS.
async function copiaPrimeiro(ev, nome){
  const req = ev.request, cache = await caches.open(nome);
  let copia = await cache.match(req, { ignoreVary: true });
  if(copia && copia.type === 'opaque' && req.mode === 'cors') copia = null;
  const rede = fetch(req).then(async function(resp){
    if(!resp) return resp;
    if(resp.ok) cache.put(req, resp.clone()).catch(function(){});
    else if(resp.type === 'opaque'){
      const atual = await cache.match(req, { ignoreVary: true });
      if(!atual || atual.type === 'opaque') cache.put(req, resp.clone()).catch(function(){});
    }
    return resp;
  });
  if(copia){ ev.waitUntil(rede.catch(function(){})); return copia; }
  return rede;
}

// Imagens do conteúdo: cópia primeiro. O pedido vai como a página pediu (no-cors):
// resposta opaca também é guardada — por isso o teto é baixo.
function imagemGuardavel(u){
  if(naRaiz(u)) return !/\/landing\//.test(u.pathname);
  return u.protocol === 'https:';
}
async function aparar(cache){
  const chaves = await cache.keys();
  if(chaves.length <= IMG_TETO) return;
  await Promise.all(chaves.slice(0, chaves.length - IMG_TETO).map(function(k){ return cache.delete(k); }));
}
async function imagem(ev){
  const req = ev.request, cache = await caches.open(C_IMG);
  const copia = await cache.match(req, { ignoreVary: true });
  if(copia) return copia;
  const resp = await fetch(req);
  if(resp && (resp.ok || resp.type === 'opaque')) ev.waitUntil(cache.put(req, resp.clone()).then(function(){ return aparar(cache); }).catch(function(){}));
  return resp;
}

self.addEventListener('fetch', function(ev){
  const req = ev.request;
  if(req.method !== 'GET' || req.headers.has('range')) return;
  let u; try{ u = new URL(req.url); }catch(_){ return; }
  if(u.protocol !== 'http:' && u.protocol !== 'https:') return;
  if(ehApi(u)) return;                                             // dados, login, funções, realtime: rede direta
  if(foraDoApp(u)) return;                                         // simulados: rede direta, nunca a concha do app
  if(req.mode === 'navigate'){ ev.respondWith(pagina(ev, u)); return; }
  const dest = req.destination;
  if(naRaiz(u) && /\.(js|css)(\?|$)/.test(u.pathname + u.search)){ ev.respondWith(copiaPrimeiro(ev, C_CONCHA)); return; }
  if(CDN_HOSTS.indexOf(u.hostname) >= 0 && (dest === 'script' || dest === 'style' || dest === 'font' || dest === '')){ ev.respondWith(copiaPrimeiro(ev, C_LIBS)); return; }
  if(dest === 'image' && imagemGuardavel(u)){ ev.respondWith(imagem(ev)); return; }
});

/* Avisos no celular e no computador (web push, SQL 145). O servidor manda
   { titulo, texto, link, tag }; o toque abre (ou traz para frente) a Falcon no link. */
self.addEventListener('push', function(ev){
  let d = {};
  try{ d = ev.data ? ev.data.json() : {}; }catch(_){ d = { texto: ev.data ? ev.data.text() : '' }; }
  ev.waitUntil(self.registration.showNotification(d.titulo || 'Falcon', {
    body: d.texto || '',
    tag: d.tag || undefined,
    data: { link: d.link || './' }
  }));
});
self.addEventListener('notificationclick', function(ev){
  ev.notification.close();
  const alvo = new URL((ev.notification.data && ev.notification.data.link) || './', RAIZ).href;
  ev.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function(lista){
    const pagina = alvo.split('#')[0];
    for(const c of lista){
      if(c.url.split('#')[0] === pagina && 'focus' in c){
        return c.focus().then(function(cc){ return (cc && 'navigate' in cc) ? cc.navigate(alvo) : cc; });
      }
    }
    return self.clients.openWindow(alvo);
  }));
});
