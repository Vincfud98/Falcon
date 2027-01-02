/* ═══════════ PÁGINA DE COMBINAÇÕES (01/01/2027, maquete aprovada pelo dono em 31/12) ═══════════
   As palavras que andam juntas em Espanhol, Francês e Inglês: #/combinacoes (entrada), #/combinacoes/<palavra> e
   #/combinacoes/prova-<língua>-<ano>. Quem carrega é a CombinacoesPorta (index.html), só para quem abre a página.
   Dados: aluno.combinacoes(), que traz só as palavras da entrada, aluno.combinacao(id), aluno.combinacoes_busca(q) e
   aluno.combinacoes_letra(língua, letra) (SQL 272 e 273). Classes com prefixo cmb- (combinacoes.css). */
window.CombinacoesTela = (() => {
'use strict';
const LING = { es: 'Espanhol', fr: 'Francês', en: 'Inglês' }, SIG = { es: 'ES', fr: 'FR', en: 'EN' }, ORD = ['es', 'fr', 'en'];
const GRU = { v: 'Verbos', a: 'Adjetivos', d: 'Advérbios', p: 'Preposições e complementos', x: 'Expressões' }, SEC = Object.keys(GRU);
const ICO = { ok: '<path d="M20 6L9 17l-5-5"/>', qs: '<circle cx="12" cy="12" r="10"/><path d="M12 7v6M12 16.5v.01"/>', no: '<circle cx="12" cy="12" r="10"/><path d="M15 9l-6 6M9 9l6 6"/>' };
const DIZ = { ok: 'Certo', qs: 'Quase', no: 'Errado' };

const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fold = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’`´]/g, "'").toLowerCase().replace(/œ/g, 'oe');
const num = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const marca = s => esc(s).replace(/\[([^\]]+)\]/g, '<b>$1</b>');
const limpa = s => String(s).replace(/[’`´]/g, "'").replace(/[.,;:!?]+$/, '').replace(/\s+/g, ' ').trim().toLowerCase().replace(/œ/g, 'oe'); // o teclado brasileiro não tem œ

// inglês: a grafia americana e a britânica valem igual no treino (center e centre, favor e favour, organize e organise)
const NAO_IZE = /^(re|un|dis)?(exerc|inc|exc|circumc|conc|prec|dev|rev|superv|telev|improv|adv|pr|ar|upr|sunr|pra|ra|fundra|appra|appr|repr|surpr|enterpr|compr|compet|comprom|prom|prem|dem|disgu|gu|no|po|cru|bru|advert|expert|treat|merchand|parad|franch|enfranch|desp|chast|anyw|likew|otherw|w|l|v)ise$/;
const grafia = s => s.split(' ').map(w => {
  w = w.replace(/^(arm|behavi|clam|col|endeav|fav|flav|glam|harb|hon|hum|lab|neighb|od|rig|rum|sav|splend|val|vap|vig)our/, '$1or')
    .replace(/^(calib|cent|epicent|fib|lit|lust|manoeuv|met|kilomet|sab|somb|spect|theat)re(s?)$/, '$1er$2')
    .replace(/^(analy|paraly|cataly)s(e|es|ed|ing)$/, '$1z$2')
    .replace(/^(def|off|pret)ence/, '$1ense').replace(/^licence/, 'license').replace(/^practis/, 'practic')
    .replace(/^(catal|dial|anal|monol)ogue/, '$1og')
    .replace(/^(cancel|channel|counsel|equal|fuel|label|level|marshal|model|quarrel|rival|signal|total|travel|tunnel|unravel)l(ed|ing|ers?|ors?)$/, '$1$2')
    .replace(/^(fulfil|enrol|instal|distil|instil)(s?|ments?)$/, '$1l$2').replace(/^(skil|wil)ful/, '$1lful')
    .replace(/^(acknowledg|judg|age)e(ments?|ing)$/, '$1$2').replace(/^ageing$/, 'aging')
    .replace(/^programme(s?)$/, 'program$1').replace(/^manoeuv/, 'maneuv').replace(/^sceptic/, 'skeptic').replace(/^plough/, 'plow').replace(/^grey/, 'gray').replace(/^cheque/, 'check').replace(/^tyre/, 'tire')
    .replace(/^(learn|spel|burn|dream|lean)t$/, (m, r) => r + (r === 'spel' ? 'led' : 'ed')).replace(/^(toward|afterward|backward|forward)s$/, '$1');
  const z = /^(.{3,})is(e|es|ed|ing|ers?|ations?|ational)$/.exec(w);
  return z && !NAO_IZE.test(z[1] + 'ise') ? z[1] + 'iz' + z[2] : w;
}).join(' ');

// o destaque vai para o que se escolhe (verbo, adjetivo, preposição), e não para o substantivo, que já é o título
const LEVE = /^(un|une|una|unos|unas|el|la|los|las|le|les|des|de|del|du|an?|the|to|\+|algo|alguien|quelqu'un|quelque|chose|something|someone|somebody|one's|son|ses|sa|su|sus|do|infinitivo|infinitif|infinitive|verbo|verbe|verb|sustantivo|nom|noun|subjuntivo|subjonctif)$/;
function comb(c, f){
  const alvo = fold([f.t, f.pl, f.sin].join(' ')).split(/[,\s]+/).filter(Boolean);   // palavra por palavra: há título de duas ("status quo") e plural duplo ("veto, vetos")
  return c.split(' ').map(p => {
    const k = fold(p.replace(/^[dl]['’]/, '').replace(/[(),]/g, ''));
    return alvo.includes(k) || LEVE.test(k) ? esc(p) : '<b>' + esc(p) + '</b>';
  }).join(' ');
}
// corta o contexto em palavra inteira, para caber na coluna
function esqd(s, n){ s = s.trim(); if(s.length <= n) return s; s = s.slice(-n); return '… ' + s.slice(s.indexOf(' ') + 1); }
function dirt(s, n){ s = s.trim(); if(s.length <= n) return s; s = s.slice(0, n); return s.slice(0, s.lastIndexOf(' ')) + ' …'; }
function emLinha(L, e, d){
  return '<div class="cmb-kw">' + L.map(k => {
    const cola = /^[,.;:)]/.test(k[2]);
    return '<div><span><bdi>' + esc(esqd(k[0], e)) + '</bdi></span> <span class="cmb-kw-m">' + esc(k[1]) + (cola ? esc(k[2].charAt(0)) : '') + '</span> <span>' + esc(dirt(cola ? k[2].slice(1) : k[2], d)) + '</span></div>';
  }).join('') + '</div>';
}

/* pacote = { palavras, total, temas, textos }; ctx = o que a página precisa do app: ficha(id), busca(q), letra(l, letra), flashcards(ficha, itens),
   caderno(ficha, itens), caminho(html) */
function cria(pacote, ctx){
  const casa = document.createElement('div'); casa.className = 'cmb-viva';
  const P = pacote.palavras.map(p => ({ id: p[0], l: p[1], t: p[2], pl: p[3], pt: p[4], ideia: p[5], c: p[6] }));
  const POR = new Map(P.map(p => [p.id, p])), TEXTOS = pacote.textos || [];
  const fichas = new Map();
  const est = { tela: '', l: 'es', f: null, tx: null, ab: {}, ordem: 'depois', todas: false, modo: 'escrever', sec: '', tr: {}, pop: -1, janela: null, letra: '' };
  let pedido = 0;

  const par = (f, l) => f.par && f.par[l];   // a mesma palavra na outra língua, quando há
  const link = id => '#/combinacoes/' + encodeURIComponent(id);
  const idTexto = t => 'prova-' + t.l + '-' + t.ano;

  /* ── a faixa do alto ── */
  function faixa(busca){
    return '<div class="cmb-faixa"><div class="cmb-tabs" role="tablist" aria-label="Língua">' + ORD.map(l =>
      '<button type="button" role="tab" class="cmb-tab' + (l === est.l ? ' is-on' : '') + '" aria-selected="' + (l === est.l) + '" data-l="' + l + '">' + LING[l] + '</button>').join('') + '</div>' +
      (busca ? '<div class="cmb-busca"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg><input data-busca type="search" autocomplete="off" placeholder="Busque em português ou na língua" aria-label="Buscar combinação"><div class="cmb-res" data-res></div></div>' : '') + '</div>';
  }

  /* ── a página da palavra ── */
  function linha(f, g, i, k, max){
    const ch = g + k, ab = !!est.ab[ch], det = !!i.m, tag = det ? 'button' : 'div';
    const txt = '<span class="cmb-lin-c" lang="' + f.l + '">' + comb(i.c, f) + '</span><span class="cmb-lin-p">' + esc(i.pt) + '</span>';
    let h = '<div data-lin="' + ch + '" class="cmb-lin' + (ab ? ' is-ab' : '') + '"><' + tag + ' class="cmb-lin-b"' + (det ? ' type="button" data-ab="' + ch + '" aria-expanded="' + ab + '"' : '') + '>' +
      (g === 'v' ? txt + (i.n ? '<span class="cmb-bar" aria-hidden="true"><span style="width:' + Math.max(3, Math.round(100 * i.n / max)) + '%"></span></span>' : '<span></span>') : '<span>' + txt + '</span>') +
      '<span class="cmb-n">' + (i.n ? num(i.n) : '') + '</span></' + tag + '>';
    if(ab) h += '<div class="cmb-det"><div class="cmb-ex"><p class="cmb-ex-o" lang="' + f.l + '">' + marca(i.m) + '</p><p class="cmb-ex-t">' + esc(i.expt) + '<span class="cmb-ex-f">' + (i.fonte === 'Falcon' ? 'Frase nossa' : esc(i.fonte)) + '</span></p></div>' +
      (i.k && i.k.length ? '<p class="cmb-mais">Outras frases dos documentos</p><div lang="' + f.l + '">' + emLinha(i.k, 32, 38) + '</div>' : '') + '</div>';
    return h + '</div>';
  }
  function secao(f, g){
    const L = f[g]; if(!L || !L.length) return '';
    const max = Math.max(1, ...L.map(i => i.n || 0));
    return '<section class="cmb-sec"><h2 class="cmb-subh">' + GRU[g] + '</h2><div class="' + (g === 'v' ? '' : 'cmb-dupla') + '">' + L.map((i, k) => linha(f, g, i, k, max)).join('') + '</div></section>';
  }
  function atencao(f){
    const a = f.aten; if(!a) return '';
    return '<div class="cmb-card cmb-aten"><h3>Atenção</h3><dl><dt>Em português</dt><dd>' + esc(a.br) + '</dd><dt>Errado</dt><dd class="cmb-err" lang="' + f.l + '">' + esc(a.err) + '</dd><dt>Use</dt><dd class="cmb-ok" lang="' + f.l + '">' + esc(a.ok) + '</dd></dl><p>' + esc(a.tx) + '</p></div>';
  }
  function tres(f){
    if(!f.tres || !f.tres.length) return '';
    return '<div class="cmb-card"><h3>' + (f.tres[0].slice(1).every(Boolean) ? 'Nas três línguas' : 'Em outra língua') + '</h3><div class="cmb-tres">' + f.tres.map(r =>
      '<div><p class="cmb-tres-p">' + esc(r[0]) + '</p><div class="cmb-tres-l">' + ORD.map((l, i) => {
        const o = par(f, l), tx = esc(r[i + 1]); if(!tx) return '';
        return '<span>' + SIG[l] + '</span>' + (o ? '<a lang="' + l + '" class="' + (l === f.l ? 'is-aq' : '') + '" href="' + link(o) + '">' + tx + '</a>' : '<span lang="' + l + '">' + tx + '</span>');
      }).join('') + '</div></div>').join('') + '</div></div>';
  }
  function prova(f){
    if(!f.prova || !f.prova.length) return '';
    return '<div class="cmb-card"><h3>Em textos do CACD</h3><div class="cmb-prova">' + f.prova.map(p => {
      const parte = p[1].charAt(0).toUpperCase() + p[1].slice(1);
      return '<p lang="' + f.l + '">' + marca(p[2]) + '<small lang="pt-BR">' + esc(parte) + ', ' + p[0] + '</small></p>';
    }).join('') + '</div></div>';
  }

  /* ── treinar: sempre a combinação inteira ──
     f.esc = [{ g: seção, a: antes, d: depois, t: frase em português, n: trecho pedido, r: [respostas], c: combinação da lista, e: explicação }]
     f.tr  = [{ g: seção, q: pergunta, o: [opções], c: índice da certa, e: explicação }] */
  const PEQ = /^(un|una|unos|unas|el|la|los|las|su|sus|une|des|de|le|les|leur|leurs|ses|son|sa|an?|the|its|their|al|au|aux)$/;
  const PREP = /^(a|al|au|aux|de|del|du|des|en|con|por|para|sobre|entre|hacia|contra|sin|sur|dans|pour|par|avec|vers|envers|sous|sans|chez|to|on|of|in|for|with|at|by|from|into|about|over|between|against|towards?|under)$/;
  const pals = s => fold(limpa(s)).replace(/\b[ldn]'/g, '').split(' ').filter(Boolean);
  // uma letra a mais, a menos ou trocada, numa palavra comprida
  function perto(a, b){
    if(a === b || Math.abs(a.length - b.length) > 1 || Math.min(a.length, b.length) < 4) return false;
    let i = 0; while(a[i] === b[i]) i++;
    return a.slice(i + 1) === b.slice(i + 1) || a.slice(i) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i) || (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2));
  }
  function julga(f, x, dito){
    const d = limpa(dito), R = x.r.map(limpa), de = (k, tx) => ({ k: k, tx: tx });
    if(R.includes(d)) return de('ok', '');
    if(f.l === 'en' && R.some(r => grafia(r) === grafia(d))) return de('ok', '');
    if(R.some(r => fold(r) === fold(d))) return de('qs', 'Confira o acento.');
    const nome = [f.t, f.pl].map(fold), troca = p => nome.includes(p) ? '#' : p;
    const miolo = s => pals(s).filter(p => !PEQ.test(p)).map(troca).join(' '), seco = s => pals(s).filter(p => !PEQ.test(p) && !PREP.test(p)).map(troca).join(' ');
    if(R.some(r => miolo(r) === miolo(d))) return de('qs', 'A combinação está certa. Confira as palavras pequenas (artigo, preposição) e o plural.');
    const D = pals(dito), cheias = L => L.filter(p => !PEQ.test(p)), igual = (p, r) => p === r || perto(p, r) || (nome.includes(p) && nome.includes(r));
    const torta = R.map(r => cheias(pals(r))).filter(r => r.length === cheias(D).length && r.every((q, i) => igual(cheias(D)[i], q))).map(r => cheias(D).filter((p, i) => p !== r[i]))[0];
    if(torta) return de('qs', 'Confira a forma de “' + torta.join('” e “') + '”.');
    if(x.c && miolo(x.c) === miolo(d)) return de('qs', x.g === 'v' || x.g === 'd' ? 'A combinação é essa. Falta a forma do verbo que a frase pede.' : 'A combinação é essa. Falta a forma que a frase pede.');
    if(R.some(r => pals(r).slice().sort().join(' ') === D.slice().sort().join(' '))) return de('qs', 'As palavras são essas. A ordem é outra.');
    const outra = SEC.flatMap(g => f[g] || []).find(i => i.c !== x.c && miolo(i.c) === miolo(d));
    if(outra) return de('qs', 'Também é uma combinação usual: ' + outra.c + ' (' + outra.pt + '). Aqui a frase pede outra.');
    if(d && R.some(r => (' ' + fold(r) + ' ').includes(' ' + fold(d) + ' '))) return de('qs', 'Faltou uma parte. Escreva a combinação inteira.');
    if(d && R.some(r => seco(r) && seco(r) === seco(d))) return de('no', 'A preposição é outra.');
    return de('no', '');
  }
  // a caixa de resposta: verde, amarela ou vermelha (alert do saas-components)
  function caixa(k, aviso, meio, explica){
    return '<div class="cmb-fb is-' + k + '" role="status"><svg viewBox="0 0 24 24" aria-hidden="true">' + ICO[k] + '</svg><div><p class="cmb-fb-t">' + DIZ[k] + '</p>' +
      (aviso ? '<p class="cmb-fb-a">' + esc(aviso) + '</p>' : '') + meio + (explica ? '<p class="cmb-fb-e">' + explica + '</p>' : '') + '</div></div>';
  }
  // em que ponto do treino o aluno está, em cada palavra, jeito e seção
  const lista = f => (est.modo === 'escolher' ? f.tr : f.esc).filter(x => !est.sec || x.g === est.sec);
  function ponto(f){ const k = [f.id, est.modo, est.sec].join('|'); return est.tr[k] || (est.tr[k] = { n: 0, dito: null, certas: 0 }); }
  const conta = (e, x, n) => '<p class="cmb-tr-n"><b>' + GRU[x.g] + '</b>' + (e.n + 1) + ' de ' + n + '</p>';
  const passa = (e, n) => '<button type="button" class="cmb-btn cmb-btn-p" data-prox>' + (e.n + 1 < n ? 'Próxima' : 'Ver o resultado') + '</button>';
  function escrever(f, e, x, n){
    const v = e.dito == null ? null : julga(f, x, e.dito), cola = !x.d || /^[,.;:)]/.test(x.d), L = ' lang="' + f.l + '"', certa = v && v.k === 'ok' ? e.dito.trim().replace(/[.,;:!?]+$/, '') : x.r[0];
    let h = conta(e, x, n) + '<p class="cmb-tr-pt">' + esc(x.t).replace(esc(x.n), m => '<b>' + m + '</b>') + '</p>' +
      '<p class="cmb-tr-q"' + L + '>' + esc(x.a) + ' <u' + (v ? ' class="is-v"' : '') + '>' + (v ? esc(certa) : '&nbsp;') + '</u>' + (cola ? '' : ' ') + esc(x.d) + '</p>';
    if(!v) return h + '<form class="cmb-tr-f" data-form><input data-esc type="text"' + L + ' autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Escreva a combinação inteira" aria-label="Escreva a combinação inteira"><button type="submit" class="cmb-btn cmb-btn-p">Conferir</button><button type="button" class="cmb-btn" data-dica>Dica</button></form>' +
      (e.dica ? '<p class="cmb-tr-d"' + L + '>' + esc(x.r[0].split(' ').map(p => p.charAt(0) + '…').join(' ')) + '</p>' : '');
    const cs = pals(x.r[0]), resto = x.r.filter(r => limpa(r) !== limpa(certa)), ok = v.k === 'ok';
    const risca = e.dito.trim().split(/\s+/).map(p => pals(p).every(q => cs.includes(q)) ? esc(p) : '<s>' + esc(p) + '</s>').join(' ');
    return h + caixa(v.k, v.tx, ok ? '' : '<dl class="cmb-tr-c"><dt>Você</dt><dd' + L + '>' + risca + '</dd><dt>Certo</dt><dd' + L + '><b>' + esc(x.r[0]) + '</b></dd></dl>',
      esc(x.e || '') + (resto.length ? (x.e ? ' ' : '') + 'Também ' + (resto.length > 1 ? 'valem' : 'vale') + (resto.length > 4 ? ', entre outras' : '') + ': ' + resto.slice(0, 4).map(r => '<span' + L + '>' + esc(r) + '</span>').join('; ') + '.' : '')) +
      '<div class="cmb-acoes">' + (ok ? '' : '<button type="button" class="cmb-btn" data-denovo>Escrever de novo</button>') + passa(e, n) + '</div>';
  }
  function escolher(f, e, x, n){
    const r = e.dito, feito = r != null;
    return conta(e, x, n) + '<p class="cmb-tr-q">' + esc(x.q) + '</p><div class="cmb-tr-o">' + x.o.map((o, i) =>
      '<button type="button" lang="' + f.l + '" class="' + (!feito ? '' : i === x.c ? 'is-certa' : i === r ? 'is-errada' : '') + '" data-tr="' + i + '"' + (feito ? ' disabled' : '') + '>' + esc(o) + '</button>').join('') + '</div>' +
      (feito ? caixa(r === x.c ? 'ok' : 'no', '', '', esc(x.e)) + '<div class="cmb-acoes">' + passa(e, n) + '</div>' : '');
  }
  function treino(f){
    const modos = [['escrever', 'Escrever', f.esc], ['escolher', 'Escolher', f.tr]].filter(m => m[2].length); if(!modos.length) return '';
    if(!modos.some(m => m[0] === est.modo)){ est.modo = modos[0][0]; est.sec = ''; }
    const T = lista(f), e = ponto(f), x = T[e.n], tem = SEC.filter(g => (est.modo === 'escolher' ? f.tr : f.esc).some(i => i.g === g));
    const grupo = (rot, attr, L, vale) => '<div class="cmb-ordem" role="group" aria-label="' + rot + '">' + L.map(m => '<button type="button" ' + attr + '="' + m[0] + '" class="' + (vale === m[0] ? 'is-on' : '') + '" aria-pressed="' + (vale === m[0]) + '">' + m[1] + '</button>').join('') + '</div>';
    return '<section class="cmb-sec cmb-tr"><h2 class="cmb-subh">Treinar</h2><div class="cmb-tr-m">' + (modos.length > 1 ? grupo('Jeito de treinar', 'data-modo', modos, est.modo) : '') +
      (tem.length > 1 ? grupo('Seção', 'data-sec', [['', 'Tudo']].concat(tem.map(g => [g, g === 'p' ? 'Preposições' : GRU[g]])), est.sec) : '') + '</div>' +
      (x ? (est.modo === 'escolher' ? escolher : escrever)(f, e, x, T.length) :
        '<div class="cmb-tr-fim"><p><b>' + e.certas + ' de ' + T.length + '</b> na primeira tentativa.</p><button type="button" class="cmb-btn" data-rec>Recomeçar</button></div>') + '</section>';
  }

  function frases(f){
    const L = (f.conc || []).slice(); if(L.length < 3) return '';
    const k = x => est.ordem === 'depois' ? fold(x[2].replace(/^[\s,.;:()]+/, '')) : fold(x[0].trim().split(/\s+/).reverse().join(' '));
    L.sort((a, b) => k(a) < k(b) ? -1 : 1);
    const v = est.todas ? L : L.filter((_, i) => i % Math.ceil(L.length / 12) === 0);
    return '<section class="cmb-conc"><h2 class="cmb-subh">Frases reais com ' + esc(f.t) + '</h2><div class="cmb-ordem"><span>Em ordem alfabética pela palavra que vem</span>' + ['antes', 'depois'].map(o =>
      '<button type="button" data-ord="' + o + '" class="' + (est.ordem === o ? 'is-on' : '') + '" aria-pressed="' + (est.ordem === o) + '">' + o + '</button>').join('') + '</div><div lang="' + f.l + '">' + emLinha(v, 58, 70) + '</div>' +
      (L.length > v.length || est.todas ? '<div class="cmb-acoes"><button type="button" class="cmb-btn" data-todas>' + (est.todas ? 'Mostrar menos' : 'Mostrar as ' + L.length + ' frases') + '</button></div>' : '') + '</section>';
  }
  const FONTE = '<p class="cmb-fonte">Os números dizem quantas vezes a combinação aparece numa amostra de documentos da ONU, debates do Parlamento Europeu, notícias do Global Voices, artigos de opinião do News Commentary, palestras do TED e artigos da Wikipédia. Ajudam a comparar as linhas da mesma lista; número baixo não quer dizer que a combinação seja rara. Linha sem número: a combinação não foi contada nessa amostra. As frases reais são da ONU e do Parlamento Europeu, pela coleção OPUS (Tiedemann, 2012). Traduções nossas.</p>';
  function palavra(f){
    const lado = atencao(f) + tres(f) + prova(f);
    return '<div class="cmb">' + faixa(true) + '<header><span class="cmb-olho">Combinações de ' + LING[f.l] + '</span><h1 class="cmb-tit" lang="' + f.l + '">' + esc(f.t) + '</h1><p class="cmb-sub"><b>' + esc(f.pt) + '</b>, ' + esc(f.cl) +
      (f.pl ? '. Plural: <i lang="' + f.l + '">' + esc(f.pl) + '</i>' : '') + (f.sin ? '. Também: <i lang="' + f.l + '">' + esc(f.sin) + '</i>' : '') + '.</p><div class="cmb-acoes"><button type="button" class="cmb-btn" data-guarda="flash">Criar flashcards</button><button type="button" class="cmb-btn" data-guarda="cad">Guardar no Caderno</button></div></header>' +
      '<div class="cmb-grade' + (lado ? '' : ' cmb-grade-1') + '"><div>' + SEC.map(g => secao(f, g)).join('') + treino(f) + '</div>' + (lado ? '<aside class="cmb-lado">' + lado + '</aside>' : '') + '</div>' + frases(f) + FONTE + '</div>';
  }

  /* ── a entrada ── */
  // as palavras de uma letra vêm do servidor e ficam guardadas: undefined = ainda não pedida, null = pedida, 'erro'
  const letras = {};
  function listaLetra(){
    if(!est.letra) return '';
    const L = letras[est.l + est.letra];
    if(L === 'erro') return '<p class="cmb-todas-n">Não consegui abrir esta letra. Confira a internet e toque nela de novo.</p>';
    if(!L) return '<p class="cmb-todas-n">Abrindo…</p>';
    return L.length ? L.map(p => '<a lang="' + est.l + '" href="' + link(p[0]) + '">' + esc(p[1]) + '<small lang="pt-BR">' + esc(p[2]) + '</small></a>').join('') : '<p class="cmb-todas-n">Nenhuma palavra com esta letra.</p>';
  }
  function pedeLetra(){
    const k = est.l + est.letra; if(!ctx.letra || !est.letra || letras[k] !== undefined) return;
    letras[k] = null;
    ctx.letra(est.l, est.letra).then(r => { letras[k] = r || 'erro'; }, e => { console.warn('[combinações] letra', e && e.message); letras[k] = 'erro'; }).then(() => {
      const c = casa.querySelector('[data-lista]'); if(c && est.l + est.letra === k) c.innerHTML = listaLetra();
    });
  }
  function entrada(){
    const li = ORD.indexOf(est.l), T = TEXTOS.filter(t => t.l === est.l);
    return '<div class="cmb"><div class="cmb-ent"><span class="cmb-olho">Idiomas</span><h1 class="cmb-tit">Combinações</h1><p class="cmb-sub">Quais verbos, adjetivos e preposições acompanham cada substantivo em Espanhol, Francês e Inglês, com frases de documentos reais.</p></div>' + faixa(true) +
      '<div class="cmb-temas">' + pacote.temas.map(t => '<section class="cmb-tema"><h3>' + esc(t[0]) + '</h3>' + t[1].map(ids => { const p = POR.get(ids[li]); return p ? '<a lang="' + p.l + '" href="' + link(p.id) + '">' + esc(p.t) + '</a>' : ''; }).join('') + '</section>').join('') + '</div>' +
      (ctx.letra ? '<section class="cmb-todas"><h2 class="cmb-subh">Todas as palavras, por letra</h2><p class="cmb-todas-n">' + num((pacote.total || {})[est.l] || 0) + ' palavras em ' + LING[est.l].toLowerCase() + '.</p><div class="cmb-letras" role="group" aria-label="Letra">' + 'abcdefghijklmnopqrstuvwxyz'.split('').map(a => '<button type="button" data-letra="' + a + '" aria-pressed="' + (est.letra === a) + '" class="' + (est.letra === a ? 'is-on' : '') + '">' + a + '</button>').join('') + '</div><div class="cmb-lista" data-lista>' + listaLetra() + '</div></section>' : '') +
      (T.length ? '<section class="cmb-provas"><h2 class="cmb-subh">Textos do CACD com as combinações marcadas</h2><div class="cmb-provas-l">' + T.map(t => '<a href="' + link(idTexto(t)) + '"><b>' + t.ano + '</b><span>' + t.m.length + ' combinações</span></a>').join('') + '</div></section>' : '') + FONTE + '</div>';
  }

  /* ── um texto de prova ── */
  function texto(T){
    const usado = new Set();
    const ps = T.ps.map((p, n) => {
      let h = esc(p);
      T.m.forEach((m, i) => {
        if(m[4] !== n || usado.has(i)) return;
        const a = esc(m[0]), onde = h.indexOf(a); if(onde < 0) return;
        usado.add(i);
        h = h.slice(0, onde) + '<span role="button" tabindex="0" data-pop="' + i + '" class="cmb-tx-c' + (est.pop === i ? ' is-on' : '') + '" aria-expanded="' + (est.pop === i) + '">' + a + '</span>' + h.slice(onde + a.length);
      });
      return '<p>' + h + '</p>';
    }).join('');
    return '<div class="cmb">' + faixa(false) + '<header><span class="cmb-olho">CACD ' + T.ano + '</span><h1 class="cmb-tit cmb-tit-m">' + esc(T.parte.charAt(0).toUpperCase() + T.parte.slice(1)) + '</h1><p class="cmb-sub">As combinações que têm página estão sublinhadas.</p></header><div class="cmb-tx" data-tx lang="' + T.l + '">' + ps + '<div data-pophost lang="pt-BR"></div></div></div>';
  }
  function popup(){
    const host = casa.querySelector('[data-pophost]'); if(!host) return;
    if(est.pop < 0){ host.innerHTML = ''; return; }
    const m = est.tx.m[est.pop], p = POR.get(m[1]), i = p && p.c.find(x => x[0] === m[2] && x[1] === m[3]); if(!i) return;
    host.innerHTML = '<div class="cmb-pop" role="dialog" aria-label="Combinação"><div class="cmb-pop-c" lang="' + p.l + '">' + esc(i[1]) + '</div><div class="cmb-pop-p">' + esc(i[2]) + '</div><a class="cmb-btn" href="' + link(p.id) + '">Abrir ' + esc(p.t) + '</a></div>';
    const b = casa.querySelector('[data-pop="' + est.pop + '"]'), rs = b.getClientRects(), r = rs[rs.length - 1], q = casa.querySelector('[data-tx]').getBoundingClientRect(), d = host.firstChild;
    d.style.top = (r.bottom - q.top + 10) + 'px';
    d.style.left = Math.max(0, Math.min(r.left - q.left, q.width - d.offsetWidth)) + 'px';
  }

  /* ── a janela de guardar: flashcards ou Caderno ── */
  function itens(f){ return SEC.flatMap(g => (f[g] || []).map((i, k) => ({ g: g, ch: g + k, c: i.c, pt: i.pt, m: i.m, expt: i.expt }))); }
  function janela(){
    const velha = casa.querySelector('.cmb-jan'); if(velha) velha.remove();
    const j = est.janela; if(!j) return;
    const f = est.f, L = itens(f), flash = j.que === 'flash', n = j.sel.size;
    const el = document.createElement('div'); el.className = 'cmb-jan';
    el.innerHTML = '<div class="cmb-jan-fundo" data-fecha></div><div class="cmb-jan-c" role="dialog" aria-modal="true" aria-label="' + (flash ? 'Criar flashcards' : 'Guardar no Caderno') + '"><header><h2>' + (flash ? 'Criar flashcards' : 'Guardar no Caderno') + '</h2><p>' +
      (flash ? 'Na frente, o português; no verso, a combinação e a frase. Os cards ficam no caderno Combinações e entram na revisão.' : 'As combinações marcadas vão para o caderno Combinações, com a tradução e a frase.') + '</p></header>' +
      (j.fim ? '<p class="cmb-jan-fim" role="status">' + esc(j.fim) + (j.doc ? ' <a href="#/cadernos?doc=' + encodeURIComponent(j.doc) + '">Abrir o caderno</a>' : '') + '</p>' :
        '<div class="cmb-jan-l">' + SEC.map(g => { const G = L.filter(i => i.g === g); return G.length ? '<p>' + GRU[g] + '</p>' + G.map(i => '<label><input type="checkbox" data-marca="' + i.ch + '"' + (j.sel.has(i.ch) ? ' checked' : '') + '><span lang="' + f.l + '">' + esc(i.c) + '</span><small>' + esc(i.pt) + '</small></label>').join('') : ''; }).join('') + '</div>') +
      '<footer>' + (j.fim ? '<button type="button" class="cmb-btn cmb-btn-p" data-fecha>Fechar</button>' : '<button type="button" class="cmb-btn" data-fecha>Cancelar</button><button type="button" class="cmb-btn cmb-btn-p" data-vai' + (n && !j.indo ? '' : ' disabled') + '>' + (j.indo ? 'Guardando…' : flash ? 'Criar ' + n + (n === 1 ? ' card' : ' cards') : 'Guardar ' + n) + '</button>') + '</footer>' +
      (j.erro ? '<p class="cmb-jan-erro" role="alert">' + esc(j.erro) + '</p>' : '') + '</div>';
    casa.append(el);
  }
  async function guarda(){
    const j = est.janela, f = est.f; if(!j || j.indo || !j.sel.size) return;
    j.indo = true; j.erro = ''; janela();
    const L = itens(f).filter(i => j.sel.has(i.ch));
    let r; try{ r = await ctx[j.que === 'flash' ? 'flashcards' : 'caderno'](f, L); }catch(e){ console.warn('[combinações] guardar', e); r = { erro: 'Não consegui guardar agora. Confira a internet e tente de novo.' }; }
    if(est.janela !== j) return;
    j.indo = false;
    if(r.erro) j.erro = r.erro; else { j.fim = r.texto; j.doc = r.doc; }
    janela(); foca('.cmb-jan [data-fecha].cmb-btn');
  }

  /* ── desenhar e navegar ── */
  function desenha(){
    const y = window.scrollY;
    casa.innerHTML = est.tela === 'palavra' ? palavra(est.f) : est.tela === 'texto' ? texto(est.tx) : entrada();
    popup(); janela(); if(est.tela === 'entrada') pedeLetra();
    window.scrollTo(0, y);
  }
  const foca = s => { const n = casa.querySelector(s); if(n) n.focus({ preventScroll: true }); };
  function poe(tela, muda){ Object.assign(est, { tela: tela, pop: -1, janela: null, ab: {}, todas: false }, muda); desenha(); window.scrollTo({ top: 0, behavior: 'instant' }); ctx.caminho(tela === 'palavra' ? est.f.t : tela === 'texto' ? 'CACD ' + est.tx.ano : ''); }
  // o endereço manda na tela; a página nova só entra quando está pronta
  async function vai(alvo){
    const meu = ++pedido; alvo = alvo || '';
    const t = TEXTOS.find(x => idTexto(x) === alvo); if(t){ poe('texto', { tx: t, l: t.l }); return; }
    if(!/^(es|fr|en)-./.test(alvo)){ poe('entrada'); return; }
    let f = fichas.get(alvo), falhou = false;
    if(!f){
      try{ f = await ctx.ficha(alvo); }catch(e){ falhou = true; console.warn('[combinações]', e && e.message); }
      if(meu !== pedido) return;
      if(!f && !falhou){ poe('entrada', { l: alvo.slice(0, 2) }); return; }   // palavra que não existe
      if(!f){ casa.innerHTML = '<div class="empty"><div class="empty-title">Não consegui abrir esta palavra</div><p>Confira a internet e <a href="#/combinacoes">volte para as Combinações</a>.</p></div>'; return; }
      fichas.set(alvo, f);
    }
    poe('palavra', { f: f, l: f.l, sec: '' });
  }

  /* ── a busca: em português ou em qualquer uma das três línguas ── */
  let ditado = '', relogio = 0;   // o que está escrito agora: resposta atrasada não entra
  function busca(q){
    const res = casa.querySelector('[data-res]'), f = fold(q).trim(); ditado = f; clearTimeout(relogio); if(!res) return;
    if(f.length < 2){ res.innerHTML = ''; return; }
    relogio = setTimeout(async () => {
      let L = null; try{ L = await ctx.busca(q.trim()); }catch(e){ console.warn('[combinações] busca', e && e.message); }
      const onde = casa.querySelector('[data-res]'); if(!onde || ditado !== f) return;
      if(!L){ onde.innerHTML = '<div class="cmb-res-n">Não consegui buscar agora. Confira a internet.</div>'; return; }
      // a língua da página primeiro; até 5 de cada uma
      const V = ORD.slice().sort((a, b) => (a === est.l ? 0 : 1) - (b === est.l ? 0 : 1)).flatMap(l => L.filter(x => x[1] === l));
      onde.innerHTML = V.length ? V.map(x => '<a href="' + link(x[0]) + '"' + (x[4] ? ' data-abre="' + esc(x[4]) + '"' : '') + '><span class="cmb-res-l">' + SIG[x[1]] + '</span><span class="cmb-res-c" lang="' + x[1] + '">' + esc(x[2]) + '</span><span class="cmb-res-p">' + esc(x[3]) + '</span></a>').join('') :
        '<div class="cmb-res-n">Nada com “' + esc(q) + '”.</div>';
    }, 180);
  }
  const fechaBusca = () => { ditado = ''; clearTimeout(relogio); const r = casa.querySelector('[data-res]'); if(r) r.innerHTML = ''; };

  casa.addEventListener('submit', e => {
    if(!e.target.matches('[data-form]')) return; e.preventDefault();
    const v = casa.querySelector('[data-esc]').value, x = ponto(est.f); if(!v.trim()) return;
    x.dito = v; if(!x.seg && julga(est.f, lista(est.f)[x.n], v).k === 'ok') x.certas++;
    desenha(); foca('[data-prox]');
  });
  casa.addEventListener('input', e => { if(e.target.matches('[data-busca]')) busca(e.target.value); });
  casa.addEventListener('change', e => {
    const c = e.target.getAttribute && e.target.getAttribute('data-marca'); if(!c || !est.janela) return;
    if(e.target.checked) est.janela.sel.add(c); else est.janela.sel.delete(c);
    const n = est.janela.sel.size, b = casa.querySelector('[data-vai]'); b.disabled = !n;
    b.textContent = est.janela.que === 'flash' ? 'Criar ' + n + (n === 1 ? ' card' : ' cards') : 'Guardar ' + n;
  });
  casa.addEventListener('keydown', e => { if((e.key === 'Enter' || e.key === ' ') && e.target.matches('[data-pop]')){ e.preventDefault(); e.target.click(); } });
  casa.addEventListener('click', e => {
    const em = s => e.target.closest(s); let t;
    if(em('[data-fecha]')){ est.janela = null; janela(); return; }
    if(em('[data-vai]')){ guarda(); return; }
    if(em('.cmb-jan')) return;
    if((t = em('[data-abre]'))){ const k = t.getAttribute('data-abre'), id = decodeURIComponent(t.getAttribute('href').split('/').pop()); abrir = { id: id, k: k }; if(est.tela === 'palavra' && est.f.id === id){ e.preventDefault(); fechaBusca(); mostraLinha(); } return; }
    if((t = em('[data-l]'))){
      const l = t.getAttribute('data-l');
      if(est.tela === 'palavra'){ const o = par(est.f, l); if(!o) est.l = l; location.hash = o ? link(o) : '#/combinacoes'; }
      else if(est.tela === 'texto'){ est.l = l; if(l !== est.tx.l){ const o = TEXTOS.find(x => x.l === l); location.hash = o ? link(idTexto(o)) : '#/combinacoes'; } }
      else { est.l = l; desenha(); foca('[data-l="' + l + '"]'); }
      return;
    }
    if((t = em('[data-letra]'))){ const a = t.getAttribute('data-letra'); const k = est.l + a; if(letras[k] === 'erro') letras[k] = undefined; est.letra = est.letra === a && letras[k] !== undefined ? '' : a; desenha(); foca('[data-letra="' + a + '"]'); return; }
    if((t = em('[data-ab]'))){ const k = t.getAttribute('data-ab'); est.ab[k] = !est.ab[k]; desenha(); foca('[data-ab="' + k + '"]'); return; }
    if((t = em('[data-tr]'))){ const x = ponto(est.f); x.dito = +t.getAttribute('data-tr'); if(x.dito === lista(est.f)[x.n].c) x.certas++; desenha(); foca('[data-prox]'); return; }
    if((t = em('[data-modo]'))){ est.modo = t.getAttribute('data-modo'); if(!lista(est.f).length) est.sec = ''; desenha(); foca('[data-modo="' + est.modo + '"]'); return; }
    if((t = em('[data-sec]'))){ est.sec = t.getAttribute('data-sec'); desenha(); foca('[data-sec="' + est.sec + '"]'); return; }
    if(em('[data-dica]')){ const g = casa.querySelector('[data-esc]').value; ponto(est.f).dica = true; desenha(); casa.querySelector('[data-esc]').value = g; foca('[data-esc]'); return; }
    if(em('[data-prox]')){ const x = ponto(est.f); Object.assign(x, { n: x.n + 1, dito: null, dica: false, seg: false }); desenha(); foca('[data-esc],[data-tr],[data-rec]'); return; }
    if(em('[data-denovo]')){ Object.assign(ponto(est.f), { dito: null, seg: true }); desenha(); foca('[data-esc]'); return; }
    if(em('[data-rec]')){ Object.assign(ponto(est.f), { n: 0, dito: null, certas: 0, dica: false, seg: false }); desenha(); foca('[data-esc],[data-tr]'); return; }
    if((t = em('[data-ord]'))){ est.ordem = t.getAttribute('data-ord'); desenha(); foca('[data-ord="' + est.ordem + '"]'); return; }
    if(em('[data-todas]')){ est.todas = !est.todas; desenha(); foca('[data-todas]'); return; }
    if((t = em('[data-guarda]'))){ const que = t.getAttribute('data-guarda'); est.janela = { que: que, sel: new Set(itens(est.f).filter(i => i.g === 'v').map(i => i.ch)) }; janela(); foca('.cmb-jan input'); return; }
    if((t = em('[data-pop]'))){ const i = +t.getAttribute('data-pop'); est.pop = est.pop === i ? -1 : i; desenha(); foca('[data-pop="' + i + '"]'); return; }
    if(est.pop >= 0 && !em('.cmb-pop')){ est.pop = -1; desenha(); return; }
    if(!em('.cmb-busca')) fechaBusca();
  });
  // a linha escolhida na busca abre já com a frase
  let abrir = null;
  function mostraLinha(){
    if(!abrir || !est.f || est.f.id !== abrir.id) return;
    const k = abrir.k; abrir = null;
    const i = (est.f[k.charAt(0)] || [])[+k.slice(1)]; if(!i) return;
    if(i.m) est.ab[k] = true;
    desenha();
    const b = casa.querySelector('[data-lin="' + k + '"]'); if(b) b.scrollIntoView({ block: 'center' });
  }
  const tecla = e => { if(e.key !== 'Escape' || !casa.isConnected) return; if(est.janela){ est.janela = null; janela(); } else if(est.pop >= 0){ est.pop = -1; desenha(); } else fechaBusca(); };
  const fora = e => { if(casa.isConnected && !casa.contains(e.target)) fechaBusca(); };
  document.addEventListener('keydown', tecla); document.addEventListener('click', fora); window.addEventListener('resize', popup);

  return {
    casa: casa,
    vai: alvo => vai(alvo).then(mostraLinha),
    nome: () => est.tela === 'palavra' ? est.f.t : est.tela === 'texto' ? 'CACD ' + est.tx.ano : '',
    fim: () => { document.removeEventListener('keydown', tecla); document.removeEventListener('click', fora); window.removeEventListener('resize', popup); }
  };
}
return { cria: cria };
})();
