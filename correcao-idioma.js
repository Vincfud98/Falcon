/* Correção das discursivas de idiomas (Português, Inglês, Espanhol e Francês), 13/12/2026.
   O texto do aluno volta marcado e numerado, com uma cor por natureza do erro (as três do edital), e a lista embaixo
   traz a troca, a regra e o dicionário para conferir (pedido 23: o jeito da professora Selene).
   A Edge Function corrigir-idioma-discursiva marca os erros e faz a conta do edital; aqui fica só a tela e a
   escolha de qual correção usar. Serve ao banco, às unidades e aos simulados (cartão da avaliação) e aos exercícios
   do plano de estudos (plano/formulario.js e a Sala da diretora), que têm a tabela deles e usam regra() e listas().
   LIGADO_ALUNOS: enquanto for false, só a equipe usa a correção nova; o aluno continua na anterior. */
(function(){
  'use strict';
  const LIGADO_ALUNOS = false;
  const IDS = { '9': 'LP', '10': 'ING', '11': 'ESP', '12': 'FRA' };
  const ROT = { gramatica: 'gramática', regencia: 'regência', ortografia: 'ortografia', vocabulario: 'vocabulário', colocacao: 'idiomaticidade', pontuacao: 'pontuação', registro: 'registro' };
  // as três naturezas de erro do edital: cada tipo entra em uma
  const NAT = { gramatica: 'mor', regencia: 'mor', pontuacao: 'mor', ortografia: 'ort', vocabulario: 'voc', colocacao: 'voc', registro: 'voc' };
  const ROT_NAT = { mor: 'morfossintaxe', ort: 'ortografia', voc: 'propriedade vocabular' };
  const natDe = function(e){ return NAT[e.tipo] || 'mor'; };
  // onde conferir. O endereço é montado aqui, com a palavra que a correção indicou; nunca vem pronto da IA
  const DIC = {
    ING: ['Longman', 'https://www.ldoceonline.com/dictionary/', function(v){ return v.replace(/[\s']+/g, '-'); }],
    ING_COL: ['dicionário de colocações', 'https://www.freecollocation.com/search?word=', function(v){ return v.split(/\s+/).pop(); }],
    ESP: ['dicionário da RAE', 'https://dle.rae.es/'], FRA: ['Larousse', 'https://www.larousse.fr/dictionnaires/francais/'], LP: ['Priberam', 'https://dicionario.priberam.org/']
  };
  // inglês: a regência está nos dois; a combinação de palavras, só no de colocações (sugestão da professora Selene, 13/12)
  const ONDE_ING = { regencia: ['ING', 'ING_COL'], colocacao: ['ING_COL'] };
  const COCA = 'https://www.english-corpora.org/coca/';
  const ZERO = {
    fuga_ao_tema: 'O texto fugiu do tema. Pelo edital, a prova recebe zero.',
    lingua_errada: 'O texto não está na língua pedida. Pelo edital, a prova recebe zero.',
    sem_resposta: 'Não há uma resposta para avaliar. Pelo edital, a prova recebe zero.',
    cgpl_zerada: 'Os erros de língua gastaram todos os pontos dessa parte. Pelo edital, quando ela zera, a prova toda recebe zero.'
  };
  const MOSTRA = 8;   // a lista começa com oito erros; o resto abre no botão

  const esc = function(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  const pts = function(n){ return String(Math.round((Number(n) || 0) * 100) / 100).replace('.', ','); };
  const liso = function(s){ return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); };
  const plural = function(n, um, varios){ return n + ' ' + (n === 1 ? um : varios); };

  function linguaDe(item, materia){
    const id = IDS[String(item && item.subject_id)];
    if(id) return id;
    if(item && item.subject_id != null) return null;      // a questão diz a matéria, e não é de idioma
    const m = liso(materia);
    if(/portugues/.test(m)) return 'LP';
    if(/ingles/.test(m)) return 'ING';
    if(/espanhol/.test(m)) return 'ESP';
    if(/frances/.test(m)) return 'FRA';
    return null;
  }
  const equipe = function(){ try{ return !!(window.Auth && Auth.isAdmin && Auth.isAdmin()); }catch(_){ return false; } };
  // qual Edge Function corrige esta questão
  function usa(item, materia){ return (LIGADO_ALUNOS || equipe()) && !!linguaDe(item, materia); }

  function dicionario(e, lingua){
    const v = String(e.verbete || '').trim().toLowerCase(); if(!v || v.length > 40 || /[<>"\/\\?#&%]/.test(v)) return '';
    const ds = ((lingua === 'ING' && ONDE_ING[e.tipo]) || [lingua]).map(function(k){ return DIC[k]; }).filter(Boolean); if(!ds.length) return '';
    const link = function(d, rotulo){ return '<a class="ci-dic" target="_blank" rel="noopener noreferrer" href="' + esc(d[1] + encodeURIComponent(d[2] ? d[2](v) : v)) + '">' + rotulo + esc(d[0]) + '</a>'; };
    return ' ' + link(ds[0], 'Conferir “' + esc(v) + '” no ') + (ds[1] ? ' ou ' + link(ds[1], 'no ') : '');
  }
  // a conta do edital: erro −0,5; provável (um examinador risca, outro deixa passar), a metade. As correções de antes não têm provável
  const provavel = function(e){ return e.natureza === 'provavel'; };
  function contaNE(c){
    return 'NE = ' + plural(c.ne, 'erro', 'erros') + (c.np ? ' e ' + plural(c.np, 'provável', 'prováveis') : '') + (c.desconto_erros ? ' (−' + pts(c.desconto_erros) + ')' : '');
  }
  // a troca: quase sempre é outra forma; às vezes é só tirar; às vezes não dá para saber o que a pessoa quis dizer
  const para = function(e){ return e.correcao === '?' ? '<i>o que você quis dizer?</i>' : !e.correcao ? '<i>tirar</i>' : esc(e.correcao); };
  function erroHtml(e, i, lingua, num){
    const n = natDe(e);
    return '<li class="ci-erro ci-' + n + (num ? ' num' : '') + '" data-ci-erro="' + (i + 1) + '"' + (i >= MOSTRA ? ' hidden data-ci-resto' : '') + '>' +
      (num ? '<button type="button" class="ci-n" data-ci-ver="' + (i + 1) + '" aria-label="Ver o erro ' + (i + 1) + ' no texto">' + (i + 1) + '</button>' : '') +
      '<span class="ci-troca"><span class="ci-de">' + esc(e.trecho) + '</span> <span class="ci-seta" aria-label="o certo">→</span> <span class="ci-para">' + para(e) + '</span></span>' +
      '<span class="ci-tipo">' + esc(ROT[e.tipo] || e.tipo) + (provavel(e) ? ' · provável' : '') + (e.vezes > 1 ? ' · ' + e.vezes + ' vezes, conta uma' : '') + '</span>' +
      (e.motivo || e.do_portugues || e.verbete ? '<p class="ci-motivo">' + esc(e.motivo) + (e.do_portugues ? ' <span class="ci-pt">Veio do português.</span>' : '') + dicionario(e, lingua) + '</p>' : '') + '</li>';
  }

  // o texto da pessoa, com cada erro marcado e numerado. Dois erros no mesmo pedaço dividem a marca
  const temMarcas = function(d){ return !!(d.texto && (d.erros || []).length && d.erros.every(function(e){ return Array.isArray(e.onde) && e.onde.length; })); };
  function textoMarcado(d){
    const marcas = []; d.erros.forEach(function(e, i){ e.onde.forEach(function(o){ if(o[1] > o[0]) marcas.push({ i: o[0], f: o[1], n: [i + 1], nat: natDe(e), prov: provavel(e) }); }); });
    marcas.sort(function(a, b){ return a.i - b.i || a.f - b.f; });
    const lista = []; marcas.forEach(function(m){ const u = lista[lista.length - 1];
      if(u && m.i < u.f){ if(m.f <= u.f){ u.n = u.n.concat(m.n); u.prov = u.prov && m.prov; return; } m.i = u.f; }
      lista.push(m); });
    let h = '', em = 0;
    lista.forEach(function(m){
      h += esc(d.texto.slice(em, m.i)) + '<span class="ci-m ci-' + m.nat + (m.prov ? ' prov' : '') + '" role="button" tabindex="0" data-ci-m="' + m.n.join(' ') + '" aria-label="' + esc(d.texto.slice(m.i, m.f) + ': erro ' + m.n.join(' e ')) + '">' + esc(d.texto.slice(m.i, m.f)) + '<sup>' + m.n.join(', ') + '</sup></span>';
      em = m.f;
    });
    const conta = { mor: 0, ort: 0, voc: 0 }; d.erros.forEach(function(e){ conta[natDe(e)]++; });
    return '<div class="ci-sec"><p class="ci-rot">O seu texto, marcado</p><div class="ci-leg">' + Object.keys(conta).filter(function(k){ return conta[k]; }).map(function(k){ return '<span class="ci-' + k + '"><i></i>' + ROT_NAT[k] + ' <b>' + conta[k] + '</b></span>'; }).join('') + '</div>' +
      '<div class="ci-texto">' + h + esc(d.texto.slice(em)) + '</div><p class="ci-mini">Toque em uma marca para ver a regra; toque no número da lista para voltar ao texto.</p></div>';
  }

  // a nota, linha a linha, como no edital
  function tabela(d){
    const c = d.cgpl, temOm = c.o1 + c.o2 > 0;
    const conta = contaNE(c) + (temOm ? '; omissões: ' + (c.o1 + c.o2) + ' (−' + pts(c.desconto_omissoes) + ')' : '');
    return '<div class="ci-tabwrap"><table class="ci-tab"><thead><tr><th>Parte</th><th>O que conta</th><th class="n">Máximo</th><th class="n">Nota</th></tr></thead><tbody>' +
      d.partes.map(function(p){ return '<tr><td><b>' + esc(p.sig) + '</b></td><td class="dim">' + esc(p.rot) + (p.comentario ? '<span class="ci-coment">' + esc(p.comentario) + '</span>' : '') + '</td><td class="n">' + pts(p.max) + '</td><td class="n">' + pts(p.nota) + '</td></tr>'; }).join('') +
      '<tr><td><b>' + esc(c.sig) + '</b></td><td class="dim">correção gramatical e propriedade da linguagem<span class="ci-conta">' + conta + '</span></td><td class="n">' + pts(c.max) + '</td><td class="n">' + pts(c.nota) + '</td></tr>' +
      '</tbody><tfoot><tr><td colspan="2">Total</td><td class="n">' + pts(d.max) + '</td><td class="n">' + pts(d.total) + '</td></tr></tfoot></table></div>';
  }

  // embaixo da tabela: por que zerou, se zerou, e como se conta cada erro
  function regra(d){
    return (d.zero ? '<p class="ci-zero">' + esc(ZERO[d.zero] || 'Pelo edital, a prova recebe zero.') + '</p>' : '') +
      '<p class="ci-mini">Cada erro de língua tira 0,5.' + (d.cgpl && d.cgpl.np ? ' O provável, que um examinador risca e outro deixa passar, tira 0,25.' : '') + ' O mesmo erro na mesma palavra conta uma vez. Escrever de forma simples não tira ponto.' +
      (d.analogia ? ' O edital de 2026 não traz este formato de questão: usamos a conta mais próxima.' : '') + '</p>' +
      (d.aviso ? '<p class="ci-mini">' + esc(d.aviso) + '</p>' : '');
  }
  // os erros, o que ficou sem traduzir e os avisos
  function listas(d, num){
    const erros = d.erros || [], om = d.omissoes || [], av = d.avisos || [];
    const lg = d.lingua === 'ING' && d.tipo === 'traducao' ? 'LP' : d.lingua;
    let h = '<div class="ci-sec"><p class="ci-rot">Erros de língua<small>' + erros.length + '</small></p>' +
      (erros.length ? '<ul class="ci-erros">' + erros.map(function(e, i){ return erroHtml(e, i, lg, num); }).join('') + '</ul>' + (erros.length > MOSTRA ? '<button type="button" class="ci-mais" data-ci-mais>Ver os outros ' + (erros.length - MOSTRA) + '</button>' : '')
        : '<p class="ci-mini">Nenhum erro marcado.</p>') +
      (lg === 'ING' ? '<p class="ci-mini ci-fontes">Para saber se uma combinação soa natural, veja como os nativos escrevem, sem passar pelo português: no <a class="ci-dic" target="_blank" rel="noopener noreferrer" href="https://www.freecollocation.com/">dicionário de colocações</a> ou no <a class="ci-dic" target="_blank" rel="noopener noreferrer" href="' + COCA + '">COCA</a>, o corpus do inglês americano.</p>' : '') + '</div>';
    if(om.length) h += '<div class="ci-sec"><p class="ci-rot">O que ficou sem traduzir<small>' + om.length + '</small></p><ul class="ci-erros">' + om.map(function(o){
      return '<li class="ci-erro"><span class="ci-troca">' + esc(o.original) + '</span><span class="ci-tipo">−' + (o.tipo === 2 ? '1,0' : '0,5') + '</span>' + (o.motivo ? '<p class="ci-motivo">' + esc(o.motivo) + '</p>' : '') + '</li>'; }).join('') + '</ul></div>';
    if(av.length) h += '<div class="ci-sec"><p class="ci-rot">Avisos<small>não tiram ponto</small></p><ul class="ci-erros">' + av.map(function(a){
      return '<li class="ci-erro"><span class="ci-troca">' + esc(a.trecho) + (a.correcao ? ' <span class="ci-seta">→</span> ' + esc(a.correcao) : '') + '</span>' + (a.motivo ? '<p class="ci-motivo">' + esc(a.motivo) + '</p>' : '') + '</li>'; }).join('') + '</ul></div>';
    return h;
  }
  // tudo o que a correção de idioma acrescenta ao cartão, no lugar dos "trechos que custaram nota"
  function html(d){
    if(!d || !d.cgpl || !Array.isArray(d.partes)) return '';
    const num = temMarcas(d);
    return '<div class="ci-raiz" data-ci-raiz><div class="ci-nota"><p class="ci-rot">Nota pelo critério do edital de 2026</p>' + tabela(d) + regra(d) + '</div>' + (num ? textoMarcado(d) : '') + listas(d, num) + '</div>';
  }
  const abreResto = function(sec){ sec.querySelectorAll('[data-ci-resto]').forEach(function(li){ li.hidden = false; }); const b = sec.querySelector('[data-ci-mais]'); if(b) b.remove(); };
  // leva a tela até o alvo e acende o alvo por um instante
  function mostra(els){
    if(!els.length) return;
    const calmo = window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches;
    els[0].scrollIntoView({ block: 'center', behavior: calmo ? 'auto' : 'smooth' });
    els.forEach(function(el){ el.classList.remove('ci-acesa'); void el.offsetWidth; el.classList.add('ci-acesa'); setTimeout(function(){ el.classList.remove('ci-acesa'); }, 2200); });
  }
  function aciona(alvo){
    const mais = alvo.closest('[data-ci-mais]'); if(mais){ abreResto(mais.closest('.ci-sec')); return true; }
    const raiz = alvo.closest('[data-ci-raiz]'); if(!raiz) return false;
    const m = alvo.closest('[data-ci-m]');
    if(m){ const ns = m.dataset.ciM.split(' '), lis = ns.map(function(n){ return raiz.querySelector('[data-ci-erro="' + n + '"]'); }).filter(Boolean);
      if(lis.some(function(l){ return l.hidden; })) abreResto(lis[0].closest('.ci-sec')); mostra(lis); return true; }
    const v = alvo.closest('[data-ci-ver]');
    if(v){ mostra([].filter.call(raiz.querySelectorAll('[data-ci-m]'), function(x){ return x.dataset.ciM.split(' ').indexOf(v.dataset.ciVer) >= 0; })); return true; }
    return false;
  }
  document.addEventListener('click', function(ev){ if(ev.target && ev.target.closest) aciona(ev.target); });
  document.addEventListener('keydown', function(ev){ if((ev.key === 'Enter' || ev.key === ' ') && ev.target && ev.target.matches && ev.target.matches('[data-ci-m]') && aciona(ev.target)) ev.preventDefault(); });

  window.CorrecaoIdioma = { FUNCAO: 'corrigir-idioma-discursiva', linguaDe: linguaDe, usa: usa, html: html, regra: regra, listas: listas, contaNE: contaNE, ligadoAlunos: LIGADO_ALUNOS };
})();
