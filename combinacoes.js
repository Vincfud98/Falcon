/* ═══════════ PÁGINA DE COMBINAÇÕES (01/01/2027, maquete aprovada pelo dono em 31/12) ═══════════
   As palavras que andam juntas em Espanhol, Francês e Inglês: #/combinacoes (entrada), #/combinacoes/<palavra> e
   #/combinacoes/prova-<língua>-<ano>. Quem carrega é a CombinacoesPorta (index.html), só para quem abre a página.
   Dados: aluno.combinacoes() e aluno.combinacao(id) (SQL 272). Classes com prefixo cmb- (combinacoes.css). */
window.CombinacoesTela = (() => {
'use strict';
const LING = { es: 'Espanhol', fr: 'Francês', en: 'Inglês' }, SIG = { es: 'ES', fr: 'FR', en: 'EN' }, ORD = ['es', 'fr', 'en'];
const GRU = { v: 'Verbos', a: 'Adjetivos', p: 'Preposições e complementos', x: 'Expressões' };

const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fold = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’`´]/g, "'").toLowerCase();
const num = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const marca = s => esc(s).replace(/\[([^\]]+)\]/g, '<b>$1</b>');
const limpa = s => String(s).replace(/[’`´]/g, "'").replace(/[.,;:!?]+$/, '').replace(/\s+/g, ' ').trim().toLowerCase();

// o destaque vai para o que se escolhe (verbo, adjetivo, preposição), e não para o substantivo, que já é o título
const LEVE = /^(un|une|una|unos|unas|el|la|los|las|le|les|des|de|del|du|an?|the|to|\+|algo|alguien|quelqu'un|quelque|chose|something|someone|somebody|one's|son|ses|sa|su|sus|do|infinitivo|infinitif|infinitive|verbo|verbe|verb|sustantivo|nom|noun|subjuntivo|subjonctif)$/;
function comb(c, f){
  const alvo = [f.t, f.pl].concat(String(f.sin || '').split(',')).map(s => fold(s).trim()).filter(Boolean);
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

/* pacote = { palavras, temas, textos }; ctx = o que a página precisa do app: ficha(id), flashcards(ficha, itens),
   caderno(ficha, itens), caminho(html) */
function cria(pacote, ctx){
  const casa = document.createElement('div'); casa.className = 'cmb-viva';
  const P = pacote.palavras.map(p => ({ id: p[0], l: p[1], t: p[2], pl: p[3], pt: p[4], ideia: p[5], c: p[6] }));
  const POR = new Map(P.map(p => [p.id, p])), TEXTOS = pacote.textos || [];
  const fichas = new Map();
  const est = { tela: '', l: 'es', f: null, tx: null, ab: {}, ordem: 'depois', todas: false, modo: 'escrever', es: {}, tr: {}, pop: -1, janela: null };
  let pedido = 0;

  const par = (ideia, l) => P.find(p => p.ideia === ideia && p.l === l);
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
    let h = '<div class="cmb-lin' + (ab ? ' is-ab' : '') + '"><' + tag + ' class="cmb-lin-b"' + (det ? ' type="button" data-ab="' + ch + '" aria-expanded="' + ab + '"' : '') + '>' +
      (g === 'v' ? txt + '<span class="cmb-bar" aria-hidden="true">' + (i.n ? '<span style="width:' + Math.max(3, Math.round(100 * i.n / max)) + '%"></span>' : '') + '</span>' : '<span>' + txt + '</span>') +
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
    return '<div class="cmb-card"><h3>Nas três línguas</h3><div class="cmb-tres">' + f.tres.map(r =>
      '<div><p class="cmb-tres-p">' + esc(r[0]) + '</p><div class="cmb-tres-l">' + ORD.map((l, i) => {
        const o = par(f.ideia, l), tx = esc(r[i + 1]);
        return '<span>' + SIG[l] + '</span>' + (o ? '<a lang="' + l + '" class="' + (l === f.l ? 'is-aq' : '') + '" href="' + link(o.id) + '">' + tx + '</a>' : '<span lang="' + l + '">' + tx + '</span>');
      }).join('') + '</div></div>').join('') + '</div></div>';
  }
  function prova(f){
    if(!f.prova || !f.prova.length) return '';
    return '<div class="cmb-card"><h3>Em textos do CACD</h3><div class="cmb-prova">' + f.prova.map(p => {
      const parte = p[1].charAt(0).toUpperCase() + p[1].slice(1);
      return '<p lang="' + f.l + '">' + marca(p[2]) + '<small lang="pt-BR">' + esc(parte) + ', ' + p[0] + '</small></p>';
    }).join('') + '</div></div>';
  }

  /* ── treinar: sempre a combinação inteira ── */
  const PEQ = /^(un|una|unos|unas|el|la|los|las|su|sus|une|des|de|le|les|leur|leurs|ses|son|sa|an?|the|its|their|al|au|aux)$/;
  function julga(f, x, dito){
    const d = limpa(dito), R = x.r.map(limpa);
    if(R.includes(d)) return { ok: true, tx: 'Certo.' };
    if(R.some(r => fold(r) === fold(d))) return { quase: true, tx: 'Quase: confira o acento.' };
    const nome = [f.t, f.pl].map(fold);
    const miolo = s => fold(s).replace(/\b[ld]'/g, '').split(' ').filter(p => p && !PEQ.test(p)).map(p => nome.includes(p) ? '#' : p).join(' ');
    if(R.some(r => miolo(r) === miolo(d))) return { quase: true, tx: 'Quase: a combinação está certa. Confira as palavras pequenas (artigo, preposição) e o plural.' };
    if(x.c && miolo(x.c) === miolo(d)) return { quase: true, tx: 'Quase: a combinação é essa. Falta a forma do verbo que a frase pede.' };
    const outra = f.v.find(i => i.c !== x.c && miolo(i.c) === miolo(d));
    if(outra) return { quase: true, tx: 'Também é uma combinação usual: ' + outra.c + ' (' + outra.pt + '). Aqui a frase pede outra forma ou outro sentido.' };
    if(R.some(r => d && fold(r).includes(fold(d)) && d.split(' ').length < r.split(' ').length)) return { quase: true, tx: 'Faltou uma parte: escreva a combinação inteira.' };
    return { tx: 'Ainda não.' };
  }
  function escrever(f){
    const e = est.es[f.id] || (est.es[f.id] = { n: 0, dito: null, ponto: 0 }), T = f.esc, L = ' lang="' + f.l + '"';
    if(e.n >= T.length) return '<p class="cmb-tr-fim"><b>' + e.ponto + ' de ' + T.length + '</b> na primeira tentativa.</p><div class="cmb-acoes"><button type="button" class="cmb-btn" data-rec>Recomeçar</button></div>';
    const x = T[e.n], v = e.dito == null ? null : julga(f, x, e.dito), cola = !x.d || /^[,.;:)]/.test(x.d);
    const pt = x.t ? esc(x.t).replace(esc(x.n), '<b>' + esc(x.n) + '</b>') : '<b>' + esc(x.pt) + '</b>';
    let h = '<p class="cmb-tr-n">' + (e.n + 1) + ' de ' + T.length + '</p><p class="cmb-tr-pt">' + pt + '</p>' +
      '<p class="cmb-tr-q"' + L + '>' + esc(x.a) + ' <u' + (v ? ' class="is-v"' : '') + '>' + (v ? esc(v.ok ? e.dito.trim().replace(/[.,;:!?]+$/, '') : x.r[0]) : '&nbsp;') + '</u>' + (cola ? '' : ' ') + esc(x.d) + '</p>';
    if(!v) return h + '<form class="cmb-tr-f" data-form><input data-esc type="text"' + L + ' autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Escreva a combinação inteira" aria-label="Escreva a combinação inteira"><button type="submit" class="cmb-btn cmb-btn-p">Conferir</button><button type="button" class="cmb-btn" data-dica>Dica</button></form>' +
      (e.dica ? '<p class="cmb-tr-d"' + L + '>' + esc(x.r[0].split(' ').map(p => p.charAt(0) + '…').join(' ')) + '</p>' : '');
    const cs = limpa(x.r[0]).split(' ').map(fold), resto = x.r.filter(r => limpa(r) !== limpa(v.ok ? e.dito : x.r[0]));
    return h + '<p class="cmb-tr-r"><b class="' + (v.ok ? 'is-ok' : v.quase ? 'is-qs' : 'is-no') + '">' + esc(v.tx) + '</b>' + (x.e ? ' ' + esc(x.e) : '') +
      (resto.length ? ' Também ' + (resto.length > 1 ? 'valem' : 'vale') + ': ' + resto.map(r => '<span' + L + '>' + esc(r) + '</span>').join('; ') + '.' : '') + '</p>' +
      (v.ok ? '' : '<dl class="cmb-tr-c"><dt>Você</dt><dd' + L + '>' + (e.dito.trim().split(/\s+/).map(p => cs.includes(fold(limpa(p))) ? esc(p) : '<s>' + esc(p) + '</s>').join(' ')) + '</dd><dt>Certo</dt><dd' + L + '><b>' + esc(x.r[0]) + '</b></dd></dl>') +
      '<div class="cmb-acoes">' + (v.ok ? '' : '<button type="button" class="cmb-btn" data-denovo>Escrever de novo</button>') + '<button type="button" class="cmb-btn cmb-btn-p" data-prox>' + (e.n + 1 < T.length ? 'Próxima' : 'Ver o resultado') + '</button></div>';
  }
  function escolher(f){
    const t = f.tr, r = est.tr[f.id];
    return '<p class="cmb-tr-q">' + esc(t[0]) + '</p><div class="cmb-tr-o">' + t[1].map((o, i) =>
      '<button type="button" lang="' + f.l + '" class="' + (r == null ? '' : i === t[2] ? 'is-certa' : i === r ? 'is-errada' : '') + '" data-tr="' + i + '"' + (r == null ? '' : ' disabled') + '>' + esc(o) + '</button>').join('') + '</div>' +
      (r == null ? '' : '<p class="cmb-tr-r"><b class="' + (r === t[2] ? 'is-ok' : 'is-no') + '">' + (r === t[2] ? 'Certo.' : 'Errado.') + '</b> ' + esc(t[3]) + '</p>');
  }
  function treino(f){
    return '<section class="cmb-sec"><h2 class="cmb-subh">Treinar</h2><div class="cmb-ordem cmb-tr-m" role="group" aria-label="Jeito de treinar">' + [['escrever', 'Escrever'], ['escolher', 'Escolher']].map(m =>
      '<button type="button" data-modo="' + m[0] + '" class="' + (est.modo === m[0] ? 'is-on' : '') + '" aria-pressed="' + (est.modo === m[0]) + '">' + m[1] + '</button>').join('') + '</div>' + (est.modo === 'escolher' ? escolher(f) : escrever(f)) + '</section>';
  }

  function frases(f){
    const L = f.conc.slice(); if(!L.length) return '';
    const k = x => est.ordem === 'depois' ? fold(x[2].replace(/^[\s,.;:()]+/, '')) : fold(x[0].trim().split(/\s+/).reverse().join(' '));
    L.sort((a, b) => k(a) < k(b) ? -1 : 1);
    const v = est.todas ? L : L.filter((_, i) => i % Math.ceil(L.length / 12) === 0);
    return '<section class="cmb-conc"><h2 class="cmb-subh">Frases reais com ' + esc(f.t) + '</h2><div class="cmb-ordem"><span>Em ordem alfabética pela palavra que vem</span>' + ['antes', 'depois'].map(o =>
      '<button type="button" data-ord="' + o + '" class="' + (est.ordem === o ? 'is-on' : '') + '" aria-pressed="' + (est.ordem === o) + '">' + o + '</button>').join('') + '</div><div lang="' + f.l + '">' + emLinha(v, 58, 70) + '</div>' +
      (L.length > v.length || est.todas ? '<div class="cmb-acoes"><button type="button" class="cmb-btn" data-todas>' + (est.todas ? 'Mostrar menos' : 'Mostrar as ' + L.length + ' frases') + '</button></div>' : '') + '</section>';
  }
  const FONTE = '<p class="cmb-fonte">Os números dizem quantas vezes a combinação aparece numa amostra de documentos da ONU, debates do Parlamento Europeu, notícias do Global Voices e artigos de opinião do News Commentary. Ajudam a comparar as linhas da mesma lista; número baixo não quer dizer que a combinação seja rara. Linha sem número: a combinação não foi contada nessa amostra. As frases reais são da ONU e do Parlamento Europeu, pela coleção OPUS (Tiedemann, 2012). Traduções nossas.</p>';
  function palavra(f){
    return '<div class="cmb">' + faixa(true) + '<header><span class="cmb-olho">Combinações de ' + LING[f.l] + '</span><h1 class="cmb-tit" lang="' + f.l + '">' + esc(f.t) + '</h1><p class="cmb-sub"><b>' + esc(f.pt) + '</b>, ' + esc(f.cl) +
      (f.pl ? '. Plural: <i lang="' + f.l + '">' + esc(f.pl) + '</i>' : '') + (f.sin ? '. Também: <i lang="' + f.l + '">' + esc(f.sin) + '</i>' : '') + '.</p><div class="cmb-acoes"><button type="button" class="cmb-btn" data-guarda="flash">Criar flashcards</button><button type="button" class="cmb-btn" data-guarda="cad">Guardar no Caderno</button></div></header>' +
      '<div class="cmb-grade"><div>' + ['v', 'a', 'p', 'x'].map(g => secao(f, g)).join('') + treino(f) + '</div><aside class="cmb-lado">' + atencao(f) + tres(f) + prova(f) + '</aside></div>' + frases(f) + FONTE + '</div>';
  }

  /* ── a entrada ── */
  function entrada(){
    const li = ORD.indexOf(est.l), T = TEXTOS.filter(t => t.l === est.l);
    return '<div class="cmb"><div class="cmb-ent"><span class="cmb-olho">Idiomas</span><h1 class="cmb-tit">Combinações</h1><p class="cmb-sub">Quais verbos, adjetivos e preposições acompanham cada substantivo em Espanhol, Francês e Inglês, com frases de documentos reais.</p></div>' + faixa(true) +
      '<div class="cmb-temas">' + pacote.temas.map(t => '<section class="cmb-tema"><h3>' + esc(t[0]) + '</h3>' + t[1].map(ids => { const p = POR.get(ids[li]); return p ? '<a lang="' + p.l + '" href="' + link(p.id) + '">' + esc(p.t) + '</a>' : ''; }).join('') + '</section>').join('') + '</div>' +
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
  function itens(f){ return ['v', 'a', 'p', 'x'].flatMap(g => (f[g] || []).map((i, k) => ({ g: g, ch: g + k, c: i.c, pt: i.pt, m: i.m, expt: i.expt }))); }
  function janela(){
    const velha = casa.querySelector('.cmb-jan'); if(velha) velha.remove();
    const j = est.janela; if(!j) return;
    const f = est.f, L = itens(f), flash = j.que === 'flash', n = j.sel.size;
    const el = document.createElement('div'); el.className = 'cmb-jan';
    el.innerHTML = '<div class="cmb-jan-fundo" data-fecha></div><div class="cmb-jan-c" role="dialog" aria-modal="true" aria-label="' + (flash ? 'Criar flashcards' : 'Guardar no Caderno') + '"><header><h2>' + (flash ? 'Criar flashcards' : 'Guardar no Caderno') + '</h2><p>' +
      (flash ? 'Na frente, o português; no verso, a combinação e a frase. Os cards ficam no caderno Combinações e entram na revisão.' : 'As combinações marcadas vão para o caderno Combinações, com a tradução e a frase.') + '</p></header>' +
      (j.fim ? '<p class="cmb-jan-fim" role="status">' + esc(j.fim) + (j.doc ? ' <a href="#/cadernos?doc=' + encodeURIComponent(j.doc) + '">Abrir o caderno</a>' : '') + '</p>' :
        '<div class="cmb-jan-l">' + ['v', 'a', 'p', 'x'].map(g => { const G = L.filter(i => i.g === g); return G.length ? '<p>' + GRU[g] + '</p>' + G.map(i => '<label><input type="checkbox" data-marca="' + i.ch + '"' + (j.sel.has(i.ch) ? ' checked' : '') + '><span lang="' + f.l + '">' + esc(i.c) + '</span><small>' + esc(i.pt) + '</small></label>').join('') : ''; }).join('') + '</div>') +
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
    popup(); janela();
    window.scrollTo(0, y);
  }
  const foca = s => { const n = casa.querySelector(s); if(n) n.focus({ preventScroll: true }); };
  function poe(tela, muda){ Object.assign(est, { tela: tela, pop: -1, janela: null, ab: {}, todas: false }, muda); desenha(); window.scrollTo(0, 0); ctx.caminho(tela === 'palavra' ? est.f.t : tela === 'texto' ? 'CACD ' + est.tx.ano : ''); }
  // o endereço manda na tela; a página nova só entra quando está pronta
  async function vai(alvo){
    const meu = ++pedido; alvo = alvo || '';
    const t = TEXTOS.find(x => idTexto(x) === alvo); if(t){ poe('texto', { tx: t, l: t.l }); return; }
    if(!POR.has(alvo)){ poe('entrada'); return; }
    let f = fichas.get(alvo);
    if(!f){
      try{ f = await ctx.ficha(alvo); }catch(e){ console.warn('[combinações]', e && e.message); }
      if(meu !== pedido) return;
      if(!f){ casa.innerHTML = '<div class="empty"><div class="empty-title">Não consegui abrir esta palavra</div><p>Confira a internet e <a href="#/combinacoes">volte para as Combinações</a>.</p></div>'; return; }
      fichas.set(alvo, f);
    }
    poe('palavra', { f: f, l: f.l });
  }

  /* ── a busca: em português ou em qualquer uma das três línguas ── */
  function busca(q){
    const res = casa.querySelector('[data-res]'), f = fold(q).trim(); if(!res) return;
    if(f.length < 2){ res.innerHTML = ''; return; }
    const ts = f.split(/\s+/), tem = s => { const t = ' ' + fold(s).replace(/['-]/g, ' '); return ts.every(x => t.includes(' ' + x)); }, L = [];
    P.forEach(p => {
      if(tem(p.t + ' ' + p.pl + ' ' + p.pt)) L.push({ p: p, c: p.t, pt: p.pt, n: 1e6 });
      p.c.forEach(i => { if(tem(i[1] + ' ' + i[2])) L.push({ p: p, c: i[1], pt: i[2], n: i[3] || 0, k: i[0] + p.c.filter(x => x[0] === i[0]).indexOf(i) }); });
    });
    L.sort((a, b) => (a.p.l === est.l ? 0 : 1) - (b.p.l === est.l ? 0 : 1) || b.n - a.n);
    const cont = {};   // as três línguas aparecem, e não só a mais frequente
    const V = L.filter(x => (cont[x.p.l] = (cont[x.p.l] || 0) + 1) <= 5);
    res.innerHTML = V.length ? V.map(x => '<a href="' + link(x.p.id) + '"' + (x.k ? ' data-abre="' + x.k + '"' : '') + '><span class="cmb-res-l">' + SIG[x.p.l] + '</span><span class="cmb-res-c" lang="' + x.p.l + '">' + esc(x.c) + '</span><span class="cmb-res-p">' + esc(x.pt) + '</span></a>').join('') :
      '<div class="cmb-res-n">Nada com “' + esc(q) + '”. Por enquanto, a página tem ' + (P.length / 3) + ' palavras em cada língua.</div>';
  }
  const fechaBusca = () => { const r = casa.querySelector('[data-res]'); if(r) r.innerHTML = ''; };

  casa.addEventListener('submit', e => {
    if(!e.target.matches('[data-form]')) return; e.preventDefault();
    const v = casa.querySelector('[data-esc]').value, x = est.es[est.f.id]; if(!v.trim()) return;
    x.dito = v; if(julga(est.f, est.f.esc[x.n], v).ok && !x.seg) x.ponto++;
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
      if(est.tela === 'palavra'){ const o = par(est.f.ideia, l); location.hash = o ? link(o.id) : '#/combinacoes'; }
      else if(est.tela === 'texto'){ est.l = l; if(l !== est.tx.l){ const o = TEXTOS.find(x => x.l === l); location.hash = o ? link(idTexto(o)) : '#/combinacoes'; } }
      else { est.l = l; desenha(); foca('[data-l="' + l + '"]'); }
      return;
    }
    if((t = em('[data-ab]'))){ const k = t.getAttribute('data-ab'); est.ab[k] = !est.ab[k]; desenha(); foca('[data-ab="' + k + '"]'); return; }
    if((t = em('[data-tr]'))){ est.tr[est.f.id] = +t.getAttribute('data-tr'); desenha(); return; }
    if((t = em('[data-modo]'))){ est.modo = t.getAttribute('data-modo'); desenha(); foca('[data-modo="' + est.modo + '"]'); return; }
    if(em('[data-dica]')){ const g = casa.querySelector('[data-esc]').value; est.es[est.f.id].dica = true; desenha(); casa.querySelector('[data-esc]').value = g; foca('[data-esc]'); return; }
    if(em('[data-prox]')){ Object.assign(est.es[est.f.id], { n: est.es[est.f.id].n + 1, dito: null, dica: false, seg: false }); desenha(); foca('[data-esc]'); return; }
    if(em('[data-denovo]')){ Object.assign(est.es[est.f.id], { dito: null, seg: true }); desenha(); foca('[data-esc]'); return; }
    if(em('[data-rec]')){ est.es[est.f.id] = null; desenha(); foca('[data-esc]'); return; }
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
    if(est.f[k.charAt(0)][+k.slice(1)].m) est.ab[k] = true;
    desenha();
    const b = casa.querySelector('[data-ab="' + k + '"]'); if(b) b.scrollIntoView({ block: 'center' });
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
